import {HttpsError, onCall, onRequest} from "firebase-functions/v2/https";
import {getFirestore} from "firebase-admin/firestore";
import {createHash, randomBytes, timingSafeEqual} from "crypto";
import {isAllowed, requireMember} from "./access";

// Ein Widget kann sich nicht mit Google anmelden. Es bekommt deshalb einen
// eigenen Schlüssel "<uid>.<Zufallswert>", der nur die laufende Woche liest.
// In "widgetKeys" steht nur der Hash, nie der Schlüssel selbst.
const hash = (secret: string) => createHash("sha256").update(secret).digest();

const DAY_IDS = [
  "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag",
  "sonntag",
];

/**
 * Ermittelt die laufende Woche in deutscher Zeit, wie thisWeek() in app.js.
 * @param {Date} now Zeitpunkt
 * @return {string[]} Montag bis Sonntag als JJJJ-MM-TT
 */
export function weekDates(now: Date): string[] {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
  // Ab hier nur noch Kalendertage, UTC kennt keine Zeitumstellung
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return DAY_IDS.map(() => {
    const day = date.toISOString().slice(0, 10);
    date.setUTCDate(date.getUTCDate() + 1);
    return day;
  });
}

/**
 * Prüft den Schlüssel eines Widgets.
 * @param {string} header Inhalt von "Authorization"
 * @return {Promise<boolean>} true, wenn er gilt und das Konto noch Zugang hat
 */
async function isValidKey(header: string): Promise<boolean> {
  const [, uid, secret] =
    /^Bearer ([A-Za-z0-9]{1,128})\.([A-Za-z0-9_-]{43})$/.exec(header) ?? [];
  if (!uid) return false;
  const key = (await getFirestore().doc(`widgetKeys/${uid}`).get()).data();
  return Boolean(key) &&
    timingSafeEqual(Buffer.from(key?.hash, "hex"), hash(secret)) &&
    await isAllowed(key?.email);
}

/**
 * Liest die Gerichte der laufenden Woche.
 * @param {Date} now Zeitpunkt
 * @return {Promise<object>} Tage mit Datum und Rezepten
 */
async function readWeek(now: Date) {
  const db = getFirestore();
  const dates = weekDates(now);
  const plan = (await db.doc(`weeklyPlan/${dates[0]}`).get()).data() ?? {};
  const idsOf = (dayId: string): string[] =>
    (Array.isArray(plan[dayId]) ? plan[dayId] : [])
      .map((item: {rId?: unknown}) => item?.rId)
      .filter((id: unknown): id is string =>
        typeof id === "string" && /^[^/]+$/.test(id));

  const ids = [...new Set(DAY_IDS.flatMap(idsOf))];
  const recipes = ids.length === 0 ? [] : await db.getAll(
    ...ids.map((id) => db.doc(`recipes/${id}`)),
    {fieldMask: ["name", "title"]}
  );
  const names = new Map(recipes.filter((recipe) => recipe.exists).map(
    (recipe) => [recipe.id, recipe.get("name") || recipe.get("title") ||
      "Rezept"]
  ));
  return {
    days: DAY_IDS.map((id, i) => ({
      id,
      date: dates[i],
      recipes: idsOf(id).filter((rId) => names.has(rId))
        .map((rId) => ({id: rId, name: names.get(rId)})),
    })),
  };
}

// Erstellt oder löscht den Widget-Schlüssel des angemeldeten Kontos. Ein neuer
// Schlüssel ersetzt den bisherigen.
export const manageWidgetKey = onCall({maxInstances: 5}, async (request) => {
  const {uid, email} = await requireMember(request);
  const ref = getFirestore().doc(`widgetKeys/${uid}`);
  const action = request.data?.action;
  if (action === "remove") {
    await ref.delete();
    return {};
  }
  if (action !== "create") {
    throw new HttpsError("invalid-argument", "Unbekannte Aktion.");
  }
  const secret = randomBytes(32).toString("base64url");
  await ref.set({
    hash: hash(secret).toString("hex"), email, createdAt: new Date(),
  });
  return {key: `${uid}.${secret}`};
});

export const weekWidget = onRequest({maxInstances: 5}, async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.status(405).json({error: "method-not-allowed"});
    return;
  }
  try {
    if (!(await isValidKey(req.get("authorization") ?? ""))) {
      res.status(401).json({error: "invalid-key"});
      return;
    }
    res.json(await readWeek(new Date()));
  } catch (error) {
    console.error("Woche für das Widget nicht gelesen:", error);
    res.status(500).json({error: "internal"});
  }
});
