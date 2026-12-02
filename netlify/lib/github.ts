const owner = () => requiredEnv("GITHUB_OWNER");
const repo = () => requiredEnv("GITHUB_REPO");
const branch = () => process.env.GITHUB_BRANCH ?? "main";
const token = () => requiredEnv("GITHUB_TOKEN");

function requiredEnv(key: string) {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing ${key}`);
  }
  return value;
}

function apiUrl(path: string) {
  return `https://api.github.com/repos/${owner()}/${repo()}/contents/${path}`;
}

async function githubRequest(path: string, init: RequestInit) {
  const res = await fetch(apiUrl(path), {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    const err = new Error(text || `GitHub API ${res.status}`) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  return res.json() as Promise<{
    content?: string;
    encoding?: string;
    sha: string;
  }>;
}

export async function getRepoFileText(path: string) {
  try {
    const data = await githubRequest(path, { method: "GET" });
    if (!data.content) {
      throw new Error("Empty file");
    }
    const content = Buffer.from(
      data.content,
      (data.encoding as BufferEncoding) || "base64",
    ).toString("utf8");
    return { content, sha: data.sha };
  } catch (e) {
    const status =
      e && typeof e === "object" && "status" in e
        ? (e as { status?: number }).status
        : undefined;
    if (status === 404) {
      return null;
    }
    throw e;
  }
}

export async function putRepoFileText(
  path: string,
  text: string,
  sha: string | null,
  message: string,
) {
  await githubRequest(path, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      branch: branch(),
      content: Buffer.from(text, "utf8").toString("base64"),
      ...(sha ? { sha } : {}),
    }),
  });
}

export async function putRepoFileBinary(
  path: string,
  bytes: Buffer,
  sha: string | null,
  message: string,
) {
  await githubRequest(path, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      branch: branch(),
      content: bytes.toString("base64"),
      ...(sha ? { sha } : {}),
    }),
  });
}