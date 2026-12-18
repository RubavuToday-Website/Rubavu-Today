import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getPublicRadio } from "../../services/api";
import { getYouTubeEmbedUrl } from "../../utils/video";

const PRIVATE_PATHS = [
  "/admin",
  "/chief",
  "/chief-editor",
  "/employee",
  "/dashboard",
  "/profile",
];

function isPublicPath(pathname) {
  return !PRIVATE_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

function RadioPlayerContent() {
  const [station, setStation] = useState(null);
  const [error, setError] = useState("");
  const [streamError, setStreamError] = useState("");

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const settings = await getPublicRadio();
        if (active) {
          setStation(settings);
          setError("");
        }
      } catch {
        if (active) setError("Radio status is temporarily unavailable.");
      }
    };

    load();
    const intervalId = window.setInterval(load, 30000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  if (!station?.is_enabled) {
    return error && !station ? (
      <div role="status" className="border-b border-slate-700 bg-slate-900 px-4 py-2 text-center text-sm text-slate-300">
        {error}
      </div>
    ) : null;
  }

  const youtubeEmbedUrl = station.active_source === "youtube"
    ? getYouTubeEmbedUrl(station.youtube_live_url)
    : null;

  const handleStreamError = () => {
    setStreamError("This stream is unavailable right now. Please try again later.");
  };

  return (
    <section
      aria-label={`${station.station_name} live radio`}
      className="border-b border-cyan-900 bg-slate-950 text-white"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-3 py-3 sm:flex-row sm:px-8 lg:px-10 xl:px-16">
        <div className="flex min-w-0 items-center gap-3 self-start sm:self-center">
          <span className="flex shrink-0 items-center gap-2 rounded-full bg-red-600 px-3 py-1 text-xs font-black uppercase tracking-wide">
            <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
            On air
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{station.station_name}</p>
            <p className="text-xs text-slate-300">
              {station.active_source === "youtube" ? "YouTube Live" : "Audio Stream"}
            </p>
          </div>
        </div>

        {station.active_source === "youtube" && youtubeEmbedUrl ? (
          <iframe
            title={`${station.station_name} YouTube Live player`}
            src={youtubeEmbedUrl}
            className="h-[90px] w-[160px] shrink-0 rounded-lg border border-slate-700 bg-black sm:h-[135px] sm:w-[240px]"
            allow="autoplay; encrypted-media; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            onError={handleStreamError}
          />
        ) : station.active_source === "audio" && station.audio_stream_url ? (
          <audio
            key={station.audio_stream_url}
            controls
            preload="none"
            src={station.audio_stream_url}
            aria-label={`${station.station_name} audio controls`}
            onError={handleStreamError}
            onCanPlay={() => setStreamError("")}
            className="w-full max-w-md"
          >
            Your browser does not support audio playback.
          </audio>
        ) : (
          <p role="status" className="text-sm text-amber-200">
            The selected live stream is not available.
          </p>
        )}

        {streamError && (
          <p role="status" className="text-xs text-amber-200 sm:max-w-48">
            {streamError}
          </p>
        )}
      </div>
    </section>
  );
}

export default function RadioPlayer() {
  const { pathname } = useLocation();

  if (!isPublicPath(pathname)) return null;
  return <RadioPlayerContent />;
}
