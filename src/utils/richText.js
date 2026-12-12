const DANGEROUS_PROTOCOL = /^(javascript|data|vbscript|file):/i;
const SAFE_PROTOCOL = /^(https?:\/\/|mailto:|tel:)/i;

export function sanitizeHref(value) {
  const href = String(value || "").trim();
  if (!href) return "";
  if (DANGEROUS_PROTOCOL.test(href)) return "";
  if (SAFE_PROTOCOL.test(href)) return href;
  if (href.startsWith("/") || href.startsWith("#")) return href;
  return "";
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function normalizeRuns(runs) {
  if (!Array.isArray(runs)) return [];
  const result = [];
  runs.forEach((run) => {
    if (!run || typeof run !== "object") return;
    const text = String(run.text ?? "");
    if (!text) return;
    const next = { text };
    if (run.bold) next.bold = true;
    if (run.italic) next.italic = true;
    if (run.underline) next.underline = true;
    const href = sanitizeHref(run.href);
    if (href) next.href = href;
    result.push(next);
  });
  return result;
}

export function runsToPlainText(runs) {
  if (!Array.isArray(runs)) return "";
  return runs.map((run) => String(run?.text ?? "")).join("");
}

export function runsToHtml(runs, fallbackText = "") {
  const list = normalizeRuns(runs);
  if (list.length === 0) {
    return escapeHtml(fallbackText).replace(/\n/g, "<br>");
  }

  return list
    .map((run) => {
      let html = escapeHtml(run.text).replace(/\n/g, "<br>");
      if (!html) return "";
      if (run.bold) html = `<strong>${html}</strong>`;
      if (run.italic) html = `<em>${html}</em>`;
      if (run.underline) html = `<u>${html}</u>`;
      if (run.href) {
        html = `<a href="${escapeHtml(run.href)}" target="_blank" rel="noopener noreferrer nofollow">${html}</a>`;
      }
      return html;
    })
    .join("");
}

function sameMarks(a, b) {
  return (
    Boolean(a.bold) === Boolean(b.bold) &&
    Boolean(a.italic) === Boolean(b.italic) &&
    Boolean(a.underline) === Boolean(b.underline) &&
    (a.href || "") === (b.href || "")
  );
}

const BLOCK_TAGS = new Set([
  "div",
  "p",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "blockquote",
  "pre",
]);

export function serializeRunsFromNode(root) {
  if (!root) return [];
  const runs = [];

  const push = (text, marks) => {
    if (!text) return;
    const last = runs[runs.length - 1];
    if (last && sameMarks(last, marks)) {
      last.text += text;
      return;
    }
    const run = { text };
    if (marks.bold) run.bold = true;
    if (marks.italic) run.italic = true;
    if (marks.underline) run.underline = true;
    if (marks.href) run.href = marks.href;
    runs.push(run);
  };

  const walk = (node, marks) => {
    if (!node) return;

    if (node.nodeType === 3) {
      push(node.nodeValue, marks);
      return;
    }

    if (node.nodeType !== 1) return;

    const tag = node.tagName.toLowerCase();
    if (tag === "script" || tag === "style") return;

    if (tag === "br") {
      push("\n", marks);
      return;
    }

    const next = { ...marks };

    if (tag === "strong" || tag === "b") next.bold = true;
    if (tag === "em" || tag === "i") next.italic = true;
    if (tag === "u") next.underline = true;

    if (tag === "a") {
      const href = sanitizeHref(node.getAttribute("href"));
      if (href) next.href = href;
    }

    if (BLOCK_TAGS.has(tag) && runs.length > 0) {
      const last = runs[runs.length - 1];
      if (last && !last.text.endsWith("\n")) {
        push("\n", marks);
      }
    }

    Array.from(node.childNodes || []).forEach((child) => walk(child, next));
  };

  walk(root, {});

  while (runs.length > 0 && runs[0].text === "\n") {
    runs.shift();
  }
  while (runs.length > 0 && runs[runs.length - 1].text === "\n") {
    runs.pop();
  }

  return runs.filter((run) => run.text !== "");
}

export function isCaretAtEnd(element) {
  if (!element) return false;
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return false;
  if (!selection.isCollapsed) return false;

  const range = selection.getRangeAt(0).cloneRange();
  if (!element.contains(range.endContainer)) return false;

  range.setStart(range.endContainer, range.endOffset);
  range.setEnd(element, element.childNodes.length);
  return range.toString().length === 0;
}

export function placeCaretAtEnd(element) {
  if (!element) return;
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

export function blockToPlainText(block) {
  if (!block || typeof block !== "object") return "";
  if (block.type === "list") {
    return (Array.isArray(block.items) ? block.items : [])
      .map((item) => runsToPlainText(item?.runs) || String(item?.text || ""))
      .filter(Boolean)
      .join(" ");
  }
  return runsToPlainText(block.runs) || String(block.text || "");
}

export function sectionsToPlainText(sections) {
  if (!Array.isArray(sections)) return "";
  return sections
    .filter((section) =>
      ["paragraph", "heading", "quote", "list"].includes(section?.type)
    )
    .map((section) => blockToPlainText(section))
    .filter(Boolean)
    .join(" ");
}
