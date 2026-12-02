import "dotenv/config";
import { writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const authPath = path.join(root, "server", "data", "auth.json");

const password = process.env.ADMIN_PASSWORD;
if (!password) {
  console.error("Set ADMIN_PASSWORD in .env first.");
  process.exit(1);
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function createAuthRecord(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = hashPassword(password, salt);
  return { salt, hash };
}

mkdirSync(path.dirname(authPath), { recursive: true });
if (existsSync(authPath)) {
  console.log("server/data/auth.json already exists — not overwriting.");
  process.exit(0);
}

writeFileSync(
  authPath,
  `${JSON.stringify(createAuthRecord(password), null, 2)}\n`,
  "utf8",
);
console.log("Created server/data/auth.json (hash only). Commit this file for Netlify admin login.");