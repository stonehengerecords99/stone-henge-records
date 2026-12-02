import "dotenv/config";
import express from "express";
import cookieSession from "cookie-session";
import multer from "multer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, mkdirSync } from "node:fs";
import {
  authRecordExists,
  changeAdminPassword,
  initAuthFromPassword,
  verifyAdminPassword,
} from "./authStore.js";
import { importReleaseFromLink } from "../shared/releaseLink.js";
import { imageUploadFilename } from "../shared/uploadFilename.js";
import { loadContent, saveContent } from "./contentStore.js";
import type { Artist, Release, Show, SiteContent } from "./types.js";

function sortShowsByDate(shows: Show[]) {
  return [...shows].sort((a, b) => a.date.localeCompare(b.date));
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, "..");
const uploadsDir = path.join(__dirname, "uploads");
const port = Number(process.env.PORT ?? 3001);

const sessionSecret = process.env.SESSION_SECRET;
const bootstrapPassword = process.env.ADMIN_PASSWORD;

if (!sessionSecret) {
  console.error("Set SESSION_SECRET in a .env file (see .env.example).");
  process.exit(1);
}

if (!authRecordExists()) {
  if (!bootstrapPassword) {
    console.error(
      "No admin password on file yet. Set ADMIN_PASSWORD in .env once to create it.",
    );
    process.exit(1);
  }
  initAuthFromPassword(bootstrapPassword);
  console.log("Created server/data/auth.json (hashed password).");
}

mkdirSync(uploadsDir, { recursive: true });

const app = express();
app.set("trust proxy", 1);

app.use(
  cookieSession({
    name: "shr_admin",
    keys: [sessionSecret],
    maxAge: 7 * 24 * 60 * 60 * 1000,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  }),
);

app.use(express.json({ limit: "2mb" }));

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
) {
  if (req.session?.authenticated) {
    next();
    return;
  }
  res.status(401).json({ error: "Unauthorized" });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    cb(null, imageUploadFilename(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Only image uploads are allowed"));
      return;
    }
    cb(null, true);
  },
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/content", (_req, res) => {
  res.json(loadContent());
});

app.get("/api/admin/session", (req, res) => {
  res.json({ authenticated: Boolean(req.session?.authenticated) });
});

app.post("/api/admin/login", (req, res) => {
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!verifyAdminPassword(password)) {
    res.status(401).json({ error: "Invalid password" });
    return;
  }
  if (req.session) {
    req.session.authenticated = true;
  }
  res.json({ ok: true });
});

app.post("/api/admin/password", requireAdmin, (req, res) => {
  const current =
    typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
  const next = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
  const confirm =
    typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "";

  if (!current || !next) {
    res.status(400).json({ error: "Enter current and new password" });
    return;
  }
  if (next !== confirm) {
    res.status(400).json({ error: "New passwords do not match" });
    return;
  }

  const result = changeAdminPassword(current, next);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ ok: true });
});

app.post("/api/admin/logout", (req, res) => {
  if (req.session) {
    req.session = null;
  }
  res.json({ ok: true });
});

app.put("/api/admin/content", requireAdmin, (req, res) => {
  const body = req.body as SiteContent;
  if (
    !body ||
    !Array.isArray(body.artists) ||
    !Array.isArray(body.releases) ||
    !Array.isArray(body.shows) ||
    !Array.isArray(body.tickerItems)
  ) {
    res.status(400).json({ error: "Invalid content payload" });
    return;
  }
  const toSave: SiteContent = {
    ...body,
    shows: sortShowsByDate(body.shows),
  };
  saveContent(toSave);
  res.json({ ok: true });
});

app.post("/api/admin/import-link", requireAdmin, async (req, res) => {
  const url = typeof req.body?.url === "string" ? req.body.url.trim() : "";
  if (!url) {
    res.status(400).json({ error: "Paste a release link first." });
    return;
  }
  try {
    const result = await importReleaseFromLink(url);
    res.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Import failed";
    const status = message.includes("SPOTIFY_CLIENT_ID") ? 503 : 400;
    res.status(status).json({ error: message });
  }
});

app.post("/api/admin/upload", requireAdmin, (req, res, next) => {
  upload.single("image")(req, res, (err) => {
    if (err) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }
    res.json({ url: `/uploads/${req.file.filename}` });
  });
});

app.use("/uploads", express.static(uploadsDir));
app.use("/images", express.static(path.join(rootDir, "public", "images")));

const distDir = path.join(rootDir, "dist");
if (existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      next();
      return;
    }
    res.sendFile(path.join(distDir, "index.html"));
  });
}

app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  },
);

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});

export type { Artist, Release, Show, SiteContent };