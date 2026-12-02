import type { Handler, HandlerEvent } from "@netlify/functions";
import Busboy from "busboy";
import {
  createAuthRecord,
  parseAuthRecord,
  serializeAuthRecord,
  verifyAdminPassword,
} from "../../shared/auth.js";
import {
  AUTH_REPO_PATH,
  CONTENT_REPO_PATH,
  UPLOADS_REPO_DIR,
} from "../../shared/contentPath.js";
import { importReleaseFromLink } from "../../shared/releaseLink.js";
import { imageUploadFilename } from "../../shared/uploadFilename.js";
import {
  getRepoFileText,
  putRepoFileBinary,
  putRepoFileText,
} from "../lib/github.js";
import { readBundledAuth, readBundledContent } from "../lib/localContent.js";
import { isAuthenticated, sessionHeaders } from "../lib/session.js";

type SiteContent = {
  settings: unknown;
  siteImages: unknown;
  artists: unknown[];
  releases: unknown[];
  shows: unknown[];
  tickerItems: unknown[];
};

function jsonResponse(
  statusCode: number,
  body: unknown,
  headers?: Record<string, string>,
) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      ...(headers ?? {}),
    },
    body: JSON.stringify(body),
  };
}

function requestPath(event: HandlerEvent) {
  const fromRaw =
    event.rawPath ||
    (event.rawUrl ? new URL(event.rawUrl).pathname : undefined) ||
    event.path;
  const normalized = fromRaw.replace(/^\/\.netlify\/functions\/api/, "");
  if (normalized.startsWith("/api")) {
    return normalized;
  }
  return `/api${normalized === "/" ? "" : normalized}`;
}

function parseJsonBody(event: HandlerEvent) {
  if (!event.body) return null;
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, "base64").toString("utf8")
    : event.body;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function sortShowsByDate<T extends { date: string }>(shows: T[]) {
  return [...shows].sort((a, b) => a.date.localeCompare(b.date));
}

async function loadAuthRecord() {
  try {
    return parseAuthRecord(readBundledAuth());
  } catch {
    const remote = await getRepoFileText(AUTH_REPO_PATH);
    if (remote) {
      return parseAuthRecord(remote.content);
    }
    const bootstrap = process.env.ADMIN_PASSWORD;
    if (!bootstrap) {
      throw new Error(
        "Missing server/data/auth.json in git. Run npm run ensure:auth locally and push, or set ADMIN_PASSWORD on Netlify once.",
      );
    }
    requireGitHubEnv();
    const record = createAuthRecord(bootstrap);
    await putRepoFileText(
      AUTH_REPO_PATH,
      serializeAuthRecord(record),
      null,
      "chore(admin): bootstrap auth hash",
    );
    return record;
  }
}

function requireGitHubEnv() {
  if (!process.env.GITHUB_TOKEN || !process.env.GITHUB_OWNER || !process.env.GITHUB_REPO) {
    throw new Error("GitHub is not configured on this host");
  }
}

async function parseMultipartImage(event: HandlerEvent) {
  const contentType =
    event.headers["content-type"] ?? event.headers["Content-Type"];
  if (!contentType?.includes("multipart/form-data")) {
    throw new Error("Expected multipart upload");
  }

  const body = event.isBase64Encoded
    ? Buffer.from(event.body ?? "", "base64")
    : Buffer.from(event.body ?? "", "utf8");

  return new Promise<{ buffer: Buffer; filename: string; mime: string }>(
    (resolve, reject) => {
      const bb = Busboy({ headers: { "content-type": contentType } });
      let found = false;

      bb.on("file", (_name, file, info) => {
        const mime = info.mimeType;
        if (!mime.startsWith("image/")) {
          reject(new Error("Only image uploads are allowed"));
          return;
        }
        const chunks: Buffer[] = [];
        file.on("data", (chunk: Buffer) => chunks.push(chunk));
        file.on("end", () => {
          found = true;
          const buffer = Buffer.concat(chunks);
          resolve({
            buffer,
            filename: imageUploadFilename(info.filename || "image"),
            mime,
          });
        });
      });

      bb.on("error", reject);
      bb.on("finish", () => {
        if (!found) {
          reject(new Error("No file uploaded"));
        }
      });

      bb.end(body);
    },
  );
}

export const handler: Handler = async (event) => {
  const path = requestPath(event);
  const method = event.httpMethod.toUpperCase();
  const cookies = event.headers.cookie ?? event.headers.Cookie ?? null;

  try {
    if (path === "/api/health" && method === "GET") {
      return jsonResponse(200, { ok: true, backend: "netlify-github" });
    }

    if (path === "/api/content" && method === "GET") {
      const content = readBundledContent();
      return jsonResponse(200, JSON.parse(content));
    }

    if (path === "/api/admin/session" && method === "GET") {
      return jsonResponse(200, { authenticated: isAuthenticated(cookies) });
    }

    if (path === "/api/admin/login" && method === "POST") {
      const body = parseJsonBody(event) as { password?: string } | null;
      const password = typeof body?.password === "string" ? body.password : "";
      const record = await loadAuthRecord();
      if (!verifyAdminPassword(password, record)) {
        return jsonResponse(401, { error: "Invalid password" });
      }
      return jsonResponse(200, { ok: true }, sessionHeaders(true, cookies));
    }

    if (path === "/api/admin/logout" && method === "POST") {
      return jsonResponse(
        200,
        { ok: true },
        sessionHeaders(false, cookies),
      );
    }

    if (!isAuthenticated(cookies)) {
      return jsonResponse(401, { error: "Unauthorized" });
    }

    if (path === "/api/admin/password" && method === "POST") {
      requireGitHubEnv();
      const body = parseJsonBody(event) as {
        currentPassword?: string;
        newPassword?: string;
        confirmPassword?: string;
      } | null;
      const current =
        typeof body?.currentPassword === "string" ? body.currentPassword : "";
      const next =
        typeof body?.newPassword === "string" ? body.newPassword : "";
      const confirm =
        typeof body?.confirmPassword === "string" ? body.confirmPassword : "";

      if (!current || !next) {
        return jsonResponse(400, { error: "Enter current and new password" });
      }
      if (next !== confirm) {
        return jsonResponse(400, { error: "New passwords do not match" });
      }
      if (next.length < 10) {
        return jsonResponse(400, {
          error: "New password must be at least 10 characters",
        });
      }

      const record = await loadAuthRecord();
      if (!verifyAdminPassword(current, record)) {
        return jsonResponse(400, { error: "Current password is incorrect" });
      }

      const remote = await getRepoFileText(AUTH_REPO_PATH);
      const nextRecord = createAuthRecord(next);
      const text = serializeAuthRecord(nextRecord);
      await putRepoFileText(
        AUTH_REPO_PATH,
        text,
        remote?.sha ?? null,
        "chore(admin): update password hash",
      );
      return jsonResponse(200, { ok: true, rebuildQueued: true });
    }

    if (path === "/api/admin/content" && method === "PUT") {
      requireGitHubEnv();
      const body = parseJsonBody(event) as SiteContent | null;
      if (
        !body ||
        !Array.isArray(body.artists) ||
        !Array.isArray(body.releases) ||
        !Array.isArray(body.shows) ||
        !Array.isArray(body.tickerItems)
      ) {
        return jsonResponse(400, { error: "Invalid content payload" });
      }
      const toSave = {
        ...body,
        shows: sortShowsByDate(body.shows as { date: string }[]),
      };
      const text = `${JSON.stringify(toSave, null, 2)}\n`;
      const remote = await getRepoFileText(CONTENT_REPO_PATH);
      await putRepoFileText(
        CONTENT_REPO_PATH,
        text,
        remote?.sha ?? null,
        "chore(content): update site from admin",
      );
      return jsonResponse(200, { ok: true, rebuildQueued: true });
    }

    if (path === "/api/admin/import-link" && method === "POST") {
      const body = parseJsonBody(event) as { url?: string } | null;
      const url = typeof body?.url === "string" ? body.url.trim() : "";
      if (!url) {
        return jsonResponse(400, { error: "Paste a release link first." });
      }
      try {
        const result = await importReleaseFromLink(url);
        return jsonResponse(200, result);
      } catch (e) {
        const message = e instanceof Error ? e.message : "Import failed";
        const status = message.includes("SPOTIFY_CLIENT_ID") ? 503 : 400;
        return jsonResponse(status, { error: message });
      }
    }

    if (path === "/api/admin/upload" && method === "POST") {
      requireGitHubEnv();
      const file = await parseMultipartImage(event);
      if (file.buffer.length > 12 * 1024 * 1024) {
        return jsonResponse(400, { error: "File too large" });
      }
      const repoPath = `${UPLOADS_REPO_DIR}/${file.filename}`;
      const remote = await getRepoFileText(repoPath);
      await putRepoFileBinary(
        repoPath,
        file.buffer,
        remote?.sha ?? null,
        `chore(content): upload ${file.filename}`,
      );
      return jsonResponse(200, { url: `/uploads/${file.filename}` });
    }

    return jsonResponse(404, { error: "Not found" });
  } catch (e) {
    console.error(e);
    const message = e instanceof Error ? e.message : "Server error";
    return jsonResponse(500, { error: message });
  }
};