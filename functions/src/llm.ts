/**
 * Zugang zum KI-Anbieter. Jeder Dienst mit OpenAI-kompatibler Schnittstelle
 * und "json_schema"-Antworten passt: Zum Wechseln genügen diese Werte und
 * ein neuer Schlüssel im GitHub-Secret ASSISTANT_API_KEY.
 */
const API_URL = "https://api.groq.com/openai/v1/chat/completions";
// Groq zählt das Tageslimit pro Modell. Mit einem kleinen Modell für die
// Suchwörter bleibt das große ganz für die Beratung.
export const SEARCH_MODEL = "openai/gpt-oss-20b";
export const ADVICE_MODEL = "openai/gpt-oss-120b";
const EXTRA_OPTIONS = {reasoning_effort: "low", include_reasoning: false};

const REQUEST_TIMEOUT_MS = 12000;

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface JsonSchema {
  name: string;
  schema: Record<string, unknown>;
}

/** Der Anbieter lehnt ab, weil sein Minuten- oder Tageslimit erreicht ist. */
export class RateLimitError extends Error {}

/**
 * Kurzform eines Fehlers ohne Inhalte, zum Eingrenzen von Störungen.
 * @param {unknown} error Fehler aus askModels()
 * @return {string} HTTP-Status und Fehlercode oder Art des Fehlers
 */
export function errorCode(error: unknown): string {
  const text = String(error);
  const status = text.match(/HTTP \d+/)?.[0];
  const code = text.match(/"code":\s*"(\w+)"/)?.[1] ?? "";
  return status ? `${status} ${code}`.trim() : (error as Error)?.name;
}

export const hasApiKey = () => Boolean(process.env.ASSISTANT_API_KEY);

/**
 * Fragt die Modelle der Reihe nach, bis eines brauchbar antwortet. Groq
 * bricht strukturierte Antworten gelegentlich mit "json_validate_failed" ab,
 * deshalb nutzt der zweite Versuch den nicht strikten Modus. Außerdem hat
 * jedes Modell sein eigenes Kontingent.
 * @param {string[]} models Bevorzugtes Modell zuerst
 * @param {ChatMessage[]} messages Anweisung und Gesprächsverlauf
 * @param {JsonSchema} format Aufbau der Antwort
 * @param {number} maxTokens Obergrenze für die Antwort
 * @return {Promise} Antwort nach dem verlangten Aufbau
 */
export async function askModels<T>(
  models: string[],
  messages: ChatMessage[],
  format: JsonSchema,
  maxTokens: number
): Promise<T> {
  let lastError: unknown;
  for (const [attempt, model] of models.entries()) {
    try {
      return await askModel<T>(
        model, messages, {...format, strict: attempt === 0}, maxTokens
      );
    } catch (error) {
      console.warn(`${format.name} mit ${model} fehlgeschlagen:`, error);
      lastError = error;
    }
  }
  throw lastError;
}

/**
 * Stellt dem Modell eine Frage und liefert die Antwort als Objekt.
 * @param {string} model Name des Modells beim Anbieter
 * @param {ChatMessage[]} messages Anweisung und Gesprächsverlauf
 * @param {object} format Aufbau der Antwort und ob er erzwungen wird
 * @param {number} maxTokens Obergrenze für die Antwort
 * @return {Promise} Antwort nach dem verlangten Aufbau
 */
async function askModel<T>(
  model: string,
  messages: ChatMessage[],
  format: JsonSchema & {strict: boolean},
  maxTokens: number
): Promise<T> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.ASSISTANT_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages,
      max_completion_tokens: maxTokens,
      response_format: {
        type: "json_schema",
        json_schema: format,
      },
      ...EXTRA_OPTIONS,
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    const details = (await response.text()).slice(0, 500);
    const message = `KI-Anbieter: HTTP ${response.status} ${details}`;
    if (response.status === 429) throw new RateLimitError(message);
    throw new Error(message);
  }
  const data = await response.json() as {
    choices?: {message?: {content?: string}}[];
  };
  return JSON.parse(data.choices?.[0]?.message?.content ?? "") as T;
}
