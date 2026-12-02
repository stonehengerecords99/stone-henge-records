import crypto from "node:crypto";
import * as cookie from "cookie";

const COOKIE_NAME = "shr_admin";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value) {
    throw new Error("Missing SESSION_SECRET");
  }
  return value;
}

function sign(payload: string) {
  return crypto.createHmac("sha256", secret()).update(payload).digest("hex");
}

function isProduction() {
  return (
    process.env.CONTEXT === "production" ||
    process.env.NODE_ENV === "production"
  );
}

export function sessionHeaders(
  authenticated: boolean,
  incomingCookieHeader?: string | null,
): Record<string, string> {
  if (!authenticated) {
    const parsed = cookie.parse(incomingCookieHeader ?? "");
    if (!parsed[COOKIE_NAME]) {
      return {};
    }
    return {
      "Set-Cookie": cookie.serialize(COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: isProduction(),
        path: "/",
        maxAge: 0,
      }),
    };
  }

  const exp = Date.now() + MAX_AGE_MS;
  const body = `auth:${exp}`;
  const token = `${body}.${sign(body)}`;
  return {
    "Set-Cookie": cookie.serialize(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction(),
      path: "/",
      maxAge: MAX_AGE_MS / 1000,
    }),
  };
}

export function isAuthenticated(cookieHeader?: string | null) {
  const parsed = cookie.parse(cookieHeader ?? "");
  const raw = parsed[COOKIE_NAME];
  if (!raw) return false;
  const [body, sig] = raw.split(".");
  if (!body || !sig || sign(body) !== sig) return false;
  const [kind, expStr] = body.split(":");
  if (kind !== "auth") return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  return true;
}