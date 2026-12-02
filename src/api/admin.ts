import type { SiteContent } from "../data";

const json = async <T>(res: Response): Promise<T> => {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof (body as { error?: string }).error === "string"
        ? (body as { error: string }).error
        : "Request failed";
    throw new Error(message);
  }
  return body as T;
};

export async function fetchSession() {
  return json<{ authenticated: boolean }>(
    await fetch("/api/admin/session", { credentials: "include" }),
  );
}

export async function login(password: string) {
  return json<{ ok: boolean }>(
    await fetch("/api/admin/login", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    }),
  );
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
) {
  return json<{ ok: boolean }>(
    await fetch("/api/admin/password", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
    }),
  );
}

export async function logout() {
  return json<{ ok: boolean }>(
    await fetch("/api/admin/logout", {
      method: "POST",
      credentials: "include",
    }),
  );
}

export async function saveContent(content: SiteContent) {
  return json<{ ok: boolean; rebuildQueued?: boolean }>(
    await fetch("/api/admin/content", {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(content),
    }),
  );
}

export async function uploadImage(file: File) {
  const form = new FormData();
  form.append("image", file);
  return json<{ url: string }>(
    await fetch("/api/admin/upload", {
      method: "POST",
      credentials: "include",
      body: form,
    }),
  );
}

export async function importReleaseFromLink(url: string) {
  return json<{
    title: string;
    date: string;
    format: "album" | "ep" | "single";
    tracks: { title: string; duration: number }[];
    cover: string;
    sourceName?: string;
  }>(
    await fetch("/api/admin/import-link", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    }),
  );
}