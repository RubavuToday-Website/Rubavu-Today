import { getYouTubeEmbedUrl } from "./video";

describe("getYouTubeEmbedUrl", () => {
  it("preserves playlist playback from a regular YouTube watch URL", () => {
    expect(
      getYouTubeEmbedUrl(
        "https://www.youtube.com/watch?v=aooeDr13d9g&list=RDhLQl3WQQoQ0&index=3"
      )
    ).toBe(
      "https://www.youtube-nocookie.com/embed/aooeDr13d9g?rel=0&modestbranding=1&color=white&list=RDhLQl3WQQoQ0"
    );
  });

  it("embeds playlist-only YouTube URLs", () => {
    expect(
      getYouTubeEmbedUrl("https://www.youtube.com/playlist?list=RDhLQl3WQQoQ0")
    ).toBe(
      "https://www.youtube-nocookie.com/embed/videoseries?list=RDhLQl3WQQoQ0&rel=0&modestbranding=1&color=white"
    );
  });

  it("rejects links that are not supported video or playlist URLs", () => {
    expect(getYouTubeEmbedUrl("https://youtube.com.evil.example/watch?v=hLQl3WQQoQ0")).toBeNull();
    expect(getYouTubeEmbedUrl("https://www.youtube.com/channel/example")).toBeNull();
  });
});
