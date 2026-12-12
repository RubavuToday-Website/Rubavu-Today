const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
const DIRECT_VIDEO_PATTERN = /\.(mp4|m4v|webm|ogv|ogg|mov)(?:[?#].*)?$/i;

export function extractYouTubeVideoId(value) {
  const url = String(value || "").trim();
  if (!url) return null;
  if (YOUTUBE_ID_PATTERN.test(url)) return url;

  let normalized = url;
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `https://${normalized}`;
  }

  let parsed;
  try {
    parsed = new URL(normalized);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^(www\.|m\.)/i, "");
  if (
    host !== "youtube.com" &&
    host !== "youtu.be" &&
    host !== "youtube-nocookie.com"
  ) {
    return null;
  }

  let videoId = null;

  if (host === "youtu.be") {
    const match = parsed.pathname.match(/^\/([a-zA-Z0-9_-]{11})/);
    videoId = match ? match[1] : null;
  } else {
    videoId = parsed.searchParams.get("v");
    if (!videoId) {
      const match = parsed.pathname.match(
        /\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{11})/
      );
      videoId = match ? match[1] : null;
    }
  }

  return videoId && YOUTUBE_ID_PATTERN.test(videoId) ? videoId : null;
}

export function getYouTubeThumbnail(value) {
  const videoId = extractYouTubeVideoId(value);
  if (!videoId) return null;
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export function buildYouTubeEmbedUrl(videoId, { noCookie = true } = {}) {
  if (!videoId || !YOUTUBE_ID_PATTERN.test(videoId)) return null;
  const host = noCookie ? "www.youtube-nocookie.com" : "www.youtube.com";
  return `https://${host}/embed/${videoId}?rel=0&modestbranding=1&color=white`;
}

export function buildYouTubeWatchUrl(videoId) {
  if (!videoId || !YOUTUBE_ID_PATTERN.test(videoId)) return null;
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function extractIframeSrc(value) {
  const raw = String(value || "");
  const match = raw.match(
    /<iframe\b[^>]*\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
  );
  if (!match) return "";
  return String(match[1] || match[2] || match[3] || "")
    .replace(/&amp;/g, "&")
    .trim();
}

export function isDirectVideoUrl(value) {
  const raw = String(value || "").trim();
  if (!/^https?:\/\//i.test(raw)) return false;
  if (DIRECT_VIDEO_PATTERN.test(raw)) return true;
  try {
    const parsed = new URL(raw);
    return /\/video\/upload\//i.test(parsed.pathname);
  } catch {
    return false;
  }
}

/**
 * Parse a pasted YouTube watch/embed URL or a complete YouTube iframe embed
 * code. Returns null for arbitrary HTML or unsupported providers so unsafe
 * markup can never be stored as article content.
 */
export function parseEmbedInput(raw) {
  const value = String(raw || "").trim();
  if (!value) return null;

  if (/<iframe\b/i.test(value)) {
    const src = extractIframeSrc(value);
    const videoId = extractYouTubeVideoId(src);
    if (!videoId) return null;
    return {
      provider: "youtube",
      videoId,
      url: buildYouTubeWatchUrl(videoId),
      embedUrl: buildYouTubeEmbedUrl(videoId),
      watchUrl: buildYouTubeWatchUrl(videoId),
      source: "iframe",
    };
  }

  // Reject any other markup outright instead of trying to salvage it.
  if (/<\/?[a-z][\s\S]*>/i.test(value) && !/^https?:\/\//i.test(value)) {
    return null;
  }

  const videoId = extractYouTubeVideoId(value);
  if (videoId) {
    return {
      provider: "youtube",
      videoId,
      url: buildYouTubeWatchUrl(videoId),
      embedUrl: buildYouTubeEmbedUrl(videoId),
      watchUrl: buildYouTubeWatchUrl(videoId),
      source: "url",
    };
  }

  if (isDirectVideoUrl(value)) {
    return {
      provider: "file",
      videoId: null,
      url: value,
      embedUrl: null,
      watchUrl: value,
      source: "url",
    };
  }

  return null;
}
