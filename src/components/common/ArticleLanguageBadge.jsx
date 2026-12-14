import React from "react";
import { ARTICLE_LANGUAGE_LABELS } from "../../context/ArticleLanguageContext";
import {
  DEFAULT_ARTICLE_LANGUAGE,
  normalizeArticleLanguage,
} from "../../utils/articleLanguage";

const ArticleLanguageBadge = ({ language, className = "" }) => {
  const normalized = normalizeArticleLanguage(
    language,
    DEFAULT_ARTICLE_LANGUAGE
  );

  return (
    <span
      className={`inline-flex items-center rounded-full border border-slate-300 bg-slate-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600 ${className}`}
      aria-label="Article language"
    >
      {normalized.toUpperCase()} · {ARTICLE_LANGUAGE_LABELS[normalized]}
    </span>
  );
};

export default ArticleLanguageBadge;
