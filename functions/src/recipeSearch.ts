export interface AssistantRecipe {
  id: string;
  name: string;
  ingredients: string[];
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  time: string;
}

/** Wunsch des Nutzers, von der KI in Suchkriterien übersetzt. */
export interface RecipeQuery {
  mustHave: string[][];
  niceToHave: string[];
  avoid: string[];
  diet: "any" | "vegetarian" | "vegan";
  maxMinutes: number | null;
  maxCalories: number | null;
  maxCarbs: number | null;
  minProtein: number | null;
  previous: "neutral" | "keep" | "exclude";
}

export const EMPTY_QUERY: RecipeQuery = {
  mustHave: [],
  niceToHave: [],
  avoid: [],
  diet: "any",
  maxMinutes: null,
  maxCalories: null,
  maxCarbs: null,
  minProtein: null,
  previous: "neutral",
};

export interface SearchResult {
  recipes: AssistantRecipe[];
  // true, wenn nichts alle Kriterien erfüllt und nur Ähnliches gefunden wurde
  relaxed: boolean;
}

// Alle Muster gelten für Text aus normalize(): klein, ohne Umlaute und ß.
const MEAT_OR_FISH = new RegExp([
  "hahnchen", "huhn", "poularde", "geflugel", "\\bpute", "truthahn",
  "\\bente(n|\\b)", "\\bganse", "\\brind(er|s|fleisch|\\b)", "schwein",
  "\\bkalb", "\\blamm", "hirsch", "\\breh(rucken|keule)", "kaninchen",
  "speck", "schinken", "bacon", "salami", "chorizo", "sucuk", "wurst",
  "wiener", "salsiccia", "cabanossi", "corned beef", "\\bmett",
  "leberkas", "\\bleber", "kass?eler",
  "pancetta", "guanciale", "prosciutto", "bresaola", "pastrami",
  "roastbeef", "steak", "kotelett", "hackfleisch", "hack\\b",
  "\\bfleisch(?!tomate)", "bulette", "frikadelle", "gelatine",
  "fisch", "lachs", "forelle", "kabeljau", "garnele", "krabbe", "shrimp",
  "scampi", "muschel", "calamar", "tintenfisch", "pulpo", "oktopus",
  "sardelle", "sardine", "anchovi", "hering", "matjes", "makrele",
  "heilbutt", "zander", "dorade", "saibling", "scholle", "barsch",
  "\\baal\\b", "kaviar", "hummer", "surimi", "austern(?!pilz|seitling)",
].join("|"));

const OTHER_ANIMAL = new RegExp([
  "\\bei\\b", "eier\\b", "eigelb", "eiweiss", "\\beischnee", "milch",
  "joghurt", "quark", "kase", "sahne", "\\bbutter", "butter\\b",
  "schmalz", "schmand", "creme fraiche", "creme double", "ricotta",
  "mozzarella", "burrata", "parmesan", "pecorino", "feta", "gouda",
  "halloumi", "manchego", "emmentaler", "gorgonzola", "camembert",
  "cheddar", "gruyere", "mascarpone", "skyr", "kefir", "ghee", "whey",
  "honig", "mayonnaise", "aioli", "remoulade", "hollandaise", "taleggio",
  "pesto",
].join("|"));

// Namen, die nur wie tierische Produkte oder Nüsse klingen
const LOOKALIKES: [RegExp, string][] = [
  [/\S*(vegan|vegetarisch)\S*( \S+)?/g, " "],
  [/\bbutternuss/g, "butternut"],
  [/\bmuskatnuss/g, "muskat"],
  [/\btofuhack/g, "tofu"],
  [
    /\b(kokos|mandel|hafer|soja|reis|cashew)-?(milch|joghurt|sahne|quark)/g,
    "$1",
  ],
  [/\b(erdnuss|mandel|cashew|kakao)butter/g, "$1"],
];

/**
 * Vereinheitlicht Text für den Vergleich: klein, ohne Umlaute und Akzente.
 * @param {string} text Beliebiger Text
 * @return {string} Vergleichbarer Text
 */
export function normalize(text: string): string {
  return text.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss");
}

/**
 * Prüft, ob ein Suchwort vorkommt. Lange Wörter gelten auch mitten in
 * Zusammensetzungen, kurze nur am Wortrand, sonst träfe "Reis" auch
 * "Preiselbeeren" und "Ei" fast alles.
 * @param {string} text Text aus normalize()
 * @param {string} term Suchwort
 * @return {boolean} true bei einem Treffer
 */
export function matchesTerm(text: string, term: string): boolean {
  let word = normalize(term).trim();
  if (word.length < 2) return false;
  // Plural und Singular gleich behandeln: Tomaten/Tomate, Nüsse/Nuss
  if (word.length > 4) {
    const stem = word.replace(/(en|n|e|s)$/, "");
    if (stem.length >= 4) word = stem;
  }
  if (word.length > 4) return text.includes(word);
  const escaped = word.replace(/[^\p{L}\p{N}]/gu, "\\$&");
  return new RegExp(
    word.length < 4 ? `\\b${escaped}\\b` : `\\b${escaped}|${escaped}\\b`
  ).test(text);
}

/**
 * Liest eine Dauer wie "30 Minuten" oder "1:15 Stunden".
 * @param {string} text Text aus normalize()
 * @return {number|null} Minuten, null ohne lesbare Angabe
 */
function parseDuration(text: string): number | null {
  const match = text.match(/(\d+)(?::(\d+))?\s*([¼½¾])?\s*(mi|st|h\b)/);
  if (!match) return null;
  if (match[4] === "mi") return Number(match[1]);
  const fraction = {"¼": 15, "½": 30, "¾": 45}[match[3]] ?? 0;
  return Number(match[1]) * 60 + Number(match[2] ?? 0) + fraction;
}

/**
 * Liest die gesamten Minuten aus Angaben wie "30 Minuten" oder "20 Minuten
 * plus 40 Minuten Garzeit", wie readTime() in app.js.
 * @param {string} time Zeitangabe aus dem Rezept
 * @return {number|null} Minuten, Infinity bei zusätzlicher Gar- oder
 *   Wartezeit unbekannter Länge, null ohne lesbare Angabe
 */
export function parseMinutes(time: string): number | null {
  const text = normalize(time);
  const parts = text.split(/\+|\bpl?us/);
  const durations = parts.map(parseDuration);
  if (durations.every((duration) => duration === null)) return null;
  if (parts.length === 1 && text.includes("zeit")) return Infinity;
  return durations.reduce<number>(
    (sum, duration) => sum + (duration ?? Infinity), 0
  );
}

/**
 * Prüft Ernährungsform und Ausschlüsse. Diese Kriterien werden nie gelockert.
 * @param {AssistantRecipe} recipe Rezept
 * @param {RecipeQuery} query Suchkriterien
 * @return {boolean} true, wenn das Rezept erlaubt ist
 */
function isAllowed(recipe: AssistantRecipe, query: RecipeQuery): boolean {
  if (query.diet === "any" && query.avoid.length === 0) return true;
  let text = normalize([recipe.name, ...recipe.ingredients].join(" | "));
  for (const [pattern, replacement] of LOOKALIKES) {
    text = text.replace(pattern, replacement);
  }
  if (query.diet !== "any" && MEAT_OR_FISH.test(text)) return false;
  if (query.diet === "vegan" && OTHER_ANIMAL.test(text)) return false;
  return !query.avoid.some((term) => matchesTerm(text, term));
}

/**
 * Sucht die passendsten Rezepte für die Beratung durch die KI heraus.
 * @param {AssistantRecipe[]} recipes Ganze Sammlung
 * @param {RecipeQuery} query Suchkriterien
 * @param {string[]} shownIds Vorgeschlagene Rezepte, neueste zuletzt
 * @param {number} limit Höchstzahl der Ergebnisse
 * @return {SearchResult} Beste Treffer zuerst
 */
export function searchRecipes(
  recipes: AssistantRecipe[],
  query: RecipeQuery,
  shownIds: string[],
  limit: number
): SearchResult {
  const shown = new Set(shownIds);
  const scored = recipes
    .filter((recipe) => isAllowed(recipe, query))
    .filter(({id}) => query.previous !== "exclude" || !shown.has(id))
    .map((recipe) => {
      const name = normalize(recipe.name);
      // Kürbiskerne machen aus einem Brot kein Kürbisgericht
      const ingredients = normalize(recipe.ingredients.join(" | "))
        .replace(/\bkurbiskern/g, "kern");
      const rate = (term: string) =>
        matchesTerm(name, term) ? 3 : matchesTerm(ingredients, term) ? 1 : 0;

      let missed = 0;
      // Zufall mischt Gleichwertiges, damit nicht immer dasselbe kommt
      let score = Math.random();
      for (const alternatives of query.mustHave) {
        const best = Math.max(0, ...alternatives.map(rate));
        if (best === 0) missed++;
        score += best * 3;
      }
      for (const term of query.niceToHave) score += rate(term);

      const limits: [number | null, number | null, 1 | -1][] = [
        [query.maxMinutes, parseMinutes(recipe.time), 1],
        [query.maxCalories, recipe.calories, 1],
        [query.maxCarbs, recipe.carbs, 1],
        [query.minProtein, recipe.protein, -1],
      ];
      for (const [bound, value, direction] of limits) {
        if (bound === null) continue;
        // Unbekannte Werte nicht ausschließen, aber hinter bekannte stellen
        if (value === null) score -= 5;
        else if ((value - bound) * direction > 0) missed++;
      }
      return {recipe, score, missed};
    })
    .sort((a, b) => a.missed - b.missed || b.score - a.score);

  const exact = scored.filter(({missed}) => missed === 0);
  const relaxed = exact.length === 0 && scored.length > 0;
  const found = (relaxed ? scored : exact).map(({recipe}) => recipe);

  // Bei Rückfragen wie "Welches davon geht schneller?" zählen die gezeigten
  if (query.previous === "keep") {
    const kept = [...shown].reverse()
      .flatMap((id) => recipes.find((recipe) => recipe.id === id) ?? []);
    const others = found.filter(({id}) => !shown.has(id));
    return {recipes: [...kept, ...others].slice(0, limit), relaxed};
  }
  return {recipes: found.slice(0, limit), relaxed};
}
