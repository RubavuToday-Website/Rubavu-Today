import { render, screen } from "@testing-library/react";
import ArticleRenderer from "./ArticleRenderer";
import { LanguageProvider } from "../../context/LanguageContext";

const renderBlocks = (blocks, interfaceLanguage) =>
  render(
    <LanguageProvider>
      <ArticleRenderer
        blocks={blocks}
        post={{ title: "Test article" }}
        interfaceLanguage={interfaceLanguage}
      />
    </LanguageProvider>
  );

describe("ArticleRenderer rich blocks", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("selectedLanguage", "rw");
  });

  it("renders inline runs, headings, and ordered lists", () => {
    renderBlocks([
      {
        type: "heading",
        level: 3,
        runs: [{ text: "Icyiciro" }],
      },
      {
        type: "paragraph",
        runs: [
          { text: "Amagambo " },
          { text: "akomeye", bold: true },
          { text: " hamwe na " },
          { text: "link", href: "https://example.com" },
        ],
      },
      {
        type: "list",
        ordered: true,
        items: [{ runs: [{ text: "Icya mbere" }] }, { runs: [{ text: "Icya kabiri" }] }],
      },
    ]);

    expect(
      screen.getByRole("heading", { level: 3, name: "Icyiciro" })
    ).toBeInTheDocument();
    expect(screen.getByText("akomeye").tagName).toBe("STRONG");
    expect(screen.getByRole("link", { name: "link" })).toHaveAttribute(
      "href",
      "https://example.com"
    );
    expect(screen.getByRole("list")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("drops unsafe links and renders YouTube embeds with no-cookie host", () => {
    const { container } = renderBlocks([
      {
        type: "paragraph",
        runs: [{ text: "Kanda", href: "javascript:alert(1)" }],
      },
      {
        type: "video",
        url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        videoId: "dQw4w9WgXcQ",
        provider: "youtube",
      },
    ]);

    expect(container.querySelector('a[href^="javascript"]')).toBeNull();
    expect(screen.queryByRole("link", { name: "Kanda" })).toBeNull();

    const iframe = container.querySelector("iframe");
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute("src")).toContain(
      "youtube-nocookie.com/embed/dQw4w9WgXcQ"
    );
    expect(screen.getByRole("link", { name: /Reba kuri YouTube/i })).toBeInTheDocument();
  });

  it("keeps embedded editor controls in English when the public language is Kinyarwanda", () => {
    renderBlocks(
      [
        {
          type: "video",
          url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          videoId: "dQw4w9WgXcQ",
          provider: "youtube",
        },
      ],
      "en"
    );

    expect(screen.getByRole("link", { name: /Watch on YouTube/i })).toBeInTheDocument();
  });
});
