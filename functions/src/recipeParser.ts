import {decodeHTML} from "entities";

export interface ImportedIngredient {
  name: string;
  amount: number;
  unit: string;
}

export interface ImportedRecipe {
  name: string;
  /** Portionen, für die die Zutaten gelten; null, wenn unbekannt. */
  servings: number | null;
  ingredients: ImportedIngredient[];
  /** Nährwerte pro Portion. */
  nutrition: {
    calories: number | null;
    protein: number | null;
    carbs: number | null;
    fat: number | null;
  };
  steps: string[];
  /** Zeit wie "20 Minuten plus 40 Minuten Garzeit", leer ohne Angabe. */
  time: string;
  /** Link zum Foto, möglicherweise relativ; leer, wenn keins angegeben ist. */
  imageLink: string;
}

type JsonObject = Record<string, unknown>;

const MAX_INGREDIENTS = 100;
const MAX_STEPS = 100;

const FRACTIONS: Record<string, number> = {
  "½": 1 / 2, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 1 / 4, "¾": 3 / 4,
  "⅕": 1 / 5, "⅛": 1 / 8, "⅜": 3 / 8, "⅝": 5 / 8, "⅞": 7 / 8,
};

// Schreibweisen je Einheit, ohne Punkt und Mehrzahl-Zusätze wie "(n)".
const UNITS: [string, number, string[]][] = [
  ["g", 1, ["g", "gr", "gramm"]],
  ["g", 1000, ["kg", "kilo", "kilogramm"]],
  ["ml", 1, ["ml", "milliliter"]],
  ["ml", 10, ["cl"]],
  ["ml", 100, ["dl"]],
  ["ml", 1000, ["l", "liter"]],
  ["Stücke", 1, ["stück", "stücke", "stk", "st"]],
  ["EL", 1, ["el", "esslöffel", "tbsp", "tablespoon", "tablespoons"]],
  ["TL", 1, ["tl", "teelöffel", "tsp", "teaspoon", "teaspoons"]],
  ["Tasse", 1, ["tasse", "tassen", "cup", "cups"]],
  ["Prise", 1, ["prise", "prisen"]],
  ["Msp.", 1, ["msp", "messerspitze", "messerspitzen"]],
  ["Pck.", 1, ["pck", "pkt", "pk", "päckchen", "packung", "packungen",
    "paket", "pakete", "beutel"]],
  ["Dose", 1, ["dose", "dosen"]],
  ["Glas", 1, ["glas", "gläser"]],
  ["Becher", 1, ["becher"]],
  ["Flasche", 1, ["flasche", "flaschen"]],
  ["Bund", 1, ["bund", "bd"]],
  ["Zehe", 1, ["zehe", "zehen"]],
  ["Scheibe", 1, ["scheibe", "scheiben"]],
  ["Stange", 1, ["stange", "stangen"]],
  ["Zweig", 1, ["zweig", "zweige"]],
  ["Stiel", 1, ["stiel", "stiele"]],
  ["Blatt", 1, ["blatt", "blätter"]],
  ["Würfel", 1, ["würfel"]],
  ["Kugel", 1, ["kugel", "kugeln"]],
  ["Kopf", 1, ["kopf", "köpfe"]],
  ["Rolle", 1, ["rolle", "rollen"]],
  ["Handvoll", 1, ["handvoll"]],
  ["Spritzer", 1, ["spritzer"]],
  ["Tropfen", 1, ["tropfen"]],
  ["Schuss", 1, ["schuss"]],
];
const UNIT_BY_SPELLING = new Map(UNITS.flatMap(([unit, factor, spellings]) =>
  spellings.map((spelling) => [spelling, {unit, factor}] as const)
));

const FRACTION_CHARS = Object.keys(FRACTIONS).join("");
const NUMBER = `(?:\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d*\\s*[${FRACTION_CHARS}]|` +
  "\\d{1,3}(?:\\.\\d{3})+(?!\\d)|\\d+(?:[.,]\\d+)?)";
const AMOUNT = new RegExp(
  `^(?:ca\\.?|circa|etwa)?\\s*(${NUMBER})(?:\\s*(?:-|–|bis)\\s*(${NUMBER}))?`,
  "i"
);
const SIZE = /^(kl\.|kleine[rsn]?|gr\.|große[rsn]?)\s+/i;
const HEAPED = /^,?\s*(?:gestr\.|gestrichene?r?|geh\.|gehäufte?r?)\s+/i;

/**
 * Macht aus einem Text der Seite reinen Text ohne HTML. Spitze Klammern
 * werden auch nach dem Dekodieren entfernt, damit kein HTML übrig bleibt.
 * @param {unknown} value Wert aus den Rezeptdaten
 * @param {number} maxLength Längste erlaubte Ausgabe
 * @return {string} Bereinigter Text, leer bei anderen Typen
 */
function cleanText(value: unknown, maxLength = 200): string {
  if (typeof value !== "string") return "";
  // Manche Seiten kodieren doppelt ("&amp;amp;").
  return decodeHTML(decodeHTML(value))
    .replace(/<[^>]*>/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .replace(/ ([.,;:!?])/g, "$1")
    .trim()
    .slice(0, maxLength);
}

/**
 * Liest eine Zahl wie "1 ½", "3/4", "0,5" oder "1.500".
 * @param {string} text Zahl als Text
 * @return {number} Wert
 */
function parseNumber(text: string): number {
  const fraction = /^(?:(\d+)\s+)?(\d+)\/(\d+)$/.exec(text);
  if (fraction) {
    const [, whole, top, bottom] = fraction;
    return Number(whole ?? 0) + (Number(top) / Number(bottom) || 0);
  }
  const char = text.slice(-1);
  if (char in FRACTIONS) {
    return Number(text.slice(0, -1).trim()) + FRACTIONS[char];
  }
  if (/^\d{1,3}(\.\d{3})+$/.test(text)) return Number(text.replace(/\./g, ""));
  return Number(text.replace(",", "."));
}

/**
 * Trennt eine Einheit vom Anfang eines Textes ab.
 * @param {string} text Text nach der Menge, z. B. "EL Öl"
 * @return {object | null} Einheit und Rest, null ohne bekannte Einheit
 */
function splitUnit(text: string) {
  const match = /^([^\s,]+),?\s+(.+)$/.exec(text);
  if (!match) return null;
  const known = UNIT_BY_SPELLING.get(match[1].toLowerCase().replace(/\.$/, ""));
  return known ? {...known, rest: match[2]} : null;
}

/**
 * Zerlegt eine Zutatenzeile in Menge, Einheit und Name. kg und l werden zu g
 * und ml, damit die Einkaufsliste sie mit anderen Rezepten zusammenzählt.
 * @param {unknown} value Zeile wie "1 ½ kg Kartoffel(n)"
 * @return {ImportedIngredient | null} null bei leeren Zeilen
 */
export function parseIngredient(value: unknown): ImportedIngredient | null {
  const line = cleanText(value)
    .replace(/(\p{L})(?:\((?:n|e|en|er|s|se)\)|\/(?:n|e|en|er)(?!\p{L}))/gu,
      "$1");
  if (!line) return null;

  const match = AMOUNT.exec(line);
  const rest = match ? line.slice(match[0].length).trim() : "";
  if (!match || !rest) {
    const name = line.replace(/^(?:etwas|n\. ?B\.|nach Belieben)\s+/i, "");
    return {name, amount: 0, unit: ""};
  }
  // Bei "2-3" zählt der höhere Wert, damit der Einkauf reicht.
  const amount = parseNumber(match[2] ?? match[1]);

  const size = SIZE.exec(rest);
  const sized = size && splitUnit(rest.slice(size[0].length));
  if (sized) {
    return {
      name: sized.rest,
      amount: amount * sized.factor,
      unit: `${size[1]} ${sized.unit}`,
    };
  }
  const split = splitUnit(rest);
  if (!split) return {name: rest, amount, unit: "Stücke"};
  return {
    name: split.rest.replace(HEAPED, ""),
    amount: amount * split.factor,
    unit: split.unit,
  };
}

/**
 * Liest die erste Zahl aus einem Text oder einer Liste.
 * @param {unknown} value Wert wie 4, "4 Portionen" oder ["4"]
 * @return {number | null} Zahl größer 0, sonst null
 */
function firstNumber(value: unknown): number | null {
  if (Array.isArray(value)) {
    return value.map(firstNumber).find((n) => n !== null) ?? null;
  }
  const match = new RegExp(NUMBER).exec(
    typeof value === "number" ? String(value) : cleanText(value)
  );
  const number = match ? parseNumber(match[0].trim()) : 0;
  return number > 0 && Number.isFinite(number) ? number : null;
}

/**
 * Liest die Kalorien und rechnet reine kJ-Angaben um.
 * @param {unknown} value Wert wie "450 kcal"
 * @return {number | null} kcal
 */
function parseCalories(value: unknown): number | null {
  const text = cleanText(value);
  const kcal = new RegExp(`(${NUMBER})\\s*kcal`, "i").exec(text);
  if (kcal) return firstNumber(kcal[1]);
  const number = firstNumber(value);
  return number && /kj/i.test(text) ? Math.round(number / 4.184) : number;
}

/**
 * Liest die Arbeitsschritte. Üblich sind ein Text mit Absätzen, eine Liste
 * von Texten oder HowToStep-Objekte, auch verschachtelt in HowToSection.
 * @param {unknown} value Wert von recipeInstructions
 * @return {string[]} Ein Eintrag pro Schritt
 */
function parseSteps(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(parseSteps);
  if (typeof value === "string") {
    return decodeHTML(value)
      .split(/[\r\n]+|<\/?(?:p|br|li|ol|ul|div)\b[^>]*>/i)
      .map((step) => cleanText(step, 2000).replace(/^\d+[.)]\s+/, ""))
      .filter((step) => step !== "");
  }
  if (!value || typeof value !== "object") return [];
  const step = value as JsonObject;
  return parseSteps(step.itemListElement ?? step.text ?? step.name);
}

/**
 * Liest eine Dauer im ISO-Format von schema.org.
 * @param {unknown} value Wert wie "PT1H15M"
 * @return {number} Minuten, 0 ohne lesbare Angabe
 */
function parseIsoDuration(value: unknown): number {
  const match = /^P(?:(\d+)D)?(?:T(?:([\d.]+)H)?(?:([\d.]+)M)?)?/i
    .exec(cleanText(value));
  if (!match) return 0;
  const [days, hours, minutes] =
    match.slice(1).map((part) => Number(part ?? 0) || 0);
  return Math.round((days * 24 + hours) * 60 + minutes);
}

/**
 * Schreibt eine Dauer so, wie sie auch in den Heften steht.
 * @param {number} minutes Dauer in Minuten
 * @return {string} Text wie "45 Minuten" oder "1:15 Stunden"
 */
function formatDuration(minutes: number): string {
  if (minutes < 60) return minutes === 1 ? "1 Minute" : `${minutes} Minuten`;
  if (minutes === 60) return "1 Stunde";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hours}${rest ? `:${String(rest).padStart(2, "0")}` : ""} Stunden`;
}

/**
 * Fasst die Zeiten zusammen. Vorn steht die Arbeitszeit, danach folgen die
 * übrigen Zeiten mit "plus". Daran erkennt sie der Zeitfilter der App.
 * @param {JsonObject} recipe Rezept aus den JSON-LD-Daten
 * @return {string} Zeitangabe, leer ohne lesbare Zeiten
 */
function parseTime(recipe: JsonObject): string {
  const prep = parseIsoDuration(recipe.prepTime);
  const cook = parseIsoDuration(recipe.cookTime);
  const total = parseIsoDuration(recipe.totalTime);
  // Ohne Arbeitszeit lässt sich die Gesamtzeit nicht aufteilen
  if (!prep) {
    const time = Math.max(cook, total);
    return time ? formatDuration(time) : "";
  }
  const rest = total - prep - cook;
  return [
    formatDuration(prep),
    cook > 0 && `${formatDuration(cook)} Garzeit`,
    rest > 0 && `${formatDuration(rest)} ${cook ? "Ruhezeit" : "Wartezeit"}`,
  ].filter(Boolean).join(" plus ");
}

/**
 * Sucht den Link eines Fotos, auf das nur per "@id" verwiesen wird. So bindet
 * zum Beispiel Chefkoch das Foto ein.
 * @param {unknown} node Teil der JSON-LD-Daten
 * @param {unknown} id Gesuchte "@id"
 * @param {number} depth Verbleibende Suchtiefe
 * @return {string} Link, leer ohne Treffer
 */
function findImageById(node: unknown, id: unknown, depth = 6): string {
  if (!node || typeof node !== "object" || depth === 0) return "";
  if ((node as JsonObject)["@id"] === id) {
    const link = parseImage(node);
    if (link) return link;
  }
  for (const child of Object.values(node)) {
    const link = findImageById(child, id, depth - 1);
    if (link) return link;
  }
  return "";
}

/**
 * Liest den Link zum ersten Foto.
 * @param {unknown} value Text, ImageObject oder eine Liste davon
 * @param {unknown} data Alle JSON-LD-Daten, um Verweise aufzulösen
 * @return {string} Link, leer ohne Foto
 */
function parseImage(value: unknown, data?: unknown): string {
  if (typeof value === "string") return decodeHTML(value).trim();
  if (Array.isArray(value)) {
    return value.map((image) => parseImage(image, data)).find(Boolean) ?? "";
  }
  if (!value || typeof value !== "object") return "";
  const image = value as JsonObject;
  return parseImage(image.url ?? image.contentUrl) ||
    (image["@id"] ? findImageById(data, image["@id"]) : "");
}

/**
 * Liest das Vorschaubild, das Seiten für soziale Netzwerke angeben.
 * @param {string} html Quelltext der Seite
 * @return {string} Link, leer ohne Vorschaubild
 */
function parsePreviewImage(html: string): string {
  const tag = /<meta\b[^>]*\bproperty=["']og:image["'][^>]*>/i.exec(html)?.[0];
  const content = /\bcontent=(?:"([^"]*)"|'([^']*)')/i.exec(tag ?? "");
  return parseImage(content?.[1] ?? content?.[2]);
}

/**
 * Sucht rekursiv nach einem Objekt vom Typ "Recipe".
 * @param {unknown} node Teil der JSON-LD-Daten
 * @param {number} depth Verbleibende Suchtiefe
 * @return {JsonObject | null} Rezept oder null
 */
function findRecipe(node: unknown, depth = 6): JsonObject | null {
  if (!node || typeof node !== "object" || depth === 0) return null;
  if (!Array.isArray(node)) {
    const types = [(node as JsonObject)["@type"]].flat();
    if (types.some((t) => /(^|[/:])Recipe$/.test(String(t)))) {
      return node as JsonObject;
    }
  }
  for (const child of Object.values(node)) {
    const recipe = findRecipe(child, depth - 1);
    if (recipe) return recipe;
  }
  return null;
}

/**
 * Liest das Rezept aus den strukturierten Daten (schema.org, JSON-LD), die
 * Rezeptseiten für Suchmaschinen einbetten.
 * @param {string} html Quelltext der Seite
 * @return {ImportedRecipe | null} null, wenn die Seite kein Rezept enthält
 */
export function parseRecipe(html: string): ImportedRecipe | null {
  const scripts = html.matchAll(
    /<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script\s*>/gi
  );
  for (const [, json] of scripts) {
    let data: unknown;
    try {
      // Unerlaubte Zeilenumbrüche in Texten kommen auf echten Seiten vor.
      // eslint-disable-next-line no-control-regex
      data = JSON.parse(json.replace(/[\u0000-\u001f]+/g, " "));
    } catch {
      continue;
    }
    const recipe = findRecipe(data);
    if (!recipe) continue;

    const name = cleanText(recipe.name);
    const ingredients = [recipe.recipeIngredient ?? recipe.ingredients]
      .flat()
      .slice(0, MAX_INGREDIENTS)
      .map(parseIngredient)
      .filter((ingredient) => ingredient !== null);
    if (!name || ingredients.length === 0) continue;

    const nutrition = ([recipe.nutrition].flat()[0] ?? {}) as JsonObject;
    return {
      name,
      servings: firstNumber(recipe.recipeYield),
      ingredients,
      nutrition: {
        calories: parseCalories(nutrition.calories),
        protein: firstNumber(nutrition.proteinContent),
        carbs: firstNumber(nutrition.carbohydrateContent),
        fat: firstNumber(nutrition.fatContent),
      },
      steps: parseSteps(recipe.recipeInstructions).slice(0, MAX_STEPS),
      time: parseTime(recipe),
      imageLink: parseImage(recipe.image, data) || parsePreviewImage(html),
    };
  }
  return null;
}
