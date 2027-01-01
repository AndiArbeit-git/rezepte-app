import {BRING_ARTICLES} from "./bringCatalog";

export interface BringMatch {
  /** Deutscher Artikelname, wie ihn Bring! anzeigt */
  article: string;
  /** Name, unter dem Bring! den Artikel führt */
  itemId: string;
  /** Genauere Bezeichnung aus dem Rezept, leer wenn der Artikel genügt */
  detail: string;
}

/**
 * Zutaten, die im Katalog anders heißen. Geprüft wird der vereinfachte Name
 * (siehe simplify) in dieser Reihenfolge, der erste Treffer gilt.
 */
const RULES: [RegExp, string][] = [
  // Sieht nach einem Katalogartikel aus, ist aber etwas anderes
  [/erdnussbutter|kakaobutter|butterschmalz|(nuss|kern|cashew)mus$/, ""],
  [/reispapier|hefeflocken|tonkabohne|erdmandel|kapernapfel/, ""],
  [/(guarkern|brotkern|kokos)mehl|knoblauchpulver|eintopf/, ""],
  [/pesto/, "Pesto"],
  [/rosa beeren|pfefferbeere/, "Pfefferkörner"],
  [/sirup$|agavendicksaft/, "Sirup"],

  [/(^| )(ei|eier|eigelbe?|eiweiss|eiklar)$/, "Eier"],
  [/knoblauch/, "Knoblauch"],
  [/(fruhlings|lauch)zwiebel/, "Frühlingszwiebeln"],
  [/(silber|perl)zwiebel/, "Silberzwiebeln"],
  [/rostzwiebel/, ""],
  [/schnittlauch/, "Schnittlauch"],
  [/zwiebel|schalotte/, "Zwiebeln"],

  [/(stuckige|passierte?|geschalte|gehackte) .*tomaten|dosentomate|passata/,
    "Dosentomaten"],
  [/(getrocknete|getr\.) .*tomaten/, "getrocknete Tomaten"],
  [/(kirsch|cherry|cocktail|dattel|mini)-?(strauch)?tomate/,
    "Cherrytomaten"],
  [/tomatenmark/, "Tomatenmark"],
  [/tomatensauce/, "Tomatensauce"],
  [/tomate(?!nessig)/, "Tomaten"],

  [/paprikapulver/, "Paprikapulver"],
  [/paprikamark|ajvar/, ""],
  [/paprika/, "Paprika"],
  [/(chili|pfeffer)schote|chiliflocken|chilipulver|cayenne|peperoni/,
    "Chili"],
  [/pfefferkorn/, "Pfefferkörner"],
  [/zitronenpfeffer|pfeffer$/, "Pfeffer"],
  [/(meer|stein|krauter)salz|fleur de sel|salzflocken/, "Salz"],
  [/kurkuma/, "Kurkuma"],
  [/lorbeer/, "Lorbeer"],
  [/koriander(grun|blatt|saat|samen|korner|pulver)/, "Koriander"],
  [/petersilie(?!nwurzel)/, "Petersilie"],
  [/(^| )minze|minzeblatt|minzblatt/, "Pfefferminze"],
  [/zimt/, "Zimt"],
  [/vanillezucker/, "Vanillezucker"],
  [/vanillepudding|puddingpulver/, "Puddingpulver"],
  [/vanilleeis/, "Eis"],
  [/vanille(?!-quark)/, "Vanille"],
  [/basilikum/, "Basilikum"],
  [/krauter(mischung)?( der provence)?$/, "Kräuter"],

  [/zitronen?(saft|schale|abrieb|scheibe|spalte|zeste)/, "Zitrone"],
  [/limetten?(saft|schale|abrieb|scheibe|spalte|blatt)/, "Limette"],
  [/orangen(schale|abrieb|zeste|filet)/, "Orange"],
  [/apfelessig/, "Essig"],
  [/apfel$/, "Äpfel"],

  [/balsamico/, "Balsamico"],
  [/essig$/, "Essig"],
  [/olivenol/, "Olivenöl"],
  [/ol$|olspray/, "Öl"],
  [/sojasauce|sojasosse|tamari$|shoyu/, "Sojasauce"],
  [/senf(?!korn|saat|pulver)/, "Senf"],
  [/mayonnaise/, "Mayonnaise"],
  [/gemuse(bruhe|fond)/, "Gemüsebrühe"],
  [/bruhe|bouillon|fond$/, "Brühe"],
  [/gewurzgurke|cornichon|essiggurke/, "Essiggurken"],
  [/gurke/, "Gurke"],
  [/couscous/, "Couscous"],
  [/kichererbse(?!n-?(mehl|nudel|pasta))/, "Kichererbsen"],
  [/kidneybohne/, "Kidneybohnen"],
  [/(grune|brech|prinzess|busch)[ -]?bohne/, "Grüne Bohnen"],
  [/bohne(n|nkerne)?$/, "Bohnen"],
  [/linsen$/, "Linsen"],
  [/erbsen$/, "Erbsen"],

  [/mohre|karotte/, "Möhren"],
  [/brokkoli|broccoli/, "Brokkoli"],
  [/blumenkohl/, "Blumenkohl"],
  [/grunkohl/, "Grünkohl"],
  [/(weiss|rot|spitz|china|rosen)kohl|wirsing/, "Kohl"],
  [/spinat/, "Spinat"],
  [/rote[ -]bete(?!-saft)/, "Rote Bete"],
  [/sellerie/, "Sellerie"],
  [/romersalat|romanasalat/, "Römersalat"],
  [/(kopf|feld|berg|pfluck|blatt|endivien|frisee|babyleaf-|krauter)salat/,
    "Salat"],
  [/salat-mix|lollo|radicchio|chicoree/, "Salat"],
  [/rucola|rauke/, "Rucola"],
  [/(^| )(porree|lauch)(stangen?)?$/, "Lauch"],
  [/kurbis(?!kern|brot)/, "Kürbis"],
  [/susskartoffel/, "Süßkartoffeln"],
  [/kartoffel(n)?$/, "Kartoffeln"],
  [/champignon/, "Champignons"],
  [/pilze?$|pfifferling|kr.uterseitling|kr.uter-seitling/, "Pilze"],
  [/spargel/, "Spargel"],
  [/zucchini/, "Zucchini"],
  [/aubergine/, "Aubergine"],
  [/fenchel(?!saat|samen)/, "Fenchel"],
  [/avocado/, "Avocado"],
  [/ingwer/, "Ingwer"],
  [/oliven$/, "Oliven"],
  [/(mais)korner$/, "Mais"],
  [/heidelbeer|blaubeer/, "Heidelbeeren"],
  [/himbeer(?!-quark)/, "Himbeeren"],
  [/erdbeer/, "Erdbeeren"],
  [/brombeer/, "Brombeeren"],
  [/beeren(mischung)?$/, "Beeren"],
  [/granatapfel/, "Granatapfel"],

  [/hahnchenbrust|huhnerbrust|hahnchenfilet|hahnchenbrustfilet/,
    "Hähnchenbrust"],
  [/hahnchen|huhnchen|poularde|^huhn$|suppenhuhn/, "Hähnchen"],
  [/hackfleisch|hack$|tatar$/, "Hackfleisch"],
  [/steak/, "Steak"],
  [/schnitzel$/, "Schnitzel"],
  [/^puten/, "Fleisch"],
  [/rinder(filet|huft|gulasch|braten|roulade)|roastbeef/, "Rindfleisch"],
  [/schweine(filet|lende|nacken|schulter|bauch|rucken|kotelett|medaillon)/,
    "Schweinefleisch"],
  [/lamm/, "Lamm"],
  [/^kalbs/, "Kalbfleisch"],
  [/speck|pancetta/, "Speck"],
  [/(roh|parma|serrano-)schinken|(roher|getrockneter?n?) schinken/,
    "Rohschinken"],
  [/gekochter schinken/, "Kochschinken"],
  [/schinken/, "Schinken"],
  [/(seelachs|kabeljau|forelle|zander|barsch|dorsch|makrele|heilbutt)/,
    "Fisch"],
  [/dorade|matjes|hering/, "Fisch"],
  [/sardelle/, "Sardellen"],
  [/muschel/, "Muscheln"],
  [/lachs/, "Lachs"],
  [/thunfisch/, "Thunfisch"],
  [/garnele|shrimp|krabben/, "Garnelen"],
  [/bratwurst/, "Bratwurst"],
  [/salami/, "Salami"],
  [/wurst(e|chen)?$|cabanossi|chorizo|sucuk|mettende|salsiccia/, "Wurst"],
  [/kasseler/, "Kassler"],
  [/tofu/, "Tofu"],

  [/creme fraiche/, "Crème fraîche"],
  [/saure sahne|sauerrahm/, "Saure Sahne"],
  [/(schlag|koch)?sahne$/, "Sahne"],
  [/frischkase/, "Frischkäse"],
  [/magerquark/, "Magerquark"],
  [/quark$/, "Quark"],
  [/skyr/, "Skyr"],
  [/jog(h)?urt$/, "Joghurt"],
  [/mandel(drink|milch)/, "Mandelmilch"],
  [/hafer(drink|milch)/, "Hafermilch"],
  [/soja(drink|milch)/, "Sojamilch"],
  [/kokos(milch|drink)/, "Kokosmilch"],
  [/buttermilch/, "Buttermilch"],
  [/(voll|frisch|h-)milch$/, "Milch"],
  [/suss?rahmbutter|sauerrahmbutter/, "Butter"],
  [/parmesan/, "Parmesan"],
  [/mozzarella/, "Mozzarella"],
  [/gouda/, "Gouda"],
  [/feta|hirtenkase|schafskase/, "Feta"],
  [/reibekase|geriebener kase/, "Reibekäse"],
  [/kase$|ziegenkase|cheddar|emmentaler|gruyere|pecorino|halloumi|manchego/,
    "Käse"],

  [/dinkel(vollkorn)?mehl/, "Dinkelmehl"],
  [/mehl$/, "Mehl"],
  [/backpulver/, "Backpulver"],
  [/hefe$/, "Hefe"],
  [/starke$/, "Speisestärke"],
  [/puderzucker/, "Puderzucker"],
  [/(rohr|vanille|kokosbluten|roh)zucker/, "Zucker"],
  [/schokolade|kuverture|schoko-(raspel|drops)/, "Schokolade"],
  [/kakao/, "Kakao"],
  [/mandel(n|kerne?|blattchen|stifte|splitter)$/, "Mandeln"],
  [/walnuss/, "Walnüsse"],
  [/haselnuss/, "Haselnüsse"],
  [/erdnuss/, "Erdnüsse"],
  [/(cashew|macadamia|pekan|para)|nusse$|pistazie|nuss(kern)?(e|mischung)$/,
    "Nüsse"],
  [/hafer(vollkorn)?flocken/, "Haferflocken"],
  [/spaghetti/, "Spaghetti"],
  [/penne$/, "Penne"],
  [/nudel(n)?$|pasta$|fusilli|tagliatelle|linguine/, "Nudeln"],
  [/basmati/, "Basmatireis"],
  [/reis$/, "Reis"],
  [/knackebrot/, "Knäckebrot"],
  [/baguette/, "Baguette"],
  [/brezel/, "Brezeln"],
  [/brotchen/, "Brötchen"],
  [/brote?(scheiben?)?$/, "Brot"],
  [/semmelbrosel/, "Semmelbrösel"],
  [/muslimischung/, "Müsli"],
  [/nelke/, "Nelken"],
  [/^anis/, "Anis"],
  [/^salbei/, "Salbei"],
  [/kastanie|marone/, "Marroni"],
  [/zwetschge(?!nkonf)/, "Pflaumen"],
  [/konfiture/, "Konfitüre"],
  [/^mango(?!ld)/, "Mango"],
  [/suppengemuse/, "Suppengrün"],
  [/gemusemischung/, "Gemüse gefroren"],
  [/espresso/, "Kaffee"],
  [/saft$/, "Saft"],
  [/mineralwasser/, "Mineralwasser"],
  [/weisswein$/, "Weisswein"],
  [/rotwein$/, "Rotwein"],
];

/**
 * Vergleichsform: klein, ohne Akzente und Umlautpunkte, ß als ss.
 * @param {string} text Beliebiger Name
 * @return {string} Vergleichsform
 */
function normalize(text: string): string {
  return text.toLowerCase().replace(/ß/g, "ss").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
}

/**
 * Entfernt einfache Mehrzahl-Endungen, damit "Kartoffel" "Kartoffeln" findet.
 * @param {string} text Name in Vergleichsform
 * @return {string} Name ohne Endung
 */
function stem(text: string): string {
  return text.replace(/(?<=.{3})(en|n|e|s)$/, "");
}

/**
 * Gleicher Schlüssel für Einzahl und Mehrzahl ("Knoblauchzehe(n)").
 * @param {string} name Bezeichnung einer Zutat
 * @return {string} Schlüssel zum Zusammenfassen
 */
export const mergeKey = (name: string): string => stem(normalize(name));

const byName = new Map<string, string>();
const byStem = new Map<string, string>();
for (const article of BRING_ARTICLES.keys()) {
  const name = normalize(article);
  byName.set(name, article);
  if (!byStem.has(stem(name))) byStem.set(stem(name), article);
}

/**
 * Im Katalog doppelt oder missverständlich: Möhren stehen sonst zweimal auf der
 * Liste, und Peperoni sind in der Schweiz Paprika.
 */
byName.set("karotten", "Möhren");
byStem.set(stem("karotten"), "Möhren");
byName.delete("peperoni");
byStem.delete(stem("peperoni"));

const find = (name: string): string | undefined =>
  byName.get(name) ?? byStem.get(stem(name)) ??
  byName.get(name.replace(/-/g, " "));

/**
 * Sucht einen Artikel: erst über den Namen, dann über die Regeln, zuletzt ohne
 * vorangestellte Wörter ("frischer Dill" -> "dill").
 * @param {string} name Vereinfachter Name in Vergleichsform
 * @return {string | undefined} Artikel, "" wenn es bewusst keinen gibt
 */
function lookUp(name: string): string | undefined {
  const exact = find(name) ?? RULES.find(([rule]) => rule.test(name))?.[1];
  if (exact !== undefined) return exact;
  const words = name.split(" ");
  for (let i = 1; i < words.length; i++) {
    const article = find(words.slice(i).join(" "));
    if (article) return article;
  }
  return undefined;
}

/**
 * Lässt weg, was für den Einkauf keine Rolle spielt: Gewichte je Stück,
 * Größen und Hinweise zur Verarbeitung. "(3,5 % Fett)" bleibt stehen.
 * @param {string} name Zutat aus dem Rezept
 * @return {string} Bezeichnung für den Einkauf
 */
function shoppingName(name: string): string {
  return name
    .replace(/\s*\(([^()]*|[^()]*\([^()]*\)[^()]*)\)/g, (part) =>
      /\d\s*(g|kg|ml|l|cm)\b|Kl\.|Größe|^\s*\((ca\.|à|zum |für|optional|weich|Zimmertemp|zimmerwarm|frisch gerieben|nach )/i // eslint-disable-line max-len
        .test(part) && !/%|Dose|Glas|TK/.test(part) ? "" : part)
    .replace(/,?\s+(plus|und|\+) (etwas|mehr|ein wenig)\b[^()]*$/i, "")
    .replace(/,?\s+(zum|nach|fürs?) [^()]*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Sucht den passenden Bring!-Artikel zu einer Zutat.
 * @param {string} name Zutat aus dem Rezept, z. B. "Eier (Kl. M)"
 * @return {BringMatch} Artikel; ohne Treffer die aufgeräumte Zutat selbst
 */
export function matchBringArticle(name: string): BringMatch {
  const shown = shoppingName(name) || name.trim();
  const full = normalize(shown);
  const base = full
    .replace(/\([^()]*(\([^()]*\))?[^()]*\)?/g, " ")
    .replace(/\S+-\s(oder|und|bzw\.)\s/g, "") // "Halbfett- oder Magerquark"
    .replace(/\b(tk|bio)-/g, "")
    .replace(/-?fruchtfleisch/g, "")
    .replace(/\s(mit|ohne|aus|vom|von|in|im|an|a|z\. ?b\.)\s.*$/, "")
    .replace(/\s+/g, " ").trim();
  // "Quark oder Sojaquark" -> "quark", sonst "gelbe und rote Tomaten"
  const first = base.replace(/,.*$|\s(oder|und)\s.*$/, "").trim();
  const last = base.replace(/^.*(,|\s(oder|und))\s/, "").trim();
  const article = find(full) ?? lookUp(first) ?? lookUp(last);

  if (!article) return {article: shown, itemId: shown, detail: ""};
  const plain = mergeKey(article) === stem(full) || full === "ei";
  return {
    article,
    itemId: BRING_ARTICLES.get(article) ?? article,
    detail: plain ? "" : shown,
  };
}
