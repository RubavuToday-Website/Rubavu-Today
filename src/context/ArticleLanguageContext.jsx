import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ARTICLE_LANGUAGES,
  ARTICLE_LANGUAGE_STORAGE_KEY,
  DEFAULT_ARTICLE_LANGUAGE,
  getArticleLanguageFromSearch,
  normalizeArticleLanguage,
  withArticleLanguageParam,
} from "../utils/articleLanguage";

const ArticleLanguageContext = createContext(null);

export const ARTICLE_LANGUAGE_LABELS = Object.freeze({
  rw: "Kinyarwanda",
  en: "English",
});

export const useArticleLanguage = () => {
  const context = useContext(ArticleLanguageContext);
  if (!context) {
    throw new Error("useArticleLanguage must be used within ArticleLanguageProvider");
  }
  return context;
};

function readStoredLanguage() {
  try {
    return normalizeArticleLanguage(
      window.localStorage.getItem(ARTICLE_LANGUAGE_STORAGE_KEY),
      DEFAULT_ARTICLE_LANGUAGE
    );
  } catch {
    return DEFAULT_ARTICLE_LANGUAGE;
  }
}

function persistLanguage(language) {
  try {
    window.localStorage.setItem(ARTICLE_LANGUAGE_STORAGE_KEY, language);
  } catch {
    return;
  }
}

export const ArticleLanguageProvider = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [articleLanguage, setArticleLanguageState] = useState(() => {
    const fromUrl = getArticleLanguageFromSearch(window.location.search);
    return fromUrl || readStoredLanguage();
  });

  useEffect(() => {
    const fromUrl = getArticleLanguageFromSearch(location.search);
    if (!fromUrl) {
      if (location.pathname !== "/") return;

      const params = new URLSearchParams(location.search);
      params.set(
        "lang",
        normalizeArticleLanguage(articleLanguage, DEFAULT_ARTICLE_LANGUAGE)
      );
      navigate(
        {
          pathname: location.pathname,
          search: `?${params.toString()}`,
          hash: location.hash,
        },
        { replace: true }
      );
      return;
    }

    setArticleLanguageState((current) => (current === fromUrl ? current : fromUrl));
    persistLanguage(fromUrl);
  }, [
    articleLanguage,
    location.hash,
    location.pathname,
    location.search,
    navigate,
  ]);

  const setArticleLanguage = useCallback(
    (next) => {
      const normalized = normalizeArticleLanguage(next, null);
      if (!normalized || !ARTICLE_LANGUAGES.includes(normalized)) return;

      setArticleLanguageState(normalized);
      persistLanguage(normalized);

      const params = new URLSearchParams(location.search);
      params.set("lang", normalized);
      navigate(
        {
          pathname: location.pathname,
          search: `?${params.toString()}`,
          hash: location.hash,
        },
        { replace: true }
      );
    },
    [location.hash, location.pathname, location.search, navigate]
  );

  const buildArticleUrl = useCallback(
    (url, language = articleLanguage) => withArticleLanguageParam(url, language),
    [articleLanguage]
  );

  const value = useMemo(
    () => ({
      articleLanguage,
      setArticleLanguage,
      buildArticleUrl,
      articleLanguages: ARTICLE_LANGUAGES,
      articleLanguageLabels: ARTICLE_LANGUAGE_LABELS,
    }),
    [articleLanguage, setArticleLanguage, buildArticleUrl]
  );

  return (
    <ArticleLanguageContext.Provider value={value}>
      {children}
    </ArticleLanguageContext.Provider>
  );
};

export default ArticleLanguageContext;
