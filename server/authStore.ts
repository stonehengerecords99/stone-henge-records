import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createAuthRecord,
  type AuthRecord,
  verifyAdminPassword as verify,
} from "../shared/auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "data");
const authPath = path.join(dataDir, "auth.json");

function ensureDataDir() {
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true });
  }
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
  return verify(password, loadAuthRecord());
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

export { createAuthRecord };