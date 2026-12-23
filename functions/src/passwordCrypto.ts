import {
  createCipheriv, createDecipheriv, createHash, randomBytes,
} from "crypto";

const ALGORITHM = "aes-256-gcm";

/**
 * Schlüssel aus dem GitHub-Secret BRING_ENCRYPTION_KEY (siehe deploy.yml).
 * @return {Buffer} 32 Byte für AES-256
 */
function encryptionKey(): Buffer {
  const secret = process.env.BRING_ENCRYPTION_KEY ?? "";
  if (secret.length < 32) throw new Error("BRING_ENCRYPTION_KEY fehlt.");
  return createHash("sha256").update(secret).digest();
}

/**
 * Verschlüsselt ein Passwort. Es lässt sich nur für denselben Nutzer wieder
 * entschlüsseln, ein kopierter Eintrag ist also wertlos.
 * @param {string} password Passwort im Klartext
 * @param {string} uid Firebase-ID des Nutzers
 * @return {string} Zufallswert, Prüfsumme und Inhalt, je in Base64
 */
export function encryptPassword(password: string, uid: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, encryptionKey(), iv);
  cipher.setAAD(Buffer.from(uid));
  const data = Buffer.concat([cipher.update(password, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data]
    .map((part) => part.toString("base64")).join(".");
}

/**
 * Gegenstück zu encryptPassword().
 * @param {string} encrypted Gespeicherter Wert
 * @param {string} uid Firebase-ID des Nutzers
 * @return {string} Passwort im Klartext
 */
export function decryptPassword(encrypted: string, uid: string): string {
  const [iv, tag, data] = encrypted.split(".")
    .map((part) => Buffer.from(part, "base64"));
  const decipher = createDecipheriv(
    ALGORITHM, encryptionKey(), iv, {authTagLength: 16}
  );
  decipher.setAAD(Buffer.from(uid));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()])
    .toString("utf8");
}
