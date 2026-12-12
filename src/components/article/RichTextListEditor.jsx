import React, { useCallback, useEffect, useRef } from "react";
import {
  placeCaretAtEnd,
  runsToHtml,
  runsToPlainText,
  sanitizeHref,
  serializeRunsFromNode,
} from "../../utils/richText";

const ToolbarButton = ({ label, title, onClick, className = "" }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    className={`flex h-7 min-w-[28px] items-center justify-center rounded-md border border-slate-200 bg-white px-1.5 text-[11px] font-bold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 ${className}`}
  >
    {label}
  </button>
);

const buildItemsHtml = (items) => {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) return "<li><br></li>";
  return list
    .map((item) => `<li>${runsToHtml(item?.runs, item?.text || "")}</li>`)
    .join("");
};

const RichTextListEditor = ({
  items = [],
  ordered = false,
  seedKey = "list",
  onChange = () => {},
  autoFocus = false,
  ariaLabel = "List",
}) => {
  const ref = useRef(null);
  const seedRef = useRef(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const getElement = useCallback(
    () => (ordered ? ref.current?.querySelector("ol,ul") : ref.current?.querySelector("ul,ol")),
    [ordered]
  );

  const emit = useCallback(() => {
    const element = getElement();
    if (!element) return;

    const nextItems = Array.from(element.children)
      .filter((child) => child.tagName === "LI")
      .map((child) => {
        const runs = serializeRunsFromNode(child);
        return { runs, text: runsToPlainText(runs) };
      })
      .filter((item) => item.text.trim() || (item.runs && item.runs.length));

    onChange(nextItems);
  }, [getElement, onChange]);

  useEffect(() => {
    const element = getElement();
    if (!element) return;
    const renderKey = `${seedKey}:${ordered ? "ol" : "ul"}`;
    if (seedRef.current === renderKey) return;
    const html = buildItemsHtml(itemsRef.current);
    seedRef.current = renderKey;
    if (element.innerHTML !== html) {
      element.innerHTML = html;
    }
  }, [seedKey, ordered, getElement]);

  useEffect(() => {
    if (!autoFocus) return;
    const element = getElement();
    if (!element) return;
    element.focus();
    placeCaretAtEnd(element);
  }, [autoFocus, seedKey, getElement]);

  const exec = (command, argument = null) => {
    const element = getElement();
    if (!element) return;
    element.focus();
    try {
      document.execCommand(command, false, argument);
    } catch {
      return;
    }
    emit();
  };

  const handleLink = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      window.alert("Banza ushyireho amagambo hanyuma ukore link.");
      return;
    }

    const input = window.prompt(
      "Shyiramo URL ya link (https://... cyangwa /relative)",
      "https://"
    );
    if (input === null) return;

    const href = sanitizeHref(input);
    if (!href) {
      window.alert("URL ntiyemewe.");
      return;
    }

    try {
      document.execCommand("createLink", false, href);
    } catch {
      return;
    }

    getElement()
      ?.querySelectorAll("a")
      .forEach((anchor) => {
        anchor.setAttribute("target", "_blank");
        anchor.setAttribute("rel", "noopener noreferrer nofollow");
      });
    emit();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData?.getData("text/plain") || "";
    if (!text) return;
    try {
      document.execCommand("insertText", false, text);
    } catch {
      return;
    }
    emit();
  };

  const listProps = {
    contentEditable: true,
    suppressContentEditableWarning: true,
    spellCheck: true,
    onInput: emit,
    onBlur: emit,
    onPaste: handlePaste,
    onDrop: (e) => e.preventDefault(),
    role: "textbox",
    "aria-label": ariaLabel,
    "aria-multiline": "true",
    className:
      "rt-editable min-h-[2.5rem] w-full list-outside space-y-1 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm leading-7 text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 " +
      (ordered ? "list-decimal" : "list-disc"),
  };

  return (
    <div className="rt-editor" ref={ref}>
      <div className="mb-1.5 flex flex-wrap items-center gap-1">
        <ToolbarButton
          label="B"
          title="Bold (Ctrl+B)"
          onClick={() => exec("bold")}
          className="font-black"
        />
        <ToolbarButton
          label="I"
          title="Italic (Ctrl+I)"
          onClick={() => exec("italic")}
          className="italic"
        />
        <ToolbarButton
          label="U"
          title="Underline (Ctrl+U)"
          onClick={() => exec("underline")}
          className="underline"
        />
        <span className="mx-0.5 h-4 w-px bg-slate-200" />
        <ToolbarButton label="Link" title="Insert link" onClick={handleLink} />
        <ToolbarButton
          label="Unlink"
          title="Remove link"
          onClick={() => exec("unlink")}
        />
        <ToolbarButton
          label="Clear"
          title="Clear formatting"
          onClick={() => {
            exec("removeFormat");
            exec("unlink");
          }}
        />
      </div>

      {ordered ? <ol {...listProps} /> : <ul {...listProps} />}
    </div>
  );
};

export default RichTextListEditor;
