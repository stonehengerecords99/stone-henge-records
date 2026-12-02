import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { SiteContent } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "data");
const contentPath = path.join(dataDir, "content.json");

function ensureDataDir() {
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true });
  }
}

export function loadContent(): SiteContent {
  ensureDataDir();
  if (!existsSync(contentPath)) {
    throw new Error(`Missing ${contentPath}. Run npm run seed:content first.`);
  }
  const raw = readFileSync(contentPath, "utf8");
  return JSON.parse(raw) as SiteContent;
}

export function saveContent(content: SiteContent) {
  ensureDataDir();
  writeFileSync(contentPath, `${JSON.stringify(content, null, 2)}\n`, "utf8");
}