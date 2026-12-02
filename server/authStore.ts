import crypto from "node:crypto";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "data");
const authPath = path.join(dataDir, "auth.json");

type AuthRecord = {
  salt: string;
  hash: string;
};

function ensureDataDir() {
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true });
  }
}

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

export function loadAuthRecord(): AuthRecord {
  ensureDataDir();
  if (!existsSync(authPath)) {
    throw new Error("Missing auth record");
  }
  return JSON.parse(readFileSync(authPath, "utf8")) as AuthRecord;
}

export function saveAuthRecord(record: AuthRecord) {
  ensureDataDir();
  writeFileSync(authPath, `${JSON.stringify(record, null, 2)}\n`, "utf8");
}

export function authRecordExists() {
  return existsSync(authPath);
}

export function initAuthFromPassword(password: string) {
  saveAuthRecord(createAuthRecord(password));
}

export function verifyAdminPassword(password: string) {
  const record = loadAuthRecord();
  const hash = hashPassword(password, record.salt);
  return timingSafeEqual(hash, record.hash);
}

export function changeAdminPassword(current: string, next: string) {
  if (!verifyAdminPassword(current)) {
    return { ok: false as const, error: "Current password is incorrect" };
  }
  if (next.length < 10) {
    return { ok: false as const, error: "New password must be at least 10 characters" };
  }
  saveAuthRecord(createAuthRecord(next));
  return { ok: true as const };
}