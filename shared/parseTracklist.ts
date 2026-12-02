export type ParsedTrack = { title: string; duration: number };

function durationFromClock(value: string) {
  const parts = value.split(":").map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n))) return 180;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return 180;
}

/** One track per line. Optional duration at end: (3:45) or [3:45]. Leading 01. / 1) stripped. */
export function parsePastedTracklist(raw: string): ParsedTrack[] {
  const lines = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const tracks: ParsedTrack[] = [];

  for (const line of lines) {
    let rest = line.replace(/^\d+[\s.)-]+/, "").trim();
    const durMatch = rest.match(/\s*[(\[](\d{1,2}:\d{2}(?::\d{2})?)[)\]]\s*$/);
    let duration = 180;
    if (durMatch) {
      duration = Math.max(1, durationFromClock(durMatch[1]));
      rest = rest.slice(0, rest.length - durMatch[0].length).trim();
    }
    if (rest) {
      tracks.push({ title: rest, duration });
    }
  }

  return tracks;
}