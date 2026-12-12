import React, { useEffect, useMemo, useState } from "react";
import { Video, X } from "lucide-react";
import { parseEmbedInput, getYouTubeThumbnail } from "../../utils/youtube";

const EmbedMediaDialog = ({
  open = false,
  initialValue = "",
  onClose = () => {},
  onSubmit = () => {},
}) => {
  const [raw, setRaw] = useState("");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRaw(String(initialValue || ""));
    setTouched(false);
  }, [open, initialValue]);

  const parsed = useMemo(() => parseEmbedInput(raw), [raw]);

  if (!open) return null;

  const isValid = Boolean(parsed);
  const showError = touched && String(raw || "").trim() && !isValid;
  const thumbnail = parsed?.videoId ? getYouTubeThumbnail(parsed.videoId) : null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (!parsed) return;
    onSubmit(parsed);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-start justify-center overflow-y-auto bg-slate-900/70 p-3 backdrop-blur-sm sm:p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between rounded-t-2xl border-b border-slate-200 px-5 py-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Video className="h-4 w-4 text-blue-600" />
            Embed Media
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            aria-label="Funga"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
              YouTube URL cyangwa iframe embed code
            </label>
            <textarea
              rows={4}
              value={raw}
              onChange={(e) => {
                setRaw(e.target.value);
                setTouched(true);
              }}
              placeholder={'https://www.youtube.com/watch?v=...\ncyangwa\n<iframe src="https://www.youtube.com/embed/..."></iframe>'}
              className="w-full resize-y rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 font-mono text-xs leading-6 text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
            <p className="mt-1.5 text-[10px] font-medium text-slate-400">
              YouTube na YouTube No-Cookie gusa. HTML cyangwa scripts bitemewe
              ntibizabikwa.
            </p>
          </div>

          {showError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <p className="text-xs font-semibold text-red-600">
                Iyi media ntiyemewe. Koresha umurongo wa YouTube cyangwa iframe
                ya YouTube yuzuye.
              </p>
            </div>
          )}

          {isValid && (
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Preview
              </p>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                {parsed.provider === "youtube" && parsed.embedUrl ? (
                  <div className="relative aspect-video w-full">
                    <iframe
                      src={parsed.embedUrl}
                      title="Embed preview"
                      className="absolute inset-0 h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <video
                    src={parsed.url}
                    controls
                    preload="metadata"
                    poster={thumbnail || undefined}
                    className="aspect-video w-full bg-black"
                  />
                )}
              </div>
              <p className="mt-2 truncate text-[11px] font-medium text-slate-500">
                {parsed.provider === "youtube"
                  ? `YouTube: ${parsed.videoId}`
                  : parsed.url}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Reka
          </button>
          <button
            type="submit"
            disabled={!isValid}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {initialValue ? "Bika media" : "Ongeraho media"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EmbedMediaDialog;
