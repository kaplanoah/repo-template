import {
  constants,
  createCipheriv,
  createDecipheriv,
  createPublicKey,
  privateDecrypt,
  publicEncrypt,
  randomBytes,
} from "node:crypto";

const CIPHER = "aes-256-gcm";
const PADDING = { padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256" };

/** @param {Buffer} bytes */
const encode = (bytes) => bytes.toString("base64url");
/** @param {string} text */
const decode = (text) => Buffer.from(text, "base64url");

/** @param {import("node:crypto").KeyObject} publicKey */
export const writePublicKey = (publicKey) =>
  encode(publicKey.export({ type: "spki", format: "der" }));

/**
 * Encrypts text so that only the holder of the private key can read it, wherever it is shown.
 * @param {string} text
 * @param {string} publicKey From `writePublicKey`.
 */
export function sealText(text, publicKey) {
  const reader = createPublicKey({ key: decode(publicKey), type: "spki", format: "der" });
  const key = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv(CIPHER, key, iv);
  const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const wrappedKey = publicEncrypt({ key: reader, ...PADDING }, key);
  const parts = [wrappedKey, iv, cipher.getAuthTag(), encrypted];
  return `sealed:${parts.map(encode).join(".")}`;
}

/**
 * Finds sealed text in a log and opens it, or gives null when none there was sealed for this key.
 * @param {string} log
 * @param {import("node:crypto").KeyObject} privateKey
 */
export function findSealedText(log, privateKey) {
  const sealed = /sealed:([\w-]+)\.([\w-]+)\.([\w-]+)\.([\w-]+)/.exec(log);
  if (sealed === null) return null;
  const [wrappedKey, iv, tag, encrypted] = sealed.slice(1).map(decode);
  try {
    const key = privateDecrypt({ key: privateKey, ...PADDING }, wrappedKey);
    const decipher = createDecipheriv(CIPHER, key, iv, { authTagLength: 16 }).setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
