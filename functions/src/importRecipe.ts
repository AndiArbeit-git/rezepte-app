import {onCall, HttpsError} from "firebase-functions/v2/https";
import {requireMember} from "./access";
import {fetchImage, fetchPage, ImportError} from "./fetchPage";
import {parseRecipe} from "./recipeParser";

export const importRecipe = onCall({
  timeoutSeconds: 30,
  maxInstances: 5,
}, async (request) => {
  await requireMember(request);

  const link = request.data?.url;
  if (typeof link !== "string" || link.length > 2000) {
    throw new HttpsError("invalid-argument", "Das ist kein gültiger Link.");
  }

  try {
    const {html, url} = await fetchPage(link);
    const recipe = parseRecipe(html);
    if (!recipe) {
      throw new ImportError("Auf dieser Seite wurde kein Rezept gefunden.");
    }
    const {imageLink, ...data} = recipe;
    let image = null;
    if (imageLink) {
      try {
        image = await fetchImage(imageLink, url);
      } catch (error) {
        // Das Rezept ist auch ohne Foto brauchbar
        console.warn(`Foto ${imageLink.slice(0, 300)} nicht geladen:`, error);
      }
    }
    return {...data, image, sourceUrl: url};
  } catch (error) {
    if (error instanceof ImportError) {
      throw new HttpsError("failed-precondition", error.message);
    }
    console.error("Fehler beim Rezept-Import:", error);
    throw new HttpsError("internal", "Der Import ist fehlgeschlagen.");
  }
});
