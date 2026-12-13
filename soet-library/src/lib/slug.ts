export function buildBookSlug(title?: string | null, author?: string | null, publisher?: string | null) {
  const parts = [title, author, publisher].filter((value): value is string => Boolean(value && value.trim()));
  const raw = parts.join("-");
  return raw
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .trim();
}

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
