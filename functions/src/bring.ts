import Bring from "bring-shopping";

import {matchBringArticle, mergeKey} from "./bringMatch";

const BRING_URL = "https://api.getbring.com/rest/v2/";
const REQUEST_TIMEOUT_MS = 10000;

export interface Ingredient {
  name: string;
  amount: number;
  unit: string;
}

export interface BringItem {
  /** Name für Meldungen an den Nutzer */
  name: string;
  /** Name, unter dem Bring! den Artikel führt */
  itemId: string;
  specification: string;
}

/**
 * Fasst Zutaten zu Bring!-Artikeln zusammen. Symbol und Kategorie gibt es nur
 * für Artikel aus dem Bring!-Katalog, deshalb wird aus "3 EL Rapsöl" der
 * Artikel "Öl" mit dem Zusatz "3 EL Rapsöl". Bring! führt jeden Artikel nur
 * einmal pro Liste, deshalb landen alle Mengen gemeinsam im Zusatz.
 * @param {Ingredient[]} ingredients Zutaten aus der Einkaufsliste
 * @return {BringItem[]} Artikel mit eindeutigem Namen
 */
export function toBringItems(ingredients: Ingredient[]): BringItem[] {
  interface Part {amount: number; unit: string; detail: string}
  const items = new Map<string, {
    name: string; itemId: string; parts: Map<string, Part>;
  }>();

  const add = (name: string, amount: number, unit: string) => {
    const {article, itemId, detail} = matchBringArticle(name);
    const key = itemId.toLowerCase();
    const item = items.get(key) ?? {name: article, itemId, parts: new Map()};
    items.set(key, item);

    if (amount <= 0 && !detail) return;
    const partUnit = amount > 0 ? unit : "";
    const partKey = `${partUnit.toLowerCase()}|${mergeKey(detail)}`;
    const part = item.parts.get(partKey) ??
      {amount: 0, unit: partUnit, detail};
    part.amount += Math.max(amount, 0);
    // Zusammen sind es mehrere, also gilt die Mehrzahl
    if (detail.length > part.detail.length) part.detail = detail;
    item.parts.set(partKey, part);
  };

  for (const ing of ingredients) {
    const name = String(ing?.name ?? "").trim();
    if (!name) continue;
    const amount = Number(ing.amount) || 0;
    const unit = String(ing.unit ?? "").trim();

    const pair = /^salz\s*(?:und|&|,|\+)\s*(.*pfeffer)$/i.exec(name);
    if (pair) {
      add("Salz", amount, unit);
      add(pair[1], amount, unit);
    } else {
      add(name, amount, unit);
    }
  }

  return [...items.values()].map(({name, itemId, parts}) => ({
    name,
    itemId,
    specification: [...parts.values()]
      .map(({amount, unit, detail}) => [
        amount > 0 ? String(Number(amount.toFixed(1))) : "", unit, detail,
      ].filter(Boolean).join(" "))
      .join(" + "),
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
      purchase: item.itemId,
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
