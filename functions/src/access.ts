import {CallableRequest, HttpsError, onCall} from "firebase-functions/v2/https";
import {getAuth} from "firebase-admin/auth";
import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {encryptPassword} from "./passwordCrypto";

// Google-Konten der Besitzer. Sie stehen im GitHub-Secret OWNER_EMAILS, weil
// das Repository öffentlich ist (siehe deploy.yml). Alle weiteren Personen
// schalten die Besitzer in der App frei, siehe "invites" in Firestore.
const isOwner = (email: string) =>
  (process.env.OWNER_EMAILS ?? "").toLowerCase().split(",").includes(email);

/**
 * Prüft, ob ein Konto (noch) freigeschaltet ist.
 * @param {string} email E-Mail-Adresse in Kleinbuchstaben
 * @return {Promise<boolean>} true für Besitzer und eingeladene Personen
 */
export async function isAllowed(email: string): Promise<boolean> {
  return isOwner(email) ||
    (await getFirestore().collection("invites").doc(email).get()).exists;
}

export interface Member {
  uid: string;
  email: string;
  owner: boolean;
}

/**
 * Lässt nur freigeschaltete Konten durch. Jede Funktion ruft das zuerst auf.
 * @param {CallableRequest} request Aufruf aus der App
 * @return {Promise<Member>} Der angemeldete Nutzer
 */
export async function requireMember(request: CallableRequest): Promise<Member> {
  const token = request.auth?.token;
  if (!request.auth || !token?.email) {
    throw new HttpsError("unauthenticated", "Bitte melde dich zuerst an.");
  }
  const email = token.email.toLowerCase();
  if (!token.email_verified || !(await isAllowed(email))) {
    throw new HttpsError(
      "permission-denied",
      `Das Konto ${email} ist für diese App nicht freigeschaltet.`
    );
  }
  return {uid: request.auth.uid, email, owner: isOwner(email)};
}

/**
 * Übernimmt die Einstellungen aus der früheren anonymen Anmeldung des Geräts.
 * Das Bring!-Passwort zieht dabei an einen Ort um, den nur Funktionen lesen.
 * @param {string} oldUid Anonyme Firebase-ID
 * @param {string} uid Firebase-ID des persönlichen Kontos
 */
async function moveSettings(oldUid: string, uid: string): Promise<void> {
  const db = getFirestore();
  const oldRef = db.doc(`users/${oldUid}`);
  const accountRef = db.doc(`bringAccounts/${uid}`);
  await db.runTransaction(async (transaction) => {
    const [oldSnap, account] =
      await transaction.getAll(oldRef, accountRef);
    const old = oldSnap.data();
    if (!old?.bringPassword) return;
    // Am Konto gespeicherte Zugangsdaten haben Vorrang
    if (old.bringEmail && !account.exists) {
      transaction.set(accountRef, {
        email: old.bringEmail,
        passwordEncrypted: encryptPassword(old.bringPassword, uid),
      });
      transaction.set(db.doc(`users/${uid}`), {
        bringEmail: old.bringEmail,
        bringLists: old.bringLists ?? [],
        ...(old.bringListId && {bringListId: old.bringListId}),
      }, {merge: true});
    }
    transaction.update(oldRef, {bringPassword: FieldValue.delete()});
  });
}

// Trägt das Konto unter "members" ein, denn daran erkennen die Firestore-Regeln
// freigeschaltete Nutzer.
export const claimAccess = onCall({maxInstances: 5}, async (request) => {
  const {uid, email, owner} = await requireMember(request);
  await getFirestore().doc(`members/${uid}`).set({email, owner});

  const oldToken = request.data?.anonymousToken;
  if (typeof oldToken === "string" && oldToken) {
    try {
      const old = await getAuth().verifyIdToken(oldToken);
      if (old.firebase.sign_in_provider === "anonymous") {
        await moveSettings(old.uid, uid);
      }
    } catch (error) {
      // Der Zugang klappt trotzdem, Bring! lässt sich neu eintragen
      console.error("Alte Einstellungen nicht übernommen:", error);
    }
  }
  return {owner};
});

// Freigeschaltete Personen auflisten, hinzufügen und entfernen
export const manageInvites = onCall({maxInstances: 5}, async (request) => {
  const {owner} = await requireMember(request);
  if (!owner) {
    throw new HttpsError(
      "permission-denied",
      "Nur der Besitzer der App kann Personen freischalten."
    );
  }

  const db = getFirestore();
  const invites = db.collection("invites");
  const {action, email: input} = request.data ?? {};
  if (action === "add" || action === "remove") {
    const email = typeof input === "string" ? input.trim().toLowerCase() : "";
    if (email.length > 320 || !/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email)) {
      throw new HttpsError(
        "invalid-argument", "Das ist keine gültige E-Mail-Adresse."
      );
    }
    if (action === "add") {
      await invites.doc(email).set({createdAt: new Date()});
    } else {
      const members =
        await db.collection("members").where("email", "==", email).get();
      const batch = db.batch();
      batch.delete(invites.doc(email));
      if (!isOwner(email)) {
        members.docs.forEach((member) => batch.delete(member.ref));
      }
      await batch.commit();
    }
  }
  const emails = (await invites.get()).docs.map(({id}) => id);
  return {emails: emails.sort()};
});
