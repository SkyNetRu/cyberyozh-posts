/**
 * Builds a short plain-text preview: whitespace collapsed, cut on a word
 * boundary and terminated with an ellipsis only when something was cut.
 */
export function toSnippet(text: string, maxLength = 110): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= maxLength) return flat;

  const cut = flat.slice(0, maxLength + 1);
  const lastSpace = cut.lastIndexOf(" ");
  const base = lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : flat.slice(0, maxLength);
  return `${base.replace(/[\s.,;:!?-]+$/, "")}…`;
}

/** JSONPlaceholder text is lowercase lorem ipsum; make titles read like titles. */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Paragraphs separated by single newlines in the source data. */
export function toParagraphs(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) => capitalize(line.trim()))
    .filter(Boolean);
}

export function readingTimeMinutes(text: string, wordsPerMinute = 200): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / wordsPerMinute));
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

/** Parses the `?page=` search param, clamped to `[1, max]`. */
export function parsePage(raw: string | string[] | undefined, max: number): number {
  const value = Number(Array.isArray(raw) ? raw[0] : raw);
  if (!Number.isInteger(value) || value < 1) return 1;
  return Math.min(value, max);
}
