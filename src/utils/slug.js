import {
  DEFAULT_ARTICLE_LANGUAGE,
  ARTICLE_LANGUAGE_STORAGE_KEY,
  getArticleLanguageFromSearch,
  normalizeArticleLanguage,
  withArticleLanguageParam,
} from "./articleLanguage";

function currentArticleLanguage() {
  try {
    const fromUrl = getArticleLanguageFromSearch(window.location.search);
    if (fromUrl) return fromUrl;
    return normalizeArticleLanguage(
      window.localStorage.getItem(ARTICLE_LANGUAGE_STORAGE_KEY),
      DEFAULT_ARTICLE_LANGUAGE
    );
  } catch {
    return DEFAULT_ARTICLE_LANGUAGE;
  }
}

export function slugifyTitle(value) {
    if (value === undefined || value === null) {
        return "";
    }

    const normalized = String(value)
        .replace(/&/g, " and ")
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[’'`]/g, "")
        .replace(/[^\p{L}\p{N}\s-]/gu, " ")
        .replace(/[\s_]+/g, " ")
        .trim();

    if (!normalized) {
        return "";
    }

    const slug = normalized
        .split(" ")
        .filter(Boolean)
        .map((word) => word.replace(/^-+|-+$/g, ""))
        .filter(Boolean)
        .join("-");

    return slug
        .replace(/-+/g, "-")
        .replace(/^-+|-+$/g, "");
}

export function slugify(value) {
    return slugifyTitle(value);
}

export function getPostSlug(post) {
    if (!post) {
        return "";
    }

    if (post.slug && String(post.slug).trim()) {
        return String(post.slug)
            .replace(/\.html$/i, "")
            .trim()
            .replace(/\/+$/, "");
    }

    return slugifyTitle(post.title);
}

export function getArticleUrl(postOrSlug, language) {
    const selectedLanguage = normalizeArticleLanguage(
      language,
      currentArticleLanguage()
    );

    if (!postOrSlug) {
      return withArticleLanguageParam("/", selectedLanguage);
    }

    if (typeof postOrSlug === "string") {
      const parsed = new URL(
        String(postOrSlug),
        typeof window !== "undefined" ? window.location.origin : "http://localhost"
      );
      const slug = parsed.pathname
        .split("/")
        .filter(Boolean)
        .join("/")
        .replace(/\.html$/i, "");

      return slug
        ? withArticleLanguageParam(`/${slug}.html`, selectedLanguage)
        : withArticleLanguageParam("/", selectedLanguage);
    }

    const slug = getPostSlug(postOrSlug);

    return slug
      ? withArticleLanguageParam(`/${slug}.html`, selectedLanguage)
      : withArticleLanguageParam("/", selectedLanguage);
}
