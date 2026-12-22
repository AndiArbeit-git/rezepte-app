import {onCall, HttpsError} from "firebase-functions/v2/https";
import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {
  ADVICE_MODEL,
  askModels,
  ChatMessage,
  errorCode,
  hasApiKey,
  JsonSchema,
  RateLimitError,
  SEARCH_MODEL,
} from "./llm";
import {
  AssistantRecipe,
  EMPTY_QUERY,
  RecipeQuery,
  searchRecipes,
  SearchResult,
} from "./recipeSearch";

// Die Anmeldung ist anonym, also könnte jeder mit der Adresse der App fragen.
// Die Grenzen liegen knapp unter dem kostenlosen Kontingent von Groq
// (100 Anfragen und 200.000 Tokens am Tag je Modell, Stand Dezember 2026).
const MAX_QUESTIONS_PER_DAY = 80;
const MAX_QUESTIONS_PER_USER = 40;

const MAX_MESSAGES = 6;
const MAX_MESSAGE_LENGTH = 500;
const MAX_CANDIDATES = 16;
const MAX_INGREDIENTS = 7;
const MAX_PICKS = 4;
// Steckt fast überall drin und hilft bei der Beratung nicht
const BASICS = /^(Meersalz|Salz|Pfeffer|Wasser|\S*öl)$/i;

// Erkennt den Wunsch nach neuen Vorschlägen auch, wenn die KI ihn übersieht
const WANTS_OTHERS =
  /\bandere[nrs]?\b|\bweitere|\balternativ|\bnoch (was|etwas|mehr|eins)\b/i;

interface Advice {
  reply: string;
  picks: {number: number; reason: string}[];
}

const strings = {type: "array", items: {type: "string"}};
const numberOrNull = {type: ["number", "null"]};

/**
 * Baut ein Schema, in dem wie vom Anbieter verlangt alle Felder Pflicht sind.
 * @param {object} properties Felder des Objekts
 * @return {object} JSON-Schema
 */
function strictObject(properties: Record<string, unknown>) {
  return {
    type: "object",
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}

const QUERY_FORMAT: JsonSchema = {
  name: "rezeptsuche",
  schema: strictObject({
    mustHave: {type: "array", items: strings},
    niceToHave: strings,
    avoid: strings,
    diet: {type: "string", enum: ["any", "vegetarian", "vegan"]},
    maxMinutes: numberOrNull,
    maxCalories: numberOrNull,
    maxCarbs: numberOrNull,
    minProtein: numberOrNull,
    previous: {type: "string", enum: ["neutral", "keep", "exclude"]},
  }),
};

const ADVICE_FORMAT: JsonSchema = {
  name: "beratung",
  schema: strictObject({
    reply: {type: "string"},
    picks: {
      type: "array",
      items: strictObject({
        number: {type: "integer"},
        reason: {type: "string"},
      }),
    },
  }),
};

const QUERY_PROMPT = `Du übersetzt Essenswünsche in Suchkriterien für eine \
deutsche Rezeptsammlung (überwiegend Low Carb). Gesucht wird nach Wörtern in \
Rezeptnamen und Zutaten. Berücksichtige das ganze Gespräch, die letzte \
Nachricht zählt am meisten.
- mustHave: nur ausdrücklich verlangte Zutaten oder Gerichte. Jede innere \
Liste ist eine Forderung mit gleichwertigen deutschen Wörtern, z. B. \
[["Kürbis","Hokkaido","Butternuss"]].
- niceToHave: bis zu 12 einzelne Wörter, die zu Stimmung, Küche oder Art des \
Gerichts passen, z. B. für asiatisch: Sojasauce, Ingwer, Kokosmilch, Curry.
- avoid: Zutaten, die nicht vorkommen dürfen, mit Unterarten, z. B. für Nüsse \
auch Mandel, Cashew, Pistazie. Vegetarisch und vegan gehören nur in diet.
- maxMinutes, maxCalories, maxCarbs, minProtein: Zahlen pro Portion, sonst \
null. Schnell heißt 30 Minuten, leicht heißt 450 kcal.
- previous: "exclude", wenn andere Vorschläge gewünscht sind, "keep" bei \
Fragen zu den letzten Vorschlägen, sonst "neutral".`;

/**
 * Baut die Anweisung für die Beratung mit den gefundenen Rezepten.
 * @param {SearchResult} found Vorauswahl
 * @return {string} Anweisung für das Modell
 */
function advicePrompt({recipes, relaxed}: SearchResult): string {
  const month = new Date().toLocaleDateString("de-DE", {
    month: "long",
    timeZone: "Europe/Berlin",
  });
  const list = recipes.map((recipe, index) => [
    `${index + 1}. ${recipe.name}`,
    recipe.time || "Zeit unbekannt",
    recipe.calories === null ? "" : `${recipe.calories} kcal`,
    recipe.protein === null ? "" : `${recipe.protein} g Eiweiß`,
    recipe.ingredients.map((name) => name.replace(/\s*\(.*/, ""))
      .filter((name) => !BASICS.test(name))
      .slice(0, MAX_INGREDIENTS).join(", "),
  ].filter(Boolean).join("; "));

  return `Du bist der freundliche Kochberater einer privaten Rezepte-App. \
Antworte auf Deutsch, per Du und kurz. Es ist ${month}.
Empfiehl 3 bis ${MAX_PICKS} Rezepte aus der Liste unten, die am besten zum \
Wunsch passen, das beste zuerst, weniger nur, wenn nicht mehr passen. \
Bevorzuge richtige Gerichte vor Eingelegtem, Brot, Aufstrichen und Beilagen, \
außer danach wird gefragt. Erfinde keine Rezepte und keine \
Eigenschaften, die nicht in der Liste stehen.
- reply: ein bis zwei Sätze ohne Nummern und ohne Aufzählung der Rezepte, \
die App zeigt sie darunter an. Ist der Wunsch sehr vage, stell zusätzlich \
eine kurze Rückfrage.
- picks: Nummer aus der Liste und ein kurzer Grund, höchstens 12 Wörter. \
Leer, wenn nichts passt oder es nicht ums Essen geht.
${relaxed ? "Kein Rezept erfüllt alle Wünsche. Sag das offen und biete " +
    "die ähnlichsten an.\n" : ""}
Rezepte:
${list.join("\n") || "(keine passenden gefunden)"}`;
}

let cache: {version: string; recipes: AssistantRecipe[]} | undefined;

/**
 * Lädt die Sammlung. Sie bleibt im Speicher, bis sich ein Rezept ändert,
 * sonst würde jede Frage Hunderte Lesevorgänge in Firestore kosten.
 * @return {Promise<AssistantRecipe[]>} Alle Rezepte
 */
async function loadRecipes(): Promise<AssistantRecipe[]> {
  const collection = getFirestore().collection("recipes");
  const [count, latest] = await Promise.all([
    collection.count().get(),
    collection.orderBy("updatedAt", "desc").limit(1).get(),
  ]);
  const changedAt = latest.docs[0]?.updateTime.toMillis();
  const version = `${count.data().count}/${latest.docs[0]?.id}/${changedAt}`;
  if (cache?.version === version) return cache.recipes;

  const snapshot = await collection
    .select("name", "title", "ingredients", "nutrition", "time").get();
  const numeric = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) ?
      Math.round(value) : null;
  const recipes = snapshot.docs.map((doc) => {
    const data = doc.data();
    const ingredients: {name?: unknown}[] =
      Array.isArray(data.ingredients) ? data.ingredients : [];
    return {
      id: doc.id,
      name: String(data.name || data.title || "Rezept").slice(0, 120),
      ingredients: ingredients
        .map((ingredient) => String(ingredient?.name ?? "").slice(0, 80))
        .filter(Boolean),
      calories: numeric(data.nutrition?.calories),
      protein: numeric(data.nutrition?.protein),
      carbs: numeric(data.nutrition?.carbs),
      time: typeof data.time === "string" ? data.time.slice(0, 60) : "",
    };
  });
  cache = {version, recipes};
  return recipes;
}

/**
 * Zählt die Frage und bricht ab, sobald ein Tageslimit erreicht ist.
 * @param {string} uid Firebase-ID des Nutzers
 */
async function countQuestion(uid: string): Promise<void> {
  const db = getFirestore();
  const day = new Date().toISOString().slice(0, 10);
  const ref = db.doc(`assistantUsage/${day}`);
  await db.runTransaction(async (transaction) => {
    const usage = (await transaction.get(ref)).data();
    if (
      (usage?.total ?? 0) >= MAX_QUESTIONS_PER_DAY ||
      (usage?.users?.[uid] ?? 0) >= MAX_QUESTIONS_PER_USER
    ) {
      throw new HttpsError(
        "resource-exhausted",
        "Für heute sind alle kostenlosen Anfragen aufgebraucht. " +
        "Morgen berate ich dich gern wieder."
      );
    }
    transaction.set(ref, {
      total: FieldValue.increment(1),
      users: {[uid]: FieldValue.increment(1)},
    }, {merge: true});
  });
}

/**
 * Prüft den Gesprächsverlauf aus der App.
 * @param {unknown} input Nachrichten, die letzte ist die neue Frage
 * @return {ChatMessage[]} Die letzten Nachrichten in gekürzter Form
 */
function readMessages(input: unknown): ChatMessage[] {
  const messages = (Array.isArray(input) ? input : [])
    .slice(-MAX_MESSAGES)
    .filter((message) => typeof message?.text === "string")
    .map(({role, text}): ChatMessage => ({
      role: role === "assistant" ? "assistant" : "user",
      content: text.trim().slice(0, MAX_MESSAGE_LENGTH),
    }))
    .filter(({content}) => content);
  if (messages[messages.length - 1]?.role !== "user") {
    throw new HttpsError("invalid-argument", "Bitte stell eine Frage.");
  }
  return messages;
}

export const askAssistant = onCall({
  timeoutSeconds: 60,
  // Eine Instanz genügt und hält die Rezepte für alle im Speicher
  maxInstances: 1,
}, async (request) => {
  if (!request.auth) {
    throw new HttpsError(
      "unauthenticated",
      "Der Nutzer muss angemeldet sein."
    );
  }
  const messages = readMessages(request.data?.messages);
  const shownInput: unknown = request.data?.shownIds;
  const shownIds = (Array.isArray(shownInput) ? shownInput : [])
    .filter((id) => typeof id === "string").slice(-20);

  if (!hasApiKey()) {
    throw new HttpsError(
      "failed-precondition",
      "Der Assistent ist noch nicht eingerichtet, es fehlt der API-Schlüssel."
    );
  }

  try {
    await countQuestion(request.auth.uid);

    const [recipes, query] = await Promise.all([
      loadRecipes(),
      askModels<RecipeQuery>(
        [SEARCH_MODEL, ADVICE_MODEL],
        [{role: "system", content: QUERY_PROMPT}, ...messages],
        QUERY_FORMAT,
        1500
      ),
    ]);
    if (WANTS_OTHERS.test(messages[messages.length - 1].content)) {
      query.previous = "exclude";
    }
    const found = searchRecipes(
      recipes, {...EMPTY_QUERY, ...query}, shownIds, MAX_CANDIDATES
    );

    const advice = await askModels<Advice>(
      [ADVICE_MODEL, SEARCH_MODEL],
      [{role: "system", content: advicePrompt(found)}, ...messages],
      ADVICE_FORMAT,
      1500
    );

    const picks = new Map<string, {id: string; reason: string}>();
    for (const {number, reason} of advice.picks) {
      const id = found.recipes[number - 1]?.id;
      if (id && !picks.has(id)) picks.set(id, {id, reason});
    }
    return {
      reply: advice.reply,
      recipes: [...picks.values()].slice(0, MAX_PICKS),
    };
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    console.error("Fehler beim Rezept-Assistenten:", error);
    if (error instanceof RateLimitError) {
      throw new HttpsError(
        "resource-exhausted",
        "Das kostenlose Kontingent ist gerade ausgeschöpft. Versuche es in " +
        "ein paar Minuten noch einmal."
      );
    }
    throw new HttpsError(
      "unavailable",
      "Der Assistent ist gerade nicht erreichbar. Versuche es später erneut.",
      {cause: errorCode(error)}
    );
  }
});
