import React from "react";
import { Helmet } from "react-helmet-async";
import { getPostSlug } from "../../utils/slug";
import { useArticleLanguage } from "../../context/ArticleLanguageContext";
import {
  normalizeArticleLanguage,
  withArticleLanguageParam,
} from "../../utils/articleLanguage";

const SITE_URL = "https://www.rubavutoday.com";
const SITE_NAME = "Rubavu Today";
const LOGO_URL = `${SITE_URL}/Rubavu.jpeg`;
const DEFAULT_IMAGE = LOGO_URL;
const BACKEND_URL = "https://api.rubavutoday.com";
const DEFAULT_DESCRIPTION =
  "Rubavu Today - Amakuru mashya mu karere ka Rubavu n'ibindi byose. Latest news from Rubavu and beyond.";

const DEFAULT_LANG = "rw";
const DEFAULT_LOCALE = "rw_RW";

function getAbsoluteImageUrl(image) {
  if (!image) return DEFAULT_IMAGE;

  const value = String(image).trim();

  if (!value) return DEFAULT_IMAGE;
  if (/^https?:\/\//i.test(value)) {
    return value.replace(/^http:\/\//i, "https://");
  }
  if (value.startsWith("/")) return `${SITE_URL}${value}`;
  if (value.startsWith("uploads/")) return `${BACKEND_URL}/${value}`;

  return `${BACKEND_URL}/${value.replace(/^\/+/, "")}`;
}

function cleanDescription(text) {
  if (!text) return "";

  return String(text)
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

export function SiteSEO({
  title = SITE_NAME,
  description = DEFAULT_DESCRIPTION,
  canonicalPath = "/",
  image = DEFAULT_IMAGE,
}) {
  const { articleLanguage } = useArticleLanguage();
  const canonicalBase = `${SITE_URL}${canonicalPath.startsWith("/") ? canonicalPath : `/${canonicalPath}`}`;
  const canonicalUrl = withArticleLanguageParam(canonicalBase, articleLanguage);
  const alternateLanguage = articleLanguage === "rw" ? "en" : "rw";
  const alternateCanonicalUrl = withArticleLanguageParam(
    canonicalBase,
    alternateLanguage
  );
  const shareImage = getAbsoluteImageUrl(image);
  const shareImageType = shareImage
    .split("?")[0]
    .toLowerCase()
    .endsWith(".png")
    ? "image/png"
    : "image/jpeg";
  const orgLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: LOGO_URL,
  };

  const websiteLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: LOGO_URL,
    },
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <Helmet>
      <html lang={articleLanguage} />
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      <link rel="alternate" hrefLang={articleLanguage} href={canonicalUrl} />
      <link rel="alternate" hrefLang={alternateLanguage} href={alternateCanonicalUrl} />
      <link rel="alternate" hrefLang="x-default" href={withArticleLanguageParam(canonicalBase, DEFAULT_LANG)} />
      <link rel="icon" href={`${SITE_URL}/favicon.ico`} sizes="any" />
      <link rel="icon" type="image/png" sizes="32x32" href={`${SITE_URL}/favicon-32x32.png`} />
      <link rel="icon" type="image/png" sizes="48x48" href={`${SITE_URL}/favicon-48x48.png`} />
      <link rel="apple-touch-icon" sizes="192x192" href={`${SITE_URL}/favicon-192x192.png`} />

      <meta property="og:type" content="website" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={shareImage} />
      <meta property="og:image:url" content={shareImage} />
      <meta property="og:image:secure_url" content={shareImage} />
      <meta property="og:image:alt" content={title} />
      <meta property="og:image:type" content={shareImageType} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content={articleLanguage === "rw" ? DEFAULT_LOCALE : "en_US"} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={shareImage} />
      <meta name="twitter:image:src" content={shareImage} />
      <meta name="twitter:image:alt" content={title} />
      <meta name="twitter:url" content={canonicalUrl} />

      <script type="application/ld+json">{JSON.stringify(orgLd)}</script>
      <script type="application/ld+json">{JSON.stringify(websiteLd)}</script>
    </Helmet>
  );
}

export function ArticleSEO({ post }) {
  if (!post) return null;

  const title = post.title || SITE_NAME;
  const description =
    cleanDescription(post.description || post.summary || "") ||
    `${title} - ${SITE_NAME}`;
  const featuredImage = getAbsoluteImageUrl(
    post.image ||
    post.image_url ||
    post.imageUrl ||
    post.featured_image ||
    post.featuredImage ||
    null
  );
  const authorName =
    post.Author || post.author || post.author_name || "Rubavu Today";

  const postSlug = getPostSlug(post);
  const articleLanguage = normalizeArticleLanguage(post.language, DEFAULT_LANG);
  const alternateLanguage = articleLanguage === "rw" ? "en" : "rw";
  const articleBaseUrl = postSlug
    ? `${SITE_URL}/${postSlug}.html`
    : SITE_URL;
  const articleUrl = withArticleLanguageParam(
    articleBaseUrl,
    articleLanguage
  );
  const alternateArticleUrl = withArticleLanguageParam(
    articleBaseUrl,
    alternateLanguage
  );

  const postDate =
    post.createdDate || post.created_at || post.createdAt || post.date;
  const modifiedDate =
    post.updatedDate || post.updated_at || post.updatedAt || postDate;

  const publishedTime = postDate
    ? new Date(postDate).toISOString()
    : undefined;
  const modifiedTime = modifiedDate
    ? new Date(modifiedDate).toISOString()
    : undefined;

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: title,
    description,
    inLanguage: articleLanguage,
    image: featuredImage,
    url: articleUrl,
    datePublished: publishedTime,
    dateModified: modifiedTime,
    author: {
      "@type": "Person",
      name: authorName,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: LOGO_URL,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
    },
  };

  return (
    <Helmet>
      <html lang={articleLanguage} />
      <title>{title} | {SITE_NAME}</title>
      <meta name="description" content={description} />
      <meta name="language" content={articleLanguage === "rw" ? "Kinyarwanda" : "English"} />
      <link rel="canonical" href={articleUrl} />
      <link rel="alternate" hrefLang={articleLanguage} href={articleUrl} />
      <link rel="alternate" hrefLang={alternateLanguage} href={alternateArticleUrl} />
      <link rel="alternate" hrefLang="x-default" href={withArticleLanguageParam(articleBaseUrl, DEFAULT_LANG)} />

      <meta property="og:type" content="article" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={featuredImage} />
      <meta property="og:image:url" content={featuredImage} />
      <meta property="og:image:secure_url" content={featuredImage} />
      <meta property="og:image:alt" content={title} />
      <meta property="og:image:type" content="image/jpeg" />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:url" content={articleUrl} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content={articleLanguage === "rw" ? DEFAULT_LOCALE : "en_US"} />

      <meta property="article:published_time" content={publishedTime} />
      {modifiedTime && (
        <meta property="article:modified_time" content={modifiedTime} />
      )}
      <meta property="article:author" content={authorName} />
      {post.category && (
        <meta
          property="article:section"
          content={
            String(post.category).trim().toLowerCase() === "amakuru" && post.amakuru_department
              ? `${post.category} - ${post.amakuru_department}`
              : post.category
          }
        />
      )}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={featuredImage} />
      <meta name="twitter:image:src" content={featuredImage} />
      <meta name="twitter:image:alt" content={title} />

      <script type="application/ld+json">{JSON.stringify(articleLd)}</script>
    </Helmet>
  );
}

export function NotFoundSEO() {
  return (
    <Helmet>
      <title>404 - Page Not Found | {SITE_NAME}</title>
      <meta name="robots" content="noindex, nofollow" />
      <meta
        name="description"
        content="The page you are looking for does not exist."
      />
    </Helmet>
  );
}
