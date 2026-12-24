import {onCall, HttpsError} from "firebase-functions/v2/https";
import {initializeApp} from "firebase-admin/app";
import {
  DocumentSnapshot, FieldValue, getFirestore,
} from "firebase-admin/firestore";
import Bring from "bring-shopping";
import {requireMember} from "./access";
import {Ingredient, saveBringItem, toBringItems} from "./bring";
import {decryptPassword, encryptPassword} from "./passwordCrypto";

initializeApp();
const db = getFirestore();

/**
 * Liest das Bring!-Passwort. Früher unverschlüsselt gespeicherte Passwörter
 * werden dabei verschlüsselt.
 * @param {DocumentSnapshot} account Eintrag aus "bringAccounts"
 * @return {Promise<string>} Passwort im Klartext, leer wenn keines da ist
 */
async function readPassword(account: DocumentSnapshot): Promise<string> {
  const {password, passwordEncrypted} = account.data() ?? {};
  if (passwordEncrypted) {
    try {
      return decryptPassword(passwordEncrypted, account.id);
    } catch (error) {
      console.error("Bring!-Passwort nicht entschlüsselt:", error);
      throw new HttpsError(
        "failed-precondition",
        "Bitte trag dein Bring!-Passwort in den Einstellungen neu ein."
      );
    }
  }
  if (password) {
    try {
      await account.ref.update({
        passwordEncrypted: encryptPassword(password, account.id),
        password: FieldValue.delete(),
      }, {lastUpdateTime: account.updateTime});
    } catch (error) {
      // Beim nächsten Aufruf klappt es, Bring! funktioniert trotzdem
      console.error("Bring!-Passwort noch nicht verschlüsselt:", error);
    }
  }
  return password ?? "";
}

/**
 * Meldet den Nutzer mit seinen gespeicherten Zugangsdaten bei Bring! an.
 * @param {string} uid Firebase-ID des Nutzers
 * @return {Promise} Angemeldeter Client und die zuletzt gewählte Liste
 */
async function loginToBring(
  uid: string
): Promise<{bring: Bring; listId?: string}> {
  const [account, settings] = await db.getAll(
    db.doc(`bringAccounts/${uid}`),
    db.doc(`users/${uid}`)
  );
  const email = account.data()?.email;
  const password = await readPassword(account);
  if (!email || !password) {
    throw new HttpsError(
      "failed-precondition",
      "Bitte trag in den Einstellungen zuerst dein Bring!-Konto ein."
    );
  }

  // FIX 1: 'mail' statt 'email' nutzen
  const bring = new Bring({mail: email, password});
  try {
    await bring.login();
  } catch (error) {
    console.error("Bring!-Anmeldung fehlgeschlagen:", error);
    throw new HttpsError(
      "failed-precondition",
      "Die Anmeldung bei Bring! ist fehlgeschlagen. Prüfe E-Mail und " +
      "Passwort in den Einstellungen."
    );
  }
  return {bring, listId: settings.data()?.bringListId};
}

// Das Passwort landet verschlüsselt dort, wo es laut Firestore-Regeln kein
// Browser liest.
export const saveBringAccount = onCall(async (request) => {
  const {uid} = await requireMember(request);
  const {email, password} = request.data ?? {};
  if (
    typeof email !== "string" || typeof password !== "string" ||
    !email !== !password || email.length > 320 || password.length > 1000
  ) {
    throw new HttpsError(
      "invalid-argument",
      "Bitte trag E-Mail und Passwort deines Bring!-Kontos ein."
    );
  }

  const account = db.doc(`bringAccounts/${uid}`);
  const batch = db.batch();
  if (email) {
    batch.set(account, {
      email,
      passwordEncrypted: encryptPassword(password, uid),
    });
  } else {
    batch.delete(account);
  }
  batch.set(
    db.doc(`users/${uid}`), {bringEmail: email, bringLists: []}, {merge: true}
  );
  await batch.commit();
  return {saved: Boolean(email)};
});

export const getBringLists = onCall(async (request) => {
  const {uid} = await requireMember(request);

  const {bring} = await loginToBring(uid);
  try {
    const {lists} = await bring.loadLists();
    return {
      lists: lists.map(({name, listUuid}) => ({name, uuid: listUuid})),
    };
  } catch (error) {
    console.error("Fehler beim Abruf der Bring!-Listen:", error);
    throw new HttpsError(
      "unavailable",
      "Deine Bring!-Listen konnten nicht abgerufen werden."
    );
  }
});

export const sendToBring = onCall(async (request) => {
  const {uid} = await requireMember(request);

  const ingredients = request.data.ingredients as Ingredient[];

  if (!ingredients || !Array.isArray(ingredients)) {
    throw new HttpsError(
      "invalid-argument",
      "Keine gültigen Zutaten übergeben."
    );
  }

  const requestedListId = request.data.listId ?? "";
  if (typeof requestedListId !== "string") {
    throw new HttpsError("invalid-argument", "Ungültige Bring!-Liste.");
  }

  const items = toBringItems(ingredients);
  if (items.length === 0) {
    throw new HttpsError(
      "invalid-argument",
      "Keine Zutaten zum Übertragen."
    );
  }

  try {
    const {bring, listId} = await loginToBring(uid);

    let targetListId = requestedListId.trim() || listId;
    if (!targetListId) {
      // FIX 2: 'loadLists' statt 'getLists' nutzen
      const response = await bring.loadLists();
      targetListId = response.lists[0]?.listUuid;
    }

    if (!targetListId) {
      throw new HttpsError(
        "not-found",
        "Keine Bring!-Einkaufsliste gefunden."
      );
    }

    const failed: string[] = [];
    for (const item of items) {
      try {
        await saveBringItem(bring, targetListId, item);
      } catch (error) {
        console.error(`Bring!-Artikel "${item.name}" abgelehnt:`, error);
        failed.push(item.name);
      }
    }

    if (failed.length === items.length) {
      throw new HttpsError(
        "unavailable",
        "Bring! hat keine Zutat angenommen. Ruf deine Listen in den " +
        "Einstellungen neu ab oder versuche es später erneut."
      );
    }

    const sent = items.length - failed.length;
    return {
      success: failed.length === 0,
      failed,
      message: failed.length === 0 ?
        `${sent} Zutaten erfolgreich übertragen.` :
        `${sent} von ${items.length} Zutaten übertragen. ` +
        `Nicht übertragen: ${failed.join(", ")}`,
    };
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    const err = error as Error;
    console.error("Fehler bei Bring!-Übertragung:", err);
    throw new HttpsError(
      "internal",
      err.message || "Fehler bei der Übertragung."
    );
  }
});

export {claimAccess, manageInvites} from "./access";
export {importRecipe} from "./importRecipe";
export {deleteRecipeImage, uploadRecipeImage} from "./recipeImage";
export {askAssistant} from "./assistant";
export {manageWidgetKey, weekWidget} from "./widget";
