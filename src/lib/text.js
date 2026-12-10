// Utilidades de texto compartidas por todas las fuentes.

export function stripHtml(html) {
  return String(html || "")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li|h\d)>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
}

export function shorten(text, max = 280) {
  const clean = stripHtml(text);
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut) + "…";
}

// Minúsculas y sin acentos, para comparar textos.
export function fold(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function tokens(text) {
  return fold(text)
    .split(/[^a-z0-9+#]+/)
    .filter(t => t.length > 1 && !STOPWORDS.has(t));
}

const STOPWORDS = new Set([
  "de", "del", "la", "el", "los", "las", "en", "y", "o", "para", "con", "por", "un", "una",
  "the", "and", "or", "of", "for", "in", "to", "a", "an"
]);

// ¿El texto contiene todas las palabras de alguna de las variantes de búsqueda?
export function matchesQuery(haystack, queryVariants) {
  const text = " " + fold(haystack).replace(/[^a-z0-9+#]+/g, " ") + " ";
  return queryVariants.some(variant => {
    const words = tokens(variant);
    if (words.length === 0) return true;
    return words.every(w => text.includes(" " + w) || text.includes(w + " "));
  });
}

export function toIsoDate(value) {
  if (value == null || value === "") return null;
  let ms;
  if (typeof value === "number" || /^\d+$/.test(String(value))) {
    const n = Number(value);
    ms = n > 1e12 ? n : n * 1000;
  } else {
    ms = Date.parse(value);
  }
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}
