/**
 * Safely extract a YouTube video ID from common YouTube URL formats and
 * return a working embed URL. Returns null for non-YouTube or direct
 * video file URLs so callers can fall back to an HTML5 <video> player.
 *
 * Supports:
 *   - https://www.youtube.com/watch?v=VIDEO_ID
 *   - https://youtu.be/VIDEO_ID
 *   - https://www.youtube.com/shorts/VIDEO_ID
 *   - https://youtube.com/embed/VIDEO_ID
 *   - any of the above with extra query parameters
 */
export function getYouTubeEmbedUrl(url) {
  if (!url || typeof url !== "string") return null;

  const value = url.trim();
  if (!value) return null;

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return null;
  }

  const hostname = parsed.hostname.toLowerCase();
  const supportedHosts = new Set([
    "youtu.be",
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "music.youtube.com",
    "youtube-nocookie.com",
    "www.youtube-nocookie.com",
  ]);
  if (!supportedHosts.has(hostname) || !["http:", "https:"].includes(parsed.protocol)) {
    return null;
  }

  let videoId = "";
  if (hostname === "youtu.be") {
    videoId = parsed.pathname.split("/").filter(Boolean)[0] || "";
  } else if (parsed.pathname === "/watch") {
    videoId = parsed.searchParams.get("v") || "";
  } else if (parsed.pathname !== "/playlist" && parsed.pathname !== "/embed/videoseries") {
    const match = parsed.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/);
    videoId = match ? match[1] : "";
  }

  const validVideoId = /^[A-Za-z0-9_-]{11}$/.test(videoId) ? videoId : "";
  const playlistId = parsed.searchParams.get("list") || "";
  const validPlaylistId = /^[A-Za-z0-9_-]{1,100}$/.test(playlistId) ? playlistId : "";

  if (validVideoId) {
    return buildEmbed(validVideoId, validPlaylistId);
  }
  if (
    validPlaylistId &&
    (parsed.pathname === "/playlist" ||
      parsed.pathname === "/embed/videoseries" ||
      (parsed.pathname === "/watch" && !videoId))
  ) {
    return buildPlaylistEmbed(validPlaylistId);
  }
  return null;
}

function buildEmbed(videoId, playlistId) {
  const playlistParameter = playlistId ? `&list=${encodeURIComponent(playlistId)}` : "";
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&color=white${playlistParameter}`;
}

function buildPlaylistEmbed(playlistId) {
  return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(playlistId)}&rel=0&modestbranding=1&color=white`;
}