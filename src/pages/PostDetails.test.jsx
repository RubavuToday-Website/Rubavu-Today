import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import PostDetails from "./PostDetails";
import { LanguageProvider } from "../context/LanguageContext";
import { ArticleLanguageProvider } from "../context/ArticleLanguageContext";

const POST = {
  id: 123,
  slug: "123",
  title: "Inkuru ya mbere",
  category: "Amakuru",
  language: "rw",
  status: "approved",
  createdDate: "2026-10-01T10:00:00.000Z",
  summary: "Incamisake y'inkuru",
  description: "Umubwiriza wa mbere.\n\nUmubwiriza wa kabiri.",
  content_blocks: JSON.stringify([
    { type: "paragraph", text: "Umubwiriza wa mbere." },
    { type: "paragraph", text: "Umubwiriza wa kabiri." },
    {
      type: "image",
      url: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
      position: "full",
      caption: "Ipfoto y'ikirere",
      alt: "Ifoto y'ikirere",
    },
  ]),
  Author: "Mwanditsi",
};

const jsonResponse = (data) => ({
  ok: true,
  status: 200,
  json: async () => data,
});

const mockFetch = (article = POST) => {
  global.fetch = jest.fn(async (url) => {
    const target = String(url);

    if (target.includes("/api/comments")) {
      return jsonResponse([]);
    }

    if (target.includes("/posts/next")) {
      return jsonResponse({ post: null, hasMore: false });
    }

    if (target.includes("/posts/slug/123") || target.includes("/posts/123")) {
      return jsonResponse(article);
    }

    if (target.includes("/posts")) {
      return jsonResponse([]);
    }

    return jsonResponse({});
  });
};

const renderPost = (entry = "/post/123?lang=rw") =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[entry]}>
        <LanguageProvider>
          <ArticleLanguageProvider>
            <Routes>
              <Route path="/post/:id" element={<PostDetails />} />
              <Route path="/:slug" element={<PostDetails />} />
              <Route path="/:slug.html" element={<PostDetails />} />
            </Routes>
          </ArticleLanguageProvider>
        </LanguageProvider>
      </MemoryRouter>
    </HelmetProvider>
  );

describe("PostDetails article language", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("selectedLanguage", "en");
    window.matchMedia =
      window.matchMedia ||
      (() => ({
        matches: false,
        addListener: () => { },
        removeListener: () => { },
        addEventListener: () => { },
        removeEventListener: () => { },
      }));
    window.scrollTo = () => { };
    mockFetch();
  });

  it("shows the article in its saved language without translating it", async () => {
    renderPost();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Inkuru ya mbere",
      }, { timeout: 4000 })
    ).toBeInTheDocument();

    expect(
      await screen.findByText("Umubwiriza wa mbere.", {}, { timeout: 4000 })
    ).toBeInTheDocument();

    expect(
      await screen.findByText("Umubwiriza wa kabiri.", {}, { timeout: 4000 })
    ).toBeInTheDocument();

    expect(screen.queryByText("Kinyarwanda")).not.toBeInTheDocument();

    expect(
      await screen.findByRole("heading", { name: /Comments/ })
    ).toBeInTheDocument();
  });

  it("translates the article category using the article language", async () => {
    window.localStorage.setItem("selectedLanguage", "rw");
    mockFetch({
      ...POST,
      title: "English story",
      category: "Amakuru",
      language: "en",
    });

    const { container } = renderPost("/post/123?lang=en");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "English story",
      }, { timeout: 4000 })
    ).toBeInTheDocument();

    expect(
      container.querySelector("#post-reader-content .news-category")
    ).toHaveTextContent("News");
  });

  it("translates an Amakuru department using the article language", async () => {
    window.localStorage.setItem("selectedLanguage", "rw");
    mockFetch({
      ...POST,
      title: "English health story",
      category: "Amakuru",
      language: "en",
      amakuru_department: "Ubuzima",
    });

    const { container } = renderPost("/post/123?lang=en");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "English health story",
      }, { timeout: 4000 })
    ).toBeInTheDocument();

    expect(
      container.querySelector("#post-reader-content .news-category")
    ).toHaveTextContent("Health");
  });

  it("does not display a direct article URL when its language differs from the selection", async () => {
    renderPost("/post/123?lang=en");

    expect(
      await screen.findByRole("dialog", {}, { timeout: 4000 })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Article unavailable in this language",
      })
    ).toBeInTheDocument();

    expect(screen.queryByText("Article not found")).not.toBeInTheDocument();
  });
});
