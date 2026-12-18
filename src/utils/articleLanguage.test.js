import {
  canChangeArticleLanguage,
  normalizeArticleLanguage,
  withArticleLanguageParam,
  getArticleLanguageFromSearch,
} from "./articleLanguage";

test("normalizes article language codes", () => {
  expect(normalizeArticleLanguage(" EN ")).toBe("en");
  expect(normalizeArticleLanguage("RW")).toBe("rw");
  expect(normalizeArticleLanguage("fr", "rw")).toBe("rw");
  expect(normalizeArticleLanguage("", null)).toBeNull();
});

test("allows only supported article language changes", () => {
  expect(canChangeArticleLanguage("employee", "rw", "en")).toBe(true);
  expect(canChangeArticleLanguage("admin", "en", "rw")).toBe(true);
  expect(canChangeArticleLanguage("admin", "rw", "fr")).toBe(false);
});

test("reads article language from query string", () => {
  expect(getArticleLanguageFromSearch("?q=news&lang=en")).toBe("en");
  expect(getArticleLanguageFromSearch("?q=news")).toBeNull();
});

test("adds article language to relative and absolute URLs", () => {
  expect(withArticleLanguageParam("/amakuru.html?q=news", "rw")).toBe(
    "/amakuru.html?q=news&lang=rw"
  );
  expect(
    withArticleLanguageParam("https://www.rubavutoday.com/amakuru.html", "en")
  ).toBe("https://www.rubavutoday.com/amakuru.html?lang=en");
});
