import {lookup, LookupAddress, LookupOptions} from "node:dns";
import {IncomingMessage} from "node:http";
import {request} from "node:https";
import {BlockList, isIP} from "node:net";
import {Readable} from "node:stream";
import {createBrotliDecompress, createGunzip, createInflate} from "node:zlib";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const PAGE_TIMEOUT_MS = 12000;
const IMAGE_TIMEOUT_MS = 8000;
const IMAGE_TYPE = /^image\/(jpeg|png|webp|avif|gif)\b/i;

/** Fehler, dessen Text direkt in der App angezeigt werden darf. */
export class ImportError extends Error {}

// Interne Adressen sind gesperrt, damit niemand über die Import-Funktion auf
// Dienste im Google-Netz zugreifen kann.
const blocked = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24],
  ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3],
] as [string, number][]) {
  blocked.addSubnet(net, prefix, "ipv4");
}
for (const [net, prefix] of [
  ["::", 96], ["64:ff9b::", 96], ["2002::", 16], ["fc00::", 7],
  ["fe80::", 10], ["ff00::", 8],
] as [string, number][]) {
  blocked.addSubnet(net, prefix, "ipv6");
}

/**
 * Prüft, ob eine IP-Adresse öffentlich erreichbar ist.
 * @param {string} address IPv4- oder IPv6-Adresse
 * @return {boolean} false bei internen Adressen
 */
export function isPublicAddress(address: string): boolean {
  return !blocked.check(address, isIP(address) === 6 ? "ipv6" : "ipv4");
}

type LookupCallback = (
  err: Error | null,
  address: string | LookupAddress[],
  family?: number
) => void;

/**
 * DNS-Auflösung, die interne Adressen ablehnt. Sie läuft beim
 * Verbindungsaufbau, also mit genau der Adresse, die danach benutzt wird.
 * @param {string} hostname Hostname der Seite
 * @param {LookupOptions} options Optionen von node:https
 * @param {LookupCallback} callback Ergebnis
 */
function publicLookup(
  hostname: string,
  options: LookupOptions,
  callback: LookupCallback
): void {
  lookup(hostname, {...options, all: true}, (err, addresses) => {
    if (err) return callback(err, []);
    if (!addresses.every(({address}) => isPublicAddress(address))) {
      return callback(new ImportError("Diese Adresse ist nicht erlaubt."), []);
    }
    if (options.all) return callback(null, addresses);
    return callback(null, addresses[0].address, addresses[0].family);
  });
}

/**
 * Prüft einen Link und stellt ihn auf https um.
 * @param {string} link Link zur Rezeptseite
 * @param {URL} base Vorherige Seite bei relativen Weiterleitungen
 * @return {URL} Geprüfte Adresse
 */
export function toPageUrl(link: string, base?: URL): URL {
  let url: URL;
  try {
    url = new URL(link, base);
  } catch {
    throw new ImportError("Das ist kein gültiger Link.");
  }
  if (url.protocol === "http:") url.protocol = "https:";
  const isAllowed = url.protocol === "https:" && !url.port &&
    !url.username && !url.password &&
    !url.hostname.startsWith("[") && !isIP(url.hostname);
  if (!isAllowed) throw new ImportError("Diese Adresse ist nicht erlaubt.");
  url.hash = "";
  return url;
}

/**
 * Ruft eine Adresse ab, ohne Weiterleitungen zu folgen.
 * @param {URL} url Geprüfte Adresse
 * @param {string} accept Gewünschte Inhaltstypen
 * @param {AbortSignal} signal Zeitlimit
 * @return {Promise<IncomingMessage>} Antwort der Seite
 */
function get(
  url: URL,
  accept: string,
  signal: AbortSignal
): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    request(url, {
      lookup: publicLookup,
      signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; Rezepte-App/1.0)",
        "Accept": accept,
        "Accept-Language": "de-DE,de;q=0.9,en;q=0.5",
        "Accept-Encoding": "gzip, deflate, br",
      },
    }, resolve).on("error", reject).end();
  });
}

/**
 * Liest den entpackten Inhalt einer Antwort bis zur Größengrenze.
 * @param {IncomingMessage} response Antwort der Seite
 * @return {Promise<Buffer>} Inhalt
 */
async function readBody(response: IncomingMessage): Promise<Buffer> {
  const decoders: Record<string, () => NodeJS.ReadWriteStream> = {
    gzip: createGunzip,
    deflate: createInflate,
    br: createBrotliDecompress,
  };
  const decoder = decoders[response.headers["content-encoding"] ?? ""]?.();
  let body: Readable = response;
  if (decoder) {
    response.on("error", (err) => decoder.emit("error", err));
    body = response.pipe(decoder) as unknown as Readable;
  }

  const chunks: Buffer[] = [];
  let size = 0;
  try {
    for await (const chunk of body) {
      size += chunk.length;
      if (size > MAX_BYTES) throw new ImportError("Der Inhalt ist zu groß.");
      chunks.push(chunk);
    }
  } finally {
    response.destroy();
  }
  return Buffer.concat(chunks);
}

/**
 * Lädt eine öffentliche Adresse und folgt Weiterleitungen.
 * @param {URL} start Geprüfte Adresse
 * @param {string} accept Gewünschte Inhaltstypen
 * @param {number} timeoutMs Zeitlimit für alle Abrufe zusammen
 * @return {Promise<object>} Inhalt, Inhaltstyp und endgültige Adresse
 */
async function download(
  start: URL,
  accept: string,
  timeoutMs: number
): Promise<{body: Buffer; type: string; url: string}> {
  let url = start;
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      const response = await get(url, accept, signal);
      const status = response.statusCode ?? 0;
      const location = response.headers.location;

      if (status >= 300 && status < 400 && location) {
        response.destroy();
        url = toPageUrl(location, url);
        continue;
      }
      if (status !== 200) {
        response.destroy();
        throw new ImportError(status === 404 || status === 410 ?
          "Unter diesem Link gibt es keine Seite." :
          `${url.hostname} hat den Abruf abgelehnt (HTTP ${status}).`);
      }
      const type = response.headers["content-type"] ?? "";
      return {body: await readBody(response), type, url: url.href};
    }
    throw new ImportError("Der Link leitet zu oft weiter.");
  } catch (error) {
    if (error instanceof ImportError) throw error;
    console.error(`Abruf von ${url.hostname} fehlgeschlagen:`, error);
    throw new ImportError(signal.aborted ?
      `${url.hostname} antwortet nicht.` :
      `${url.hostname} ist nicht erreichbar.`);
  }
}

/**
 * Lädt eine öffentliche Webseite.
 * @param {string} link Link zur Rezeptseite
 * @return {Promise<object>} HTML und Adresse nach allen Weiterleitungen
 */
export async function fetchPage(
  link: string
): Promise<{html: string; url: string}> {
  const {body, type, url} = await download(
    toPageUrl(link), "text/html,application/xhtml+xml", PAGE_TIMEOUT_MS
  );
  const charset = /charset="?([\w-]+)/i.exec(type)?.[1] ?? "utf-8";
  try {
    return {html: new TextDecoder(charset).decode(body), url};
  } catch {
    return {html: body.toString("utf8"), url};
  }
}

/**
 * Lädt ein Foto. Die App verkleinert es vor dem Speichern.
 * @param {string} link Link aus den Rezeptdaten, auch relativ
 * @param {string} pageUrl Adresse der Rezeptseite
 * @return {Promise<object>} Inhaltstyp und Bilddaten in Base64
 */
export async function fetchImage(
  link: string,
  pageUrl: string
): Promise<{type: string; data: string}> {
  const {body, type} = await download(
    toPageUrl(link, new URL(pageUrl)),
    "image/jpeg,image/png,image/webp",
    IMAGE_TIMEOUT_MS
  );
  const imageType = IMAGE_TYPE.exec(type)?.[0];
  if (!imageType) throw new ImportError("Das ist kein unterstütztes Bild.");
  return {type: imageType.toLowerCase(), data: body.toString("base64")};
}
