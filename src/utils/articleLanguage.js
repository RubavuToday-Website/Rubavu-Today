export const ARTICLE_LANGUAGES = Object.freeze(["rw", "en"]);
export const DEFAULT_ARTICLE_LANGUAGE = "rw";
export const ARTICLE_LANGUAGE_STORAGE_KEY = "rubavu_article_language";

export function normalizeArticleLanguage(value, fallback = null) {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "rw" || normalized === "en") return normalized;
  return fallback;
}

export function canChangeArticleLanguage(_role, _currentLanguage, requestedLanguage) {
  return Boolean(normalizeArticleLanguage(requestedLanguage, null));
}

export function getArticleLanguageFromSearch(search) {
  const params = new URLSearchParams(String(search || ""));
  return normalizeArticleLanguage(params.get("lang"), null);
}

export function withArticleLanguageParam(url, language, fallback = DEFAULT_ARTICLE_LANGUAGE) {
  const normalized = normalizeArticleLanguage(language, fallback);
  const raw = String(url || "");

  if (!raw) return `/?lang=${normalized}`;

  const absolute = /^https?:\/\//i.test(raw);
  const base = typeof window !== "undefined" ? window.location.origin : "http://localhost";
  const parsed = new URL(raw, base);
  parsed.searchParams.set("lang", normalized);

  if (absolute) return parsed.toString();
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
