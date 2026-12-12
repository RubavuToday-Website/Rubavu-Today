import React, { useCallback, useEffect, useRef } from "react";
import {
  isCaretAtEnd,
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

const RichTextEditor = ({
  value = [],
  fallbackText = "",
  seedKey = "rich",
  placeholder = "",
  contentClassName = "",
  onChange = () => {},
  onEnter = null,
  autoFocus = false,
  ariaLabel = "Rich text",
  showToolbar = true,
}) => {
  const ref = useRef(null);
  const seedRef = useRef(null);
  const valueRef = useRef(value);
  const fallbackRef = useRef(fallbackText);

  valueRef.current = value;
  fallbackRef.current = fallbackText;

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (seedRef.current === seedKey) return;

    const html = runsToHtml(valueRef.current, fallbackRef.current);
    seedRef.current = seedKey;
    if (element.innerHTML !== html) {
      element.innerHTML = html;
    }
  }, [seedKey]);

  useEffect(() => {
    if (!autoFocus || !ref.current) return;
    ref.current.focus();
    placeCaretAtEnd(ref.current);
  }, [autoFocus, seedKey]);

  const emit = useCallback(() => {
    if (!ref.current) return;
    const runs = serializeRunsFromNode(ref.current);
    onChange(runs, runsToPlainText(runs));
  }, [onChange]);

  const exec = useCallback(
    (command, argument = null) => {
      if (!ref.current) return;
      ref.current.focus();
      try {
        document.execCommand(command, false, argument);
      } catch {
        return;
      }
      emit();
    },
    [emit]
  );

  const handleLink = () => {
    if (!ref.current) return;
    ref.current.focus();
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
      window.alert("URL ntiyemewe. Koresha https://, http://, mailto: cyangwa /inzira.");
      return;
    }

    try {
      document.execCommand("createLink", false, href);
    } catch {
      return;
    }

    ref.current.querySelectorAll("a").forEach((anchor) => {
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

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isCaretAtEnd(ref.current) && onEnter) {
        emit();
        onEnter();
        return;
      }
      exec("insertLineBreak");
      return;
    }

    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      const key = e.key.toLowerCase();
      if (key === "b") {
        e.preventDefault();
        exec("bold");
      } else if (key === "i") {
        e.preventDefault();
        exec("italic");
      } else if (key === "u") {
        e.preventDefault();
        exec("underline");
      }
    }
  };

  return (
    <div className="rt-editor">
      {showToolbar && (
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
      )}

      <div
        ref={ref}
        role="textbox"
        aria-label={ariaLabel}
        aria-multiline="true"
        contentEditable
        suppressContentEditableWarning
        spellCheck
        data-placeholder={placeholder}
        onInput={emit}
        onBlur={emit}
        onPaste={handlePaste}
        onKeyDown={handleKeyDown}
        onDrop={(e) => e.preventDefault()}
        className={`rt-editable w-full whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-7 text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 ${contentClassName}`}
      />
    </div>
  );
};

export default RichTextEditor;
