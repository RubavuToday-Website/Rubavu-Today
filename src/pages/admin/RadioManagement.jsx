import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { logout, getAdminRadioSettings, updateAdminRadioSettings } from "../../services/api";
import { DashboardLayout } from "../../components/dashboard";
import { ADMIN_NAV_SECTIONS } from "./adminNav";

const EMPTY_SETTINGS = {
  station_name: "Rubavu Today Radio",
  is_enabled: false,
  active_source: "youtube",
  youtube_live_url: "",
  audio_stream_url: "",
};

const YOUTUBE_HOSTS = new Set([
  "youtu.be",
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

function getYouTubeParts(rawValue) {
  const raw = String(rawValue || "").trim();
  if (!raw) return null;

  try {
    const parsed = new URL(raw);
    if (
      parsed.protocol !== "https:" ||
      !YOUTUBE_HOSTS.has(parsed.hostname.toLowerCase()) ||
      parsed.username ||
      parsed.password
    ) {
      return null;
    }

    let videoId = "";
    if (parsed.hostname.toLowerCase() === "youtu.be") {
      videoId = parsed.pathname.split("/").filter(Boolean)[0] || "";
    } else if (parsed.pathname === "/watch") {
      videoId = parsed.searchParams.get("v") || "";
    } else if (parsed.pathname === "/playlist" || parsed.pathname === "/embed/videoseries") {
      videoId = "";
    } else {
      const match = parsed.pathname.match(/^\/(?:embed|live|shorts)\/([A-Za-z0-9_-]{11})\/?$/);
      videoId = match ? match[1] : "";
    }

    if (/^[A-Za-z0-9_-]{11}$/.test(videoId)) return { videoId };
    if (
      (parsed.pathname === "/playlist" || parsed.pathname === "/embed/videoseries") &&
      parsed.searchParams.get("list")
    ) {
      return { playlistId: parsed.searchParams.get("list") };
    }
    if (/^\/(?:@[^/]+|c\/[^/]+|channel\/[^/]+|user\/[^/]+)\/live\/?$/.test(parsed.pathname)) {
      return { liveChannel: true };
    }
    if (parsed.pathname === "/watch" && parsed.searchParams.get("list")) {
      return { playlistId: parsed.searchParams.get("list") };
    }
    return null;
  } catch {
    return null;
  }
}

function getValidAudioStreamUrl(rawValue) {
  const raw = String(rawValue || "").trim();
  if (!raw) return null;

  try {
    const parsed = new URL(raw);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      !parsed.hostname ||
      parsed.username ||
      parsed.password ||
      raw.length > 1000
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function RadioManagement() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState(EMPTY_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    getAdminRadioSettings()
      .then((data) => {
        if (!active) return;
        setSettings({
          station_name: data.station_name || EMPTY_SETTINGS.station_name,
          is_enabled: data.is_enabled === 1 || data.is_enabled === true,
          active_source: data.active_source || "youtube",
          youtube_live_url: data.youtube_live_url || "",
          audio_stream_url: data.audio_stream_url || "",
        });
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Unable to load radio settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const updateField = (event) => {
    const { name, value, checked, type } = event.target;
    setSettings((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
    setError("");
    setMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (settings.youtube_live_url && !getYouTubeParts(settings.youtube_live_url)) {
        throw new Error("Enter a supported YouTube video or live-stream URL.");
      }
      if (settings.audio_stream_url && !getValidAudioStreamUrl(settings.audio_stream_url)) {
        throw new Error("Enter a valid HTTP(S) audio stream URL.");
      }
      const saved = await updateAdminRadioSettings(settings);
      setSettings({
        ...saved,
        is_enabled: saved.is_enabled === 1 || saved.is_enabled === true,
        youtube_live_url: saved.youtube_live_url || "",
        audio_stream_url: saved.audio_stream_url || "",
      });
      setMessage("Radio settings saved.");
    } catch (saveError) {
      setError(saveError.message || "Unable to save radio settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      navigationSections={ADMIN_NAV_SECTIONS}
      roleLabel="Editorial Management"
      onLogout={() => { logout(); navigate("/admin/login", { replace: true }); }}
    >
      <main className="mx-auto max-w-4xl px-3 py-6 sm:px-6 lg:px-8">
        <header className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-600">Broadcast</p>
          <h1 className="mt-1 text-2xl font-black text-slate-900">Radio Management</h1>
          <p className="mt-1 text-sm text-slate-500">Configure the public live radio player and its playback source.</p>
        </header>

        {error && (
          <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}
        {message && (
          <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
            {message}
          </div>
        )}

        {loading ? (
          <p role="status" className="rounded-2xl bg-white p-6 text-sm text-slate-500 shadow-sm">Loading radio settings…</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <section aria-labelledby="radio-status-heading" className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 p-4">
              <div>
                <h2 id="radio-status-heading" className="font-bold text-slate-900">Broadcast status</h2>
                <p className="mt-1 text-sm text-slate-500">When OFF AIR, the public player is hidden.</p>
              </div>
              <label className="flex cursor-pointer items-center gap-3">
                <span className={`text-xs font-black uppercase tracking-wide ${settings.is_enabled ? "text-red-600" : "text-slate-500"}`}>
                  {settings.is_enabled ? "ON AIR" : "OFF AIR"}
                </span>
                <input
                  type="checkbox"
                  name="is_enabled"
                  role="switch"
                  aria-label="Radio ON AIR"
                  checked={settings.is_enabled}
                  onChange={updateField}
                  className="h-5 w-5 accent-red-600"
                />
              </label>
            </section>

            <div>
              <label htmlFor="station_name" className="mb-1.5 block text-sm font-bold text-slate-700">Station name</label>
              <input
                id="station_name"
                name="station_name"
                type="text"
                maxLength={120}
                required
                value={settings.station_name}
                onChange={updateField}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-bold text-slate-700">Active playback source</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${settings.active_source === "youtube" ? "border-red-300 bg-red-50" : "border-slate-200"}`}>
                  <input
                    type="radio"
                    name="active_source"
                    value="youtube"
                    checked={settings.active_source === "youtube"}
                    onChange={updateField}
                    className="mt-1 accent-red-600"
                  />
                  <span>
                    <span className="block text-sm font-bold text-slate-900">YouTube Live</span>
                    <span className="mt-1 block text-xs text-slate-500">Visible embedded YouTube video or playlist</span>
                  </span>
                </label>
                <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${settings.active_source === "audio" ? "border-brand-300 bg-brand-50" : "border-slate-200"}`}>
                  <input
                    type="radio"
                    name="active_source"
                    value="audio"
                    checked={settings.active_source === "audio"}
                    onChange={updateField}
                    className="mt-1 accent-brand-600"
                  />
                  <span>
                    <span className="block text-sm font-bold text-slate-900">Audio Stream</span>
                    <span className="mt-1 block text-xs text-slate-500">HTML audio player for MP3, AAC, or HLS</span>
                  </span>
                </label>
              </div>
            </fieldset>

            <div>
              <label htmlFor="youtube_live_url" className="mb-1.5 block text-sm font-bold text-slate-700">YouTube URL</label>
              <input
                id="youtube_live_url"
                name="youtube_live_url"
                type="url"
                maxLength={1000}
                value={settings.youtube_live_url}
                onChange={updateField}
                placeholder="https://www.youtube.com/watch?v=...&list=..."
                required={settings.is_enabled && settings.active_source === "youtube"}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
              <p className="mt-1.5 text-xs text-slate-500">Paste an HTTPS YouTube video or playlist URL. Playlist links and playlist parameters are supported. Required only when YouTube is ON AIR.</p>
            </div>

            <div>
              <label htmlFor="audio_stream_url" className="mb-1.5 block text-sm font-bold text-slate-700">Audio Stream URL</label>
              <input
                id="audio_stream_url"
                name="audio_stream_url"
                type="url"
                maxLength={1000}
                value={settings.audio_stream_url}
                onChange={updateField}
                placeholder="https://stream.example.com/live.mp3"
                required={settings.is_enabled && settings.active_source === "audio"}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Available to configure now. Accepts HTTP(S) MP3, AAC, or HLS stream endpoints; not required while YouTube Live is selected.
              </p>
            </div>

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save Radio Settings"}
              </button>
            </div>
          </form>
        )}
      </main>
    </DashboardLayout>
  );
}

export default RadioManagement;
