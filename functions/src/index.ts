import {onCall, HttpsError} from "firebase-functions/v2/https";
import {initializeApp} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";
import Bring from "bring-shopping";
import {Ingredient, saveBringItem, toBringItems} from "./bring";

initializeApp();
const db = getFirestore();

export const sendToBring = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError(
      "unauthenticated",
      "Der Nutzer muss angemeldet sein."
    );
  }

  const uid = request.auth.uid;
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
    const userSnap = await db.doc(`users/${uid}`).get();
    if (!userSnap.exists) {
      throw new HttpsError(
        "not-found",
        "Keine Bring!-Zugangsdaten gefunden."
      );
    }

    const userData = userSnap.data();
    const email = userData?.bringEmail;
    const password = userData?.bringPassword;
    const listId = userData?.bringListId;

    if (!email || !password) {
      throw new HttpsError(
        "failed-precondition",
        "Bring!-E-Mail oder Passwort fehlt im Profil."
      );
    }

    // FIX 1: 'mail' statt 'email' nutzen
    const bring = new Bring({mail: email, password});
    await bring.login();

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
        "Bring! hat keine Zutat angenommen. Prüfe die Listen-UUID in den " +
        "Einstellungen oder versuche es später erneut."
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

export {importRecipe} from "./importRecipe";
