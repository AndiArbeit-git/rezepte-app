import Bring from "bring-shopping";

const BRING_URL = "https://api.getbring.com/rest/v2/";
const REQUEST_TIMEOUT_MS = 10000;

export interface Ingredient {
  name: string;
  amount: number;
  unit: string;
}

export interface BringItem {
  name: string;
  specification: string;
}

/**
 * Fasst Zutaten zu Bring!-Artikeln zusammen: Der Name ist der Artikel, die
 * Menge der Zusatz. Bring! führt jeden Artikel nur einmal pro Liste, deshalb
 * landen verschiedene Einheiten derselben Zutat gemeinsam im Zusatz.
 * @param {Ingredient[]} ingredients Zutaten aus der Einkaufsliste
 * @return {BringItem[]} Artikel mit eindeutigem Namen
 */
export function toBringItems(ingredients: Ingredient[]): BringItem[] {
  const items = new Map<string, {name: string; amounts: string[]}>();

  for (const ing of ingredients) {
    const name = String(ing?.name ?? "").trim();
    if (!name) continue;

    const key = name.toLowerCase();
    const item = items.get(key) ?? {name, amounts: []};
    items.set(key, item);

    const amount = Number(ing.amount);
    if (amount > 0) {
      const unit = String(ing.unit ?? "").trim();
      item.amounts.push(`${Number(amount.toFixed(1))} ${unit}`.trim());
    }
  }

  return [...items.values()].map(({name, amounts}) => ({
    name,
    specification: amounts.join(" + "),
  }));
}

/**
 * Speichert einen Artikel. Ersetzt saveItem() aus bring-shopping, weil die
 * Bibliothek weder den HTTP-Status prüft noch Sonderzeichen kodiert.
 * @param {Bring} bring Angemeldeter Bring!-Client
 * @param {string} listId UUID der Einkaufsliste
 * @param {BringItem} item Artikel mit Zusatz
 */
export async function saveBringItem(
  bring: Bring,
  listId: string,
  item: BringItem
): Promise<void> {
  const url = `${BRING_URL}bringlists/${encodeURIComponent(listId)}`;
  const response = await fetch(url, {
    method: "PUT",
    headers: bring["putHeaders"] as Record<string, string>,
    body: new URLSearchParams({
      purchase: item.name,
      recently: "",
      specification: item.specification,
      remove: "",
      sender: "null",
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Bring! antwortet mit HTTP ${response.status}`);
  }
}
