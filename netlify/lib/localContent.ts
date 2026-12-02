import { readFileSync } from "node:fs";
import path from "node:path";
import { AUTH_REPO_PATH, CONTENT_REPO_PATH } from "../../shared/contentPath.js";

const root = path.join(process.cwd());

export function readBundledText(repoPath: string) {
  const filePath = path.join(root, repoPath);
  return readFileSync(filePath, "utf8");
}

export function readBundledContent() {
  return readBundledText(CONTENT_REPO_PATH);
}

export function readBundledAuth() {
  return readBundledText(AUTH_REPO_PATH);
}