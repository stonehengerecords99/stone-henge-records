/** Safe stored name: one extension only (avoids `file.png` → `.png.png`). */
export function imageUploadFilename(originalName: string) {
  const fallbackExt = ".jpg";
  const trimmed = (originalName || "image").trim();
  const dot = trimmed.lastIndexOf(".");
  const ext =
    dot > 0 && dot < trimmed.length - 1
      ? trimmed.slice(dot).toLowerCase()
      : fallbackExt;
  const stem = (dot > 0 ? trimmed.slice(0, dot) : trimmed)
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${Date.now()}-${stem || "image"}${ext}`;
}