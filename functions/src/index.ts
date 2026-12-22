import {onCall, HttpsError} from "firebase-functions/v2/https";
import {initializeApp} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";
import Bring from "bring-shopping";

initializeApp();
const db = getFirestore();

interface Ingredient {
  name: string;
  amount: number;
  unit: string;
}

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

    let targetListId = listId;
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

    for (const ing of ingredients) {
      const amountStr = ing.amount > 0 ? Number(ing.amount.toFixed(1)) : "";
      const itemString = `${amountStr} ${ing.unit} ${ing.name}`.trim();
      // FIX 3: Leeren Text als dritten Parameter übergeben
      await bring.saveItem(targetListId, itemString, "");
    }

    return {
      success: true,
      message: `${ingredients.length} Zutaten erfolgreich übertragen.`,
    };
  } catch (error) {
    const err = error as Error;
    console.error("Fehler bei Bring!-Übertragung:", err);
    throw new HttpsError(
      "internal",
      err.message || "Fehler bei der Übertragung."
    );
  }
});

export {importRecipe} from "./importRecipe";
