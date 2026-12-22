import {randomUUID} from "node:crypto";
import {onCall, HttpsError} from "firebase-functions/v2/https";
import {getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";

const BUCKET = "rezepte-app-62b99.firebasestorage.app";
// Die App verkleinert Fotos vorher auf wenige hundert KB.
const MAX_BYTES = 2 * 1024 * 1024;
const IMAGE_PATH = /^recipe-images\/[0-9a-f-]{36}\.jpg$/;

// Hochladen und Löschen laufen über Funktionen statt direkt aus der App, damit
// die Storage-Regeln gesperrt bleiben können. Angezeigt werden die Bilder über
// die Adresse mit Token, die Firebase auch bei gesperrten Regeln ausliefert.

export const uploadRecipeImage = onCall({maxInstances: 5}, async (request) => {
  if (!request.auth) {
    throw new HttpsError(
      "unauthenticated",
      "Der Nutzer muss angemeldet sein."
    );
  }

  const image = request.data?.image;
  if (typeof image !== "string" || image.length > MAX_BYTES * 4 / 3 + 4) {
    throw new HttpsError("invalid-argument", "Das Bild ist zu groß.");
  }
  const bytes = Buffer.from(image, "base64");
  const isJpeg = bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  if (!isJpeg) {
    throw new HttpsError("invalid-argument", "Das ist kein gültiges Bild.");
  }

  const path = `recipe-images/${randomUUID()}.jpg`;
  const token = randomUUID();
  try {
    await getStorage().bucket(BUCKET).file(path).save(bytes, {
      resumable: false,
      metadata: {
        contentType: "image/jpeg",
        // Jedes Bild hat eine eigene Adresse, der Inhalt ändert sich nie.
        cacheControl: "public, max-age=31536000, immutable",
        metadata: {firebaseStorageDownloadTokens: token},
      },
    });
  } catch (error) {
    console.error("Bild nicht gespeichert:", error);
    throw new HttpsError(
      "internal",
      "Das Bild konnte nicht hochgeladen werden."
    );
  }
  return {
    path,
    url: `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/` +
      `${encodeURIComponent(path)}?alt=media&token=${token}`,
  };
});

export const deleteRecipeImage = onCall({maxInstances: 5}, async (request) => {
  if (!request.auth) {
    throw new HttpsError(
      "unauthenticated",
      "Der Nutzer muss angemeldet sein."
    );
  }

  const path = request.data?.path;
  if (typeof path !== "string" || !IMAGE_PATH.test(path)) {
    throw new HttpsError("invalid-argument", "Ungültiges Bild.");
  }

  // Nur unbenutzte Bilder löschen, nie das Bild eines vorhandenen Rezepts.
  const recipes = getFirestore().collection("recipes");
  const used = await Promise.all(["image.path", "pageImage.path"].map(
    (field) => recipes.where(field, "==", path).limit(1).get()
  ));
  if (used.some((result) => !result.empty)) return {deleted: false};
  await getStorage().bucket(BUCKET).file(path).delete({ignoreNotFound: true});
  return {deleted: true};
});
