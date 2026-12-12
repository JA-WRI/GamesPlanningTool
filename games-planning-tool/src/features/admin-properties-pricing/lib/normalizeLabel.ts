export function normalizeLabel(input: unknown): string {
  const raw = String(input ?? '')
    .trim()
    .replace(/\s+/g, ' ');
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}
