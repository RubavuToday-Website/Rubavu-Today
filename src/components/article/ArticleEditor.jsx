import React, { useState, useRef, useEffect } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  ImagePlus,
  X,
  Video,
} from "lucide-react";
import {
  validateImageFile,
  MAX_IMAGES_PER_POST,
  MAX_IMAGE_SIZE_BYTES,
  COMPRESS_IMAGE_URL,
} from "./ImageUploader";
import ArticlePreview from "./ArticlePreview";
import RichTextEditor from "./RichTextEditor";
import RichTextListEditor from "./RichTextListEditor";
import EmbedMediaDialog from "./EmbedMediaDialog";
import LinkifiedMessage from "../common/LinkifiedMessage";
import {
  AMAKURU_DEPARTMENTS,
  isAmakuruCategory,
  translateAmakuruDepartment,
} from "../../utils/amakuruDepartments";
import { translateCategory } from "../../context/LanguageContext";
import { extractYouTubeVideoId, getYouTubeThumbnail } from "../../utils/youtube";
import { buildYouTubeEmbedUrl, parseEmbedInput } from "../../utils/youtube";
import { getYouTubeEmbedUrl } from "../../utils/video";
import {
  normalizeRuns,
  runsToPlainText,
  sectionsToPlainText,
} from "../../utils/richText";
import { ARTICLE_LANGUAGE_LABELS } from "../../context/ArticleLanguageContext";
import {
  ARTICLE_LANGUAGES,
  DEFAULT_ARTICLE_LANGUAGE,
  normalizeArticleLanguage,
} from "../../utils/articleLanguage";

let itemIdCounter = 0;
const nextId = () => `item-${Date.now()}-${itemIdCounter++}`;
const nextImgId = () => `img-${Date.now()}-${itemIdCounter++}`;

const HEADING_LEVELS = [2, 3, 4];

const parseYoutubeUrls = (initial) => {
  const raw = initial?.youtube_urls ?? initial?.youtubeUrls;
  let list = [];

  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      list = Array.isArray(parsed) ? parsed : [];
    } catch {
      list = [];
    }
  }

  const fallback = initial?.youtube_url || initial?.youtubeUrl;
  const combined = [...list, ...(fallback ? [fallback] : [])]
    .map((value) => String(value || "").trim())
    .filter(Boolean);

  const unique = Array.from(new Set(combined)).slice(0, 5);

  return unique.length > 0 ? unique : [""];
};

export const ARTICLE_TITLE_MAX_LENGTH = 119;

const TITLE_TOO_LONG_MESSAGE = `The title cannot exceed ${ARTICLE_TITLE_MAX_LENGTH} characters.`;

const IMAGE_SIZE_KB = Math.round(MAX_IMAGE_SIZE_BYTES / 1024);
const MAX_IMAGES_MESSAGE = `An article cannot have more than ${MAX_IMAGES_PER_POST} images.`;
const IMAGE_SIZE_MESSAGE = `Each image must be ${IMAGE_SIZE_KB} KB or smaller. Resize larger images here: ${COMPRESS_IMAGE_URL}`;

const INVALID_YOUTUBE_MESSAGE =
  "Invalid YouTube URL. Enter a valid YouTube link (for example: https://www.youtube.com/watch?v=...).";

const MAX_YOUTUBE_LINKS = 5;

const sectionHasContent = (section) => {
  if (!section) return false;

  if (["paragraph", "heading", "quote"].includes(section.type)) {
    return Boolean(
      (runsToPlainText(section.runs) || String(section.text || "")).trim()
    );
  }

  if (section.type === "list") {
    return (Array.isArray(section.items) ? section.items : []).some((item) =>
      Boolean(
        (runsToPlainText(item?.runs) || String(item?.text || "")).trim()
      )
    );
  }

  if (section.type === "image") {
    return Boolean(section.file || String(section.url || "").trim());
  }

  if (section.type === "video") {
    return Boolean(
      String(section.url || "").trim() || String(section.videoId || "").trim()
    );
  }

  if (section.type === "divider") {
    return true;
  }

  return false;
};

const createSection = (type, overrides = {}) => {
  const base = { type, id: nextId(), ...overrides };

  if (type === "paragraph" || type === "quote") {
    return { id: base.id, type, runs: [], text: "", ...overrides };
  }

  if (type === "heading") {
    return {
      id: base.id,
      type,
      level: HEADING_LEVELS.includes(Number(overrides.level))
        ? Number(overrides.level)
        : 2,
      runs: [],
      text: "",
      ...overrides,
    };
  }

  if (type === "list") {
    return {
      id: base.id,
      type,
      ordered: Boolean(overrides.ordered),
      items: [{ id: nextId(), runs: [], text: "" }],
      ...overrides,
    };
  }

  if (type === "video") {
    return {
      id: base.id,
      type,
      url: "",
      videoId: "",
      provider: "youtube",
      caption: "",
      ...overrides,
    };
  }

  if (type === "divider") {
    return { id: base.id, type };
  }

  return base;
};

const parseInitial = (initial) => {
  let blocks = [];
  const raw = initial?.content_blocks;
  try {
    const parsed = JSON.parse(raw || "");
    blocks = Array.isArray(parsed) ? parsed : [];
  } catch {
    blocks = [];
  }

  const sections = blocks
    .map((block) => {
      if (!block || typeof block !== "object") return null;

      if (block.type === "paragraph") {
        return {
          type: "paragraph",
          id: nextId(),
          runs: normalizeRuns(block.runs),
          text: String(block.text || ""),
        };
      }

      if (block.type === "heading") {
        const level = Number(block.level);
        return {
          type: "heading",
          id: nextId(),
          level: HEADING_LEVELS.includes(level) ? level : 2,
          runs: normalizeRuns(block.runs),
          text: String(block.text || ""),
        };
      }

      if (block.type === "quote") {
        return {
          type: "quote",
          id: nextId(),
          runs: normalizeRuns(block.runs),
          text: String(block.text || ""),
        };
      }

      if (block.type === "list") {
        const items = (Array.isArray(block.items) ? block.items : [])
          .map((item) => ({
            id: nextId(),
            runs: normalizeRuns(item?.runs),
            text: String(item?.text || ""),
          }))
          .filter(
            (item) => item.runs.length > 0 || String(item.text || "").trim()
          );

        return {
          type: "list",
          id: nextId(),
          ordered: Boolean(block.ordered),
          items:
            items.length > 0
              ? items
              : [{ id: nextId(), runs: [], text: "" }],
        };
      }

      if (block.type === "image") {
        return {
          type: "image",
          id: nextId(),
          imgId: nextImgId(),
          url: block.url || "",
          position: block.position || "center",
          caption: block.caption || "",
          file: null,
          error: "",
        };
      }

      if (block.type === "video") {
        const parsed = parseEmbedInput(block.url || block.videoId || "");
        const videoId =
          block.videoId && /^[a-zA-Z0-9_-]{11}$/.test(String(block.videoId))
            ? String(block.videoId)
            : parsed?.videoId || "";
        return {
          type: "video",
          id: nextId(),
          url: String(block.url || parsed?.url || ""),
          videoId,
          provider:
            block.provider || parsed?.provider || (videoId ? "youtube" : "file"),
          caption: String(block.caption || ""),
        };
      }

      if (block.type === "divider") {
        return { type: "divider", id: nextId() };
      }

      return null;
    })
    .filter(Boolean);

  if (sections.length === 0) {
    const rawDescription = String(initial?.description || "")
      .split(/\n{2,}/)
      .map((part) => part.replace(/\s+/g, " ").trim())
      .filter(Boolean);

    return rawDescription.map((text) => ({
      type: "paragraph",
      id: nextId(),
      runs: [],
      text,
    }));
  }

  return sections;
};

const previewUrl = (section) =>
  section.file ? URL.createObjectURL(section.file) : section.url || "";

const headerImageUrl = (header) =>
  header?.file ? URL.createObjectURL(header.file) : header?.url || "";

const videoEmbedUrl = (section) => {
  if (section.provider === "youtube" && section.videoId) {
    return buildYouTubeEmbedUrl(section.videoId);
  }
  return getYouTubeEmbedUrl(section.url);
};

const INSERT_OPTIONS = [
  { type: "heading", label: "Heading H2", level: 2 },
  { type: "heading", label: "Heading H3", level: 3 },
  { type: "heading", label: "Heading H4", level: 4 },
  { type: "quote", label: "Quote" },
];

const ArticleEditor = ({
  initial = null,
  categories = [],
  authorText = "",
  submitLabel = "Publish",
  saving = false,
  onSubmit = () => {},
  onCancel = () => {},
  extraFields = null,
  draftLabel = null,
  onDraft = null,
  hideStatusField = false,
  forcedStatus = "",
  canChangeArticleLanguage = true,
}) => {
  const [title, setTitle] = useState(initial?.title || "");
  const [category, setCategory] = useState(
    initial?.category || categories[0]?.name || "Amakuru"
  );
  const [articleLanguage, setArticleLanguage] = useState(
    normalizeArticleLanguage(initial?.language, DEFAULT_ARTICLE_LANGUAGE)
  );
  const [amakuruDepartment, setAmakuruDepartment] = useState(
    initial?.amakuru_department || ""
  );
  const [youtubeUrls, setYoutubeUrls] = useState(() => parseYoutubeUrls(initial));
  const [sections, setSections] = useState(() => parseInitial(initial));
  const [headerImage, setHeaderImage] = useState(() => {
    const existing = initial?.image || initial?.image_url || initial?.imageUrl || null;
    if (!existing) return null;
    return { file: null, url: existing, error: "" };
  });
  const [status, setStatus] = useState(
    (initial?.status && String(initial.status).toLowerCase()) || ""
  );
  const [formError, setFormError] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [focusSectionId, setFocusSectionId] = useState(null);
  const [embedState, setEmbedState] = useState({
    open: false,
    afterId: null,
    editingId: null,
    initialValue: "",
  });

  const imageSectionCount = sections.filter((section) => section.type === "image").length;
  const totalImageCount = (headerImage ? 1 : 0) + imageSectionCount;
  const canAddAnotherImage = totalImageCount < MAX_IMAGES_PER_POST;

  const headerInputRef = useRef(null);
  const dirtyRef = useRef(false);

  const markDirty = () => {
    dirtyRef.current = true;
  };

  useEffect(() => {
    const handler = (e) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  const handleCancel = () => {
    if (dirtyRef.current) {
      const leave = window.confirm(
        "You have unsaved changes. Are you sure you want to leave?"
      );
      if (!leave) return;
    }
    onCancel();
  };

  const categoryList =
    categories && categories.length > 0
      ? categories
      : [{ name: "Amakuru" }];

  const isAmakuru = isAmakuruCategory(category);

  const setYoutubeUrlAt = (index, value) => {
    markDirty();
    setYoutubeUrls((previous) => {
      const next = [...previous];
      next[index] = value;
      return next;
    });
  };

  const addYoutubeUrl = () => {
    markDirty();
    setYoutubeUrls((previous) => {
      if (previous.length >= MAX_YOUTUBE_LINKS) return previous;
      return [...previous, ""];
    });
  };

  const removeYoutubeUrlAt = (index) => {
    markDirty();
    setYoutubeUrls((previous) => {
      const next = previous.filter((_, i) => i !== index);
      return next.length > 0 ? next : [""];
    });
  };

  const hasInvalidYoutubeUrl = youtubeUrls.some(
    (value) => String(value || "").trim() && !extractYouTubeVideoId(value)
  );

  const paragraphText = sectionsToPlainText(sections);

  const updateSection = (id, patch) => {
    markDirty();
    setSections((previous) =>
      previous.map((section) =>
        section.id === id ? { ...section, ...patch } : section
      )
    );
  };

  const insertSection = (section, afterId) => {
    markDirty();
    setSections((previous) => {
      const index = previous.findIndex((item) => item.id === afterId);
      if (afterId && index >= 0) {
        return [
          ...previous.slice(0, index + 1),
          section,
          ...previous.slice(index + 1),
        ];
      }
      return [...previous, section];
    });
    setFocusSectionId(section.id);
  };

  const addTextSection = (option) => {
    const section = createSection(option.type, {
      level: option.level,
      ordered: option.ordered,
    });
    insertSection(section, null);
  };

  const addParagraph = (afterId) => {
    insertSection(createSection("paragraph"), afterId || null);
  };

  const addImagesAfter = async (afterId, files) => {
    const fileList = Array.from(files || []).filter(Boolean);

    if (fileList.length === 0) return;

    const remaining = MAX_IMAGES_PER_POST - totalImageCount;

    if (remaining <= 0) {
      setFormError(MAX_IMAGES_MESSAGE);
      return;
    }

    const accepted = [];

    for (const file of fileList) {
      if (accepted.length >= remaining) break;

      const message = await validateImageFile(file);
      if (message) {
        setFormError(message);
        continue;
      }

      accepted.push(file);
    }

    if (fileList.length > remaining) {
      setFormError(MAX_IMAGES_MESSAGE);
    }

    if (accepted.length === 0) return;

    markDirty();
    const newContent = [];
    accepted.forEach((file) => {
      newContent.push({
        type: "image",
        id: nextId(),
        imgId: nextImgId(),
        url: URL.createObjectURL(file),
        file,
        error: "",
        position: "center",
        caption: "",
      });
      newContent.push(createSection("paragraph"));
    });

    setSections((previous) => {
      const index = previous.findIndex((s) => s.id === afterId);
      if (afterId && index >= 0) {
        return [
          ...previous.slice(0, index + 1),
          ...newContent,
          ...previous.slice(index + 1),
        ];
      }
      return [...previous, ...newContent];
    });
  };

  const replaceImage = async (id, file) => {
    markDirty();
    const message = await validateImageFile(file);
    if (message) {
      updateSection(id, { error: message });
      return;
    }
    updateSection(id, { file, url: URL.createObjectURL(file), error: "" });
  };

  const removeSection = (id) => {
    markDirty();
    setSections((previous) => {
      const index = previous.findIndex((s) => s.id === id);
      if (index < 0) return previous;
      const next = previous.slice();
      const [removed] = next.splice(index, 1);
      // Remove the auto-opened empty paragraph that followed an image.
      const following = next[index];
      if (
        removed?.type === "image" &&
        following &&
        following.type === "paragraph" &&
        !String(following.text || "").trim() &&
        !runsToPlainText(following.runs).trim()
      ) {
        next.splice(index, 1);
      }
      return next;
    });
  };

  const removeImage = (id) => {
    markDirty();
    setSections((previous) => {
      const index = previous.findIndex((s) => s.id === id);
      if (index < 0) return previous;
      const next = previous.slice();
      next.splice(index, 1);
      const following = next[index];
      if (
        following &&
        following.type === "paragraph" &&
        !String(following.text || "").trim() &&
        !runsToPlainText(following.runs).trim()
      ) {
        next.splice(index, 1);
      }
      return next;
    });
  };

  const moveSection = (id, direction) => {
    markDirty();
    setSections((previous) => {
      const index = previous.findIndex((s) => s.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= previous.length) {
        return previous;
      }
      const next = previous.slice();
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const openEmbedEditor = (section) => {
    setEmbedState({
      open: true,
      afterId: null,
      editingId: section.id,
      initialValue: section.url || section.videoId || "",
    });
  };

  const closeEmbed = () => {
    setEmbedState({
      open: false,
      afterId: null,
      editingId: null,
      initialValue: "",
    });
  };

  const handleEmbedSubmit = (parsed) => {
    if (embedState.editingId) {
      updateSection(embedState.editingId, {
        url: parsed.url,
        videoId: parsed.videoId || "",
        provider: parsed.provider,
      });
    } else {
      const section = createSection("video", {
        url: parsed.url,
        videoId: parsed.videoId || "",
        provider: parsed.provider,
      });
      insertSection(section, embedState.afterId);
    }
    closeEmbed();
  };

  const handleHeaderChange = async (e) => {
    markDirty();
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!headerImage && totalImageCount >= MAX_IMAGES_PER_POST) {
      setFormError(MAX_IMAGES_MESSAGE);
      return;
    }

    const message = await validateImageFile(file);
    if (message) {
      setHeaderImage((prev) => ({ file: null, url: prev?.url || "", error: message }));
      return;
    }

    setHeaderImage({ file, url: URL.createObjectURL(file), error: "" });
  };

  const removeHeaderImage = () => {
    markDirty();
    setHeaderImage(null);
  };

  const buildFormData = () => {
    const fd = new FormData();

    fd.append("title", title.trim());
    fd.append("category", category || "Amakuru");
    fd.append("language", articleLanguage);
    fd.append("amakuru_department", isAmakuru ? amakuruDepartment : "");
    fd.append("description", paragraphText.trim().slice(0, 400));

    if (headerImage?.file) {
      fd.append("image", headerImage.file);
    }

    const cleanYoutubeUrls = youtubeUrls
      .map((value) => String(value || "").trim())
      .filter(Boolean);

    cleanYoutubeUrls.forEach((url, index) => {
      fd.append(
        index === 0 ? "youtube_url" : `youtube_url_${index + 1}`,
        url
      );
    });
    if (authorText && authorText.trim()) {
      fd.append("author", authorText.trim());
    }
    if (forcedStatus && String(forcedStatus).trim()) {
      fd.append("status", String(forcedStatus).trim());
    }
    if (!hideStatusField && initial && status && String(status).trim()) {
      fd.append("status", String(status).trim());
    }

    const sendBlocks = [];
    const imageFiles = [];

    sections.forEach((section) => {
      if (["paragraph", "heading", "quote"].includes(section.type)) {
        const runs = normalizeRuns(section.runs);
        const text = (
          runsToPlainText(runs) || String(section.text || "")
        ).trim();

        if (!text) return;

        const block = { type: section.type, text };
        if (runs.length > 0) block.runs = runs;
        if (section.type === "heading") {
          block.level = HEADING_LEVELS.includes(Number(section.level))
            ? Number(section.level)
            : 2;
        }
        sendBlocks.push(block);
        return;
      }

      if (section.type === "list") {
        const items = (Array.isArray(section.items) ? section.items : [])
          .map((item) => {
            const runs = normalizeRuns(item.runs);
            const text = (
              runsToPlainText(runs) || String(item.text || "")
            ).trim();
            if (!text) return null;
            const clean = { text };
            if (runs.length > 0) clean.runs = runs;
            return clean;
          })
          .filter(Boolean);

        if (items.length > 0) {
          sendBlocks.push({
            type: "list",
            ordered: Boolean(section.ordered),
            items,
          });
        }
        return;
      }

      if (section.type === "image") {
        const position = section.position === "header" ? "center" : section.position || "center";
        if (section.file) {
          const index = imageFiles.length;
          imageFiles.push(section.file);
          sendBlocks.push({
            type: "image",
            position,
            caption: section.caption || "",
            alt: `${String(title || "Rubavu Today").slice(0, 80)} photo ${
              index + 1
            }`,
            fileKey: "images",
            uploadIndex: index,
          });
        } else if (section.url && String(section.url).trim()) {
          sendBlocks.push({
            type: "image",
            url: String(section.url).trim(),
            position,
            caption: section.caption || "",
            alt: `${String(title || "Rubavu Today").slice(0, 80)} photo`,
          });
        }
        return;
      }

      if (section.type === "video") {
        const url = String(section.url || "").trim();
        const videoId = String(section.videoId || "").trim();
        if (!url && !videoId) return;
        const block = {
          type: "video",
          url: url || `https://www.youtube.com/watch?v=${videoId}`,
          provider: section.provider || (videoId ? "youtube" : "file"),
        };
        if (videoId) block.videoId = videoId;
        if (section.caption && String(section.caption).trim()) {
          block.caption = String(section.caption).trim();
        }
        sendBlocks.push(block);
        return;
      }

      if (section.type === "divider") {
        sendBlocks.push({ type: "divider" });
      }
    });

    imageFiles.forEach((file) => fd.append("images", file));

    if (sendBlocks.length > 0) {
      fd.append("content_blocks", JSON.stringify(sendBlocks));
    }

    return fd;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!normalizeArticleLanguage(articleLanguage, null)) {
      setFormError("Select an article language before submitting.");
      return;
    }
    if (!title.trim()) {
      setFormError("Enter an article title before submitting.");
      return;
    }
    if (title.trim().length > ARTICLE_TITLE_MAX_LENGTH) {
      setFormError(TITLE_TOO_LONG_MESSAGE);
      return;
    }
    if (!paragraphText.trim()) {
      setFormError("Enter the article body before submitting.");
      return;
    }
    if (isAmakuru && !amakuruDepartment) {
      setFormError("Select a news department before submitting.");
      return;
    }
    if (headerImage?.error) {
      setFormError(headerImage.error);
      return;
    }
    if (hasInvalidYoutubeUrl) {
      setFormError(INVALID_YOUTUBE_MESSAGE);
      return;
    }

    setFormError("");
    dirtyRef.current = false;
    onSubmit(buildFormData());
  };

  const handleDraft = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!normalizeArticleLanguage(articleLanguage, null)) {
      setFormError("Select an article language before saving the draft.");
      return;
    }
    if (!title.trim()) {
      setFormError("Enter an article title before saving the draft.");
      return;
    }
    if (title.trim().length > ARTICLE_TITLE_MAX_LENGTH) {
      setFormError(TITLE_TOO_LONG_MESSAGE);
      return;
    }
    if (headerImage?.error) {
      setFormError(headerImage.error);
      return;
    }
    if (hasInvalidYoutubeUrl) {
      setFormError(INVALID_YOUTUBE_MESSAGE);
      return;
    }

    setFormError("");
    dirtyRef.current = false;
    onDraft(buildFormData());
  };

  const previewBlocks = sections
    .filter(sectionHasContent)
    .map((section) => {
      if (["paragraph", "heading", "quote"].includes(section.type)) {
        return {
          type: section.type,
          level: section.level,
          runs: section.runs,
          text: section.text,
        };
      }

      if (section.type === "list") {
        return {
          type: "list",
          ordered: section.ordered,
          items: section.items
            .filter((item) =>
              (runsToPlainText(item.runs) || String(item.text || "")).trim()
            )
            .map((item) => ({
              runs: item.runs,
              text: item.text,
            })),
        };
      }

      if (section.type === "image") {
        return {
          type: "image",
          url: previewUrl(section),
          position: section.position || "center",
          caption: section.caption || "",
        };
      }

      if (section.type === "video") {
        return {
          type: "video",
          url: section.url,
          videoId: section.videoId,
          provider: section.provider,
          caption: section.caption,
        };
      }

      if (section.type === "divider") {
        return { type: "divider" };
      }

      return null;
    })
    .filter(Boolean);

  return (
    <div>
      <form onSubmit={handleSubmit} className="space-y-6">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3">
            <p className="text-xs font-medium text-red-600">
              <LinkifiedMessage message={formError} />
            </p>
          </div>
        )}

        {initial && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <p className="text-xs font-medium text-emerald-700">
              You are editing an existing article. Update its text, add or remove content, and keep any remaining images. You do not need to recreate the article.
            </p>
          </div>
        )}

        {extraFields}

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
              Article title
            </label>
            <span
              className={`shrink-0 text-[10px] font-bold ${
                title.length >= ARTICLE_TITLE_MAX_LENGTH
                  ? "text-amber-600"
                  : "text-slate-400"
              }`}
            >
              {title.length}/{ARTICLE_TITLE_MAX_LENGTH}
            </span>
          </div>
          <input
            type="text"
            value={title}
            maxLength={ARTICLE_TITLE_MAX_LENGTH}
            onChange={(e) => {
              setTitle(e.target.value.slice(0, ARTICLE_TITLE_MAX_LENGTH));
              markDirty();
            }}
            required
            placeholder="Enter an engaging title..."
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                markDirty();
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {categoryList.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {cat.icon ? `${cat.icon} ` : ""}
                  {translateCategory(cat.name, "en")}
                </option>
              ))}
            </select>
          </div>

          {isAmakuru && (
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                News department <span className="text-red-600">*</span>
              </label>
              <select
                value={amakuruDepartment}
                required={isAmakuru}
                onChange={(e) => {
                  setAmakuruDepartment(e.target.value);
                  markDirty();
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Select a department</option>
                {AMAKURU_DEPARTMENTS.map((department) => (
                  <option key={department.slug} value={department.name}>
                    {translateAmakuruDepartment(department.name, "en")}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="sm:col-span-2">
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                YouTube links
                <span className="ml-1 font-normal normal-case text-slate-400">
                  Optional
                </span>
              </label>
              <span className="shrink-0 text-[10px] font-bold text-slate-400">
                {youtubeUrls.filter((value) => String(value || "").trim()).length}/{MAX_YOUTUBE_LINKS}
              </span>
            </div>

            <div className="space-y-2">
              {youtubeUrls.map((value, index) => {
                const trimmed = String(value || "").trim();
                const videoId = extractYouTubeVideoId(value);
                const invalid = Boolean(trimmed) && !videoId;
                const thumbnail = videoId ? getYouTubeThumbnail(value) : null;

                return (
                  <div
                    key={`youtube-${index}`}
                    className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-2"
                  >
                    {thumbnail && (
                      <img
                        src={thumbnail}
                        alt="YouTube thumbnail"
                        className="h-12 w-20 shrink-0 rounded-lg object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <input
                        type="url"
                        value={value}
                        onChange={(e) => setYoutubeUrlAt(index, e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 ${
                          invalid
                            ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                            : "border-slate-300 focus:border-blue-500 focus:ring-blue-100"
                        }`}
                      />
                      {invalid && (
                        <p className="mt-1 text-[10px] font-semibold text-red-600">
                          Invalid YouTube URL.
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeYoutubeUrlAt(index)}
                      aria-label="Remove YouTube URL"
                      className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            {youtubeUrls.length < MAX_YOUTUBE_LINKS && (
              <button
                type="button"
                onClick={addYoutubeUrl}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add YouTube URL ({youtubeUrls.length}/{MAX_YOUTUBE_LINKS})
              </button>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="article-language"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700"
          >
            Article language
          </label>
          <select
            id="article-language"
            required
            value={articleLanguage}
            disabled={!canChangeArticleLanguage}
            onChange={(event) => {
              setArticleLanguage(
                normalizeArticleLanguage(
                  event.target.value,
                  DEFAULT_ARTICLE_LANGUAGE
                )
              );
              markDirty();
            }}
            className={`w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-64 ${
              canChangeArticleLanguage ? "" : "cursor-not-allowed opacity-70"
            }`}
          >
            {ARTICLE_LANGUAGES.map((code) => (
              <option key={code} value={code}>
                {code.toUpperCase()} - {ARTICLE_LANGUAGE_LABELS[code]}
              </option>
            ))}
          </select>
          {!canChangeArticleLanguage && (
            <p className="mt-1.5 text-xs text-slate-500">
              Only an Admin or Chief Editor can change the language of an existing post.
            </p>
          )}
        </div>

        {!hideStatusField && initial && (
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Status
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  markDirty();
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-56"
              >
                <option value="">No change</option>
                <option value="approved">Approved</option>
                <option value="pending">Pending review</option>
                <option value="rejected">Rejected</option>
              </select>
              <p className="text-[10px] font-medium text-slate-400">
                Available options depend on your permissions and the current review workflow.
              </p>
            </div>
          </div>
        )}

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
              Header image
              <span className="ml-1 font-normal normal-case text-slate-400">
                Image 1 — displayed below the title (optional)
              </span>
            </label>
            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
              {totalImageCount}/{MAX_IMAGES_PER_POST}
            </span>
          </div>
          <p className="mb-2 text-[10px] font-medium text-slate-400">
            <LinkifiedMessage message={IMAGE_SIZE_MESSAGE} />
          </p>

          {headerImage ? (
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <img
                src={headerImageUrl(headerImage)}
                alt="Article header"
                className="block h-56 w-full object-cover sm:h-64"
              />
              {headerImage.error && (
                <div className="bg-red-50 px-4 py-2">
                  <p className="text-xs font-semibold text-red-600">
                    <LinkifiedMessage message={headerImage.error} />
                  </p>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-2.5">
                <span className="text-[10px] font-medium text-slate-500">
                  Header image
                </span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50">
                    <ImageIcon className="h-3.5 w-3.5" />
                    Change
                    <input
                      ref={headerInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={handleHeaderChange}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={removeHeaderImage}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (!canAddAnotherImage) {
                  setFormError(MAX_IMAGES_MESSAGE);
                  return;
                }
                headerInputRef.current?.click();
              }}
              aria-disabled={!canAddAnotherImage}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-sm font-semibold transition ${
                canAddAnotherImage
                  ? "border-slate-300 bg-slate-50 text-slate-500 hover:border-blue-400 hover:bg-blue-50/40 hover:text-blue-600"
                  : "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
              }`}
            >
              <ImagePlus className="h-5 w-5" />
              Add a header image
              <input
                ref={headerInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={!canAddAnotherImage}
                className="hidden"
                onChange={handleHeaderChange}
              />
            </button>
          )}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
              Article body
            </label>
            <span className="text-[10px] font-medium text-slate-400">
              Images {totalImageCount}/{MAX_IMAGES_PER_POST} ·{" "}
              <LinkifiedMessage message={IMAGE_SIZE_MESSAGE} />
            </span>
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-2">
            <span className="px-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
              Add:
            </span>
            {INSERT_OPTIONS.map((option) => (
              <button
                key={`${option.type}-${option.label}`}
                type="button"
                onClick={() => addTextSection(option)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {sections.map((section, index, list) => (
              <div
                key={section.id}
                className="group rounded-2xl border border-slate-200 bg-white p-3 transition focus-within:border-blue-400"
              >
                {["paragraph", "heading", "quote"].includes(section.type) && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {section.type === "paragraph"
                          ? `Paragraph ${index + 1}`
                          : section.type === "heading"
                          ? `Heading H${section.level || 2}`
                          : "Quote"}
                      </span>
                      <div className="flex items-center gap-1">
                        {section.type === "heading" && (
                          <select
                            value={section.level || 2}
                            onChange={(e) =>
                              updateSection(section.id, {
                                level: Number(e.target.value),
                              })
                            }
                            className="rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-[10px] font-bold text-slate-600 outline-none"
                          >
                            <option value={2}>H2</option>
                            <option value={3}>H3</option>
                            <option value={4}>H4</option>
                          </select>
                        )}
                        <button
                          type="button"
                          onClick={() => moveSection(section.id, -1)}
                          disabled={index === 0}
                          aria-label="Move up"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(section.id, 1)}
                          disabled={index === list.length - 1}
                          aria-label="Move down"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSection(section.id)}
                          aria-label="Delete block"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <RichTextEditor
                      value={section.runs}
                      fallbackText={section.text}
                      seedKey={section.id}
                      autoFocus={focusSectionId === section.id}
                      onChange={(runs, text) =>
                        updateSection(section.id, { runs, text })
                      }
                      onEnter={() => addParagraph(section.id)}
                      ariaLabel={
                        section.type === "heading"
                          ? "Heading text"
                          : section.type === "quote"
                          ? "Quote text"
                          : "Paragraph text"
                      }
                      contentClassName={
                        section.type === "heading"
                          ? section.level === 2
                            ? "text-lg font-bold sm:text-xl"
                            : section.level === 3
                            ? "text-base font-bold sm:text-lg"
                            : "text-sm font-bold sm:text-base"
                          : section.type === "quote"
                          ? "border-l-4 border-red-500 bg-red-50/40 italic"
                          : ""
                      }
                      placeholder={
                        section.type === "heading"
                          ? "Enter a section heading..."
                          : section.type === "quote"
                          ? "Enter a quote..."
                          : "Enter a paragraph..."
                      }
                    />

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <label
                          onClick={(e) => {
                            if (!canAddAnotherImage) {
                              e.preventDefault();
                              setFormError(MAX_IMAGES_MESSAGE);
                            }
                          }}
                          aria-disabled={!canAddAnotherImage}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                            canAddAnotherImage
                              ? "border-blue-200 bg-blue-50 text-blue-700 hover:border-blue-300 hover:bg-blue-100"
                              : "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                          }`}
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                          Image
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            multiple
                            disabled={!canAddAnotherImage}
                            className="hidden"
                            onChange={(e) => {
                              const files = Array.from(e.target.files || []);
                              if (files.length > 0) {
                                addImagesAfter(section.id, files);
                              }
                              e.target.value = "";
                            }}
                          />
                        </label>

                      </div>
                    </div>
                  </div>
                )}

                {section.type === "list" && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        List {section.ordered ? "1,2,3" : "•"}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateSection(section.id, {
                              ordered: !section.ordered,
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600 outline-none hover:bg-slate-50"
                        >
                          {section.ordered ? "1,2,3" : "•,•,•"}
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(section.id, -1)}
                          disabled={index === 0}
                          aria-label="Move up"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(section.id, 1)}
                          disabled={index === list.length - 1}
                          aria-label="Move down"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSection(section.id)}
                          aria-label="Delete list"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <RichTextListEditor
                      items={section.items}
                      ordered={section.ordered}
                      seedKey={section.id}
                      autoFocus={focusSectionId === section.id}
                      onChange={(items) =>
                        updateSection(section.id, { items })
                      }
                    />

                  </div>
                )}

                {section.type === "image" && (
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
                    <div className="flex items-center gap-3 sm:flex-1">
                      <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                        <img
                          src={previewUrl(section)}
                          alt={`Uploaded ${index + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50">
                            <ImageIcon className="h-3 w-3" />
                            Change
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) replaceImage(section.id, file);
                                e.target.value = "";
                              }}
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm("Remove this image from the article?")) {
                                removeImage(section.id);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 transition hover:bg-red-100"
                          >
                            <Trash2 className="h-3 w-3" />
                            Remove
                          </button>
                        </div>

                        <select
                          value={section.position || "center"}
                          onChange={(e) =>
                            updateSection(section.id, {
                              position: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 outline-none focus:border-blue-400"
                        >
                          <option value="center">Center</option>
                          <option value="full">Full width</option>
                          <option value="left">Left</option>
                          <option value="right">Right</option>
                          <option value="inline">Inline</option>
                          <option value="gallery">Gallery</option>
                        </select>

                        <input
                          type="text"
                          value={section.caption || ""}
                          onChange={(e) =>
                            updateSection(section.id, {
                              caption: e.target.value,
                            })
                          }
                          placeholder="Image caption"
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 outline-none focus:border-blue-400 focus:bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-1 sm:flex-col">
                      <button
                        type="button"
                        onClick={() => moveSection(section.id, -1)}
                        disabled={index === 0}
                        aria-label="Move photo up"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(section.id, 1)}
                        disabled={index === list.length - 1}
                        aria-label="Move photo down"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                {section.type === "video" && (
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        <Video className="h-3.5 w-3.5" />
                        {section.provider === "youtube"
                          ? "YouTube Embed"
                          : "Video Embed"}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEmbedEditor(section)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(section.id, -1)}
                          disabled={index === 0}
                          aria-label="Move video up"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(section.id, 1)}
                          disabled={index === list.length - 1}
                          aria-label="Move video down"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSection(section.id)}
                          aria-label="Delete video"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                      {videoEmbedUrl(section) ? (
                        <div className="relative aspect-video w-full">
                          <iframe
                            src={videoEmbedUrl(section)}
                            title="Embedded video"
                            className="absolute inset-0 h-full w-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                            loading="lazy"
                          />
                        </div>
                      ) : section.url ? (
                        <video
                          src={section.url}
                          controls
                          preload="metadata"
                          className="aspect-video w-full bg-black"
                        />
                      ) : null}
                    </div>

                    <input
                      type="text"
                      value={section.caption || ""}
                      onChange={(e) =>
                        updateSection(section.id, { caption: e.target.value })
                      }
                      placeholder="Video caption (optional)"
                      className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 outline-none focus:border-blue-400 focus:bg-white"
                    />
                  </div>
                )}

                {section.type === "divider" && (
                  <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-slate-200" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Divider
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveSection(section.id, -1)}
                        disabled={index === 0}
                        aria-label="Move divider up"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(section.id, 1)}
                        disabled={index === list.length - 1}
                        aria-label="Move divider down"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSection(section.id)}
                        aria-label="Delete divider"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {section.error && (
                  <div className="mt-2 rounded-lg bg-red-50 px-3 py-2">
                    <p className="text-[11px] font-semibold text-red-600">
                      <LinkifiedMessage message={section.error} />
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              sections.length === 0
                ? addParagraph(null)
                : addParagraph(sections[sections.length - 1].id)
            }
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add paragraph
          </button>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleCancel}
            disabled={saving}
            className="w-full rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
          >
            Cancel
          </button>

          {draftLabel && onDraft && (
            <button
              type="button"
              onClick={handleDraft}
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 sm:w-auto"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <Plus className="h-4 w-4" />
              {draftLabel}
            </button>
          )}

          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-600 bg-white px-6 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50 sm:w-auto"
          >
            <Eye className="h-4 w-4" />
            Preview Article
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <ImageIcon className="h-4 w-4" />
            {submitLabel}
          </button>
        </div>
      </form>

      <ArticlePreview
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={title}
        category={category}
        description={paragraphText.trim().slice(0, 400)}
        hero={headerImageUrl(headerImage) || null}
        blocks={previewBlocks}
        author={authorText}
        dateLabel={new Date().toLocaleDateString()}
        youtubeUrls={youtubeUrls}
      />

      <EmbedMediaDialog
        open={embedState.open}
        initialValue={embedState.initialValue}
        onClose={closeEmbed}
        onSubmit={handleEmbedSubmit}
      />
    </div>
  );
};

export default ArticleEditor;
