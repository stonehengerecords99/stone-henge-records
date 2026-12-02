import crypto from "node:crypto";

export type AuthRecord = {
  salt: string;
  hash: string;
};

function hashPassword(password: string, salt: string) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function timingSafeEqual(a: string, b: string) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createAuthRecord(password: string): AuthRecord {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = hashPassword(password, salt);
  return { salt, hash };
}

export function verifyAdminPassword(password: string, record: AuthRecord) {
  const hash = hashPassword(password, record.salt);
  return timingSafeEqual(hash, record.hash);
}

export function parseAuthRecord(raw: string): AuthRecord {
  return JSON.parse(raw) as AuthRecord;
}

export function serializeAuthRecord(record: AuthRecord) {
  return `${JSON.stringify(record, null, 2)}\n`;
}