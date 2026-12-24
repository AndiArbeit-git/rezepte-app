// Wochenplan-Widget für die kostenlose iPhone-App "Scriptable".
// Diese Datei ist eine Vorlage: Die Rezepte-App setzt unter "Einstellungen"
// den persönlichen Schlüssel ein und bietet den fertigen Code zum Kopieren an.
const KEY = "__WIDGET_KEY__";
const APP_URL = "https://rezepte-app-62b99.web.app/";
const API_URL = "https://us-central1-rezepte-app-62b99.cloudfunctions.net/weekWidget";

const INK = Color.dynamic(new Color("#1f2937"), new Color("#f3f4f6"));
const MUTED = Color.dynamic(new Color("#6b7280"), new Color("#9ca3af"));
const GREEN = Color.dynamic(new Color("#047857"), new Color("#6ee7b7"));
const TODAY = Color.dynamic(new Color("#d1fae5"), new Color("#064e3b"));

const files = FileManager.local();
const cachePath = files.joinPath(files.documentsDirectory(), "rezepte-woche.json");

// Lädt die Woche. Ohne Internet bleibt der letzte Stand stehen.
async function loadWeek() {
  const request = new Request(API_URL);
  request.headers = { Authorization: `Bearer ${KEY}` };
  request.timeoutInterval = 15;
  try {
    const data = await request.loadJSON();
    if (request.response.statusCode === 401) return { error: "Der Schlüssel gilt nicht mehr. Richte das Widget in der Rezepte-App neu ein." };
    if (!Array.isArray(data.days)) throw new Error("Unerwartete Antwort");
    files.writeString(cachePath, JSON.stringify(data));
    return data;
  } catch (err) {
    console.error(err);
    if (files.fileExists(cachePath)) return JSON.parse(files.readString(cachePath));
    return { error: "Der Wochenplan konnte nicht geladen werden." };
  }
}

const localDate = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, "0")).join("-");
const today = localDate(new Date());
const recipeUrl = (day, recipe) => `${APP_URL}#rezept/${encodeURIComponent(recipe.id)}/${day.id}`;
const dayName = (day) => day.id[0].toUpperCase() + day.id.slice(1);

function addText(parent, text, size, color, { bold = false, lines = 1 } = {}) {
  const element = parent.addText(text);
  element.font = bold ? Font.semiboldSystemFont(size) : Font.systemFont(size);
  element.textColor = color;
  element.lineLimit = lines;
  return element;
}

// Klein: nur heute, das ganze Widget öffnet das erste Gericht
function buildSmall(widget, days) {
  const day = days.find(d => d.date === today);
  addText(widget, "Heute", 13, GREEN, { bold: true });
  widget.addSpacer(6);
  if (!day?.recipes.length) addText(widget, "Nichts geplant", 15, MUTED, { lines: 2 });
  else {
    const [first, ...others] = day.recipes;
    addText(widget, first.name, 16, INK, { bold: true, lines: 4 });
    if (others.length > 0) {
      widget.addSpacer(4);
      addText(widget, `+ ${others.length} ${others.length === 1 ? "weiteres" : "weitere"}`, 12, MUTED);
    }
    widget.url = recipeUrl(day, first);
  }
  widget.addSpacer();
}

// Mittel: ab heute drei Tage. Groß: die ganze Woche. Jedes Gericht ist ein eigener Link.
function buildDays(widget, days, isLarge) {
  const start = Math.max(0, Math.min(days.findIndex(d => d.date === today), days.length - 3));
  const shown = isLarge ? days : days.slice(start, start + 3);
  const perDay = 2;
  if (isLarge) {
    addText(widget, "Diese Woche", 15, GREEN, { bold: true });
    widget.addSpacer(6);
  }
  shown.forEach(day => {
    const isToday = day.date === today;
    const row = widget.addStack();
    row.centerAlignContent();
    row.setPadding(2, 8, 2, 8);
    row.cornerRadius = 8;
    if (isToday) row.backgroundColor = TODAY;

    const label = row.addStack();
    label.size = new Size(30, 0);
    addText(label, dayName(day).slice(0, 2), 13, isToday ? GREEN : MUTED, { bold: true });
    label.addSpacer();

    const list = row.addStack();
    list.layoutVertically();
    list.spacing = 1;
    if (day.recipes.length === 0) addText(list, "–", 13, MUTED);
    day.recipes.slice(0, perDay).forEach((recipe, i) => {
      const more = i === perDay - 1 && day.recipes.length > perDay ? ` (+${day.recipes.length - perDay})` : "";
      const link = list.addStack();
      link.url = recipeUrl(day, recipe);
      addText(link, recipe.name + more, 13, day.date < today ? MUTED : INK, { bold: isToday });
    });
    row.addSpacer();
    widget.addSpacer(isLarge ? 3 : 2);
  });
  widget.addSpacer();
}

async function buildWidget(family) {
  const widget = new ListWidget();
  widget.backgroundColor = Color.dynamic(new Color("#ffffff"), new Color("#1c1c1e"));
  widget.url = APP_URL; // Tippen neben ein Gericht öffnet die Übersicht
  const { days, error } = await loadWeek();
  if (error) addText(widget, error, 13, INK, { lines: 5 });
  // Am Montag ohne Internet liegt nur noch die alte Woche im Speicher
  else if (!days.some(day => day.date === today)) addText(widget, "Der Plan für diese Woche ist noch nicht geladen.", 13, INK, { lines: 5 });
  else if (family === "small") buildSmall(widget, days);
  else {
    widget.setPadding(family === "medium" ? 8 : 12, 8, 8, 8);
    buildDays(widget, days, family !== "medium");
  }

  // Spätestens nach Mitternacht soll der neue Tag markiert sein. Den genauen Zeitpunkt bestimmt iOS.
  const midnight = new Date();
  midnight.setHours(24, 1, 0, 0);
  widget.refreshAfterDate = new Date(Math.min(Date.now() + 60 * 60 * 1000, midnight.getTime()));
  return widget;
}

if (config.runsInWidget) Script.setWidget(await buildWidget(config.widgetFamily));
else await (await buildWidget("large")).presentLarge(); // Vorschau beim Start in Scriptable
Script.complete();
