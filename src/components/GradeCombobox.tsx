"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { GRADE_MAP, normalizeLetterGrade, UNM_GRADE_CONVERSIONS } from "@/lib/curriculum";

interface GradeComboboxProps {
  value: string;
  onChange: (letter: string) => void;
  ariaLabel?: string;
  placeholder?: string;
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  openUp: boolean;
}

/**
 * Input nilai huruf UNM 12 tingkat yang mendukung dua cara sekaligus:
 * pilih langsung dari dropdown atau ketik langsung (A, A-, B+, dst.).
 */
export function GradeCombobox({
  value,
  onChange,
  ariaLabel,
  placeholder = "Pilih / ketik",
}: GradeComboboxProps) {
  const [draftText, setDraftText] = useState(value);
  const [isFocused, setIsFocused] = useState(false);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isFocused) {
      setDraftText(value);
    }
  }, [value, isFocused]);

  function computePosition() {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estimatedMenuHeight = 250;
    const openUp = rect.bottom + estimatedMenuHeight > window.innerHeight && rect.top > estimatedMenuHeight;
    setMenuPos({
      top: openUp ? rect.top - 4 : rect.bottom + 4,
      left: rect.left,
      width: Math.max(rect.width, 120),
      openUp,
    });
  }

  useLayoutEffect(() => {
    if (!open) return;
    computePosition();

    function handleOutsideMouseDown(e: MouseEvent) {
      const target = e.target as Node;
      if (wrapRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    }

    function handleViewportChange(e: Event) {
      if (e.type === "scroll" && menuRef.current?.contains(e.target as Node)) {
        return;
      }
      setOpen(false);
    }

    document.addEventListener("mousedown", handleOutsideMouseDown);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);
    return () => {
      document.removeEventListener("mousedown", handleOutsideMouseDown);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [open]);

  function handleTextChange(raw: string) {
    const cleaned = raw.toUpperCase().replace(/\s+/g, "");
    if (cleaned.length > 2) return;
    setDraftText(cleaned);

    if (cleaned === "") {
      onChange("");
      return;
    }

    const matched = normalizeLetterGrade(cleaned);
    if (matched) {
      onChange(matched.letter);
    } else {
      onChange("");
    }
  }

  function commitBlur() {
    setIsFocused(false);
    const trimmed = draftText.trim();
    if (!trimmed) {
      setDraftText("");
      onChange("");
      return;
    }
    const matched = normalizeLetterGrade(trimmed);
    if (matched) {
      setDraftText(matched.letter);
      onChange(matched.letter);
    } else {
      setDraftText("");
      onChange("");
    }
  }

  function pickOption(letter: string) {
    setDraftText(letter);
    onChange(letter);
    setOpen(false);
  }

  const trimmedDraft = draftText.trim();
  const isInvalid = trimmedDraft !== "" && !GRADE_MAP[trimmedDraft];

  return (
    <div ref={wrapRef} className={`grade-combo ${isInvalid ? "is-invalid" : ""}`}>
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        aria-label={ariaLabel}
        value={draftText}
        placeholder={placeholder}
        maxLength={2}
        autoComplete="off"
        spellCheck={false}
        onFocus={(e) => {
          setIsFocused(true);
          e.currentTarget.select();
          setOpen(true);
        }}
        onClick={() => {
          if (!open) setOpen(true);
        }}
        onBlur={() => {
          commitBlur();
          setOpen(false);
        }}
        onChange={(e) => {
          handleTextChange(e.target.value);
          if (!open) setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" || e.key === "Tab") {
            setOpen(false);
          } else if (e.key === "Enter") {
            e.preventDefault();
            const matched = normalizeLetterGrade(draftText);
            if (matched) {
              setDraftText(matched.letter);
              onChange(matched.letter);
            }
            setOpen(false);
          } else if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      />

      <button
        type="button"
        tabIndex={-1}
        aria-label={`Pilih dari daftar ${ariaLabel || "nilai huruf"}`}
        className="grade-combo-toggle"
        onMouseDown={(e) => {
          e.preventDefault();
          if (open) {
            setOpen(false);
          } else {
            inputRef.current?.focus();
            setOpen(true);
          }
        }}
      >
        <ChevronDown size={15} />
      </button>

      {mounted &&
        open &&
        menuPos &&
        createPortal(
          <div
            ref={menuRef}
            className="grade-combo-menu"
            role="listbox"
            style={{
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              transform: menuPos.openUp ? "translateY(-100%)" : undefined,
            }}
          >
            {UNM_GRADE_CONVERSIONS.map((item) => {
              const active = value === item.letter;
              return (
                <button
                  key={item.letter}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`grade-combo-item ${active ? "is-active" : ""}`}
                  onMouseDown={(e) => {
                    e.preventDefault();
                  }}
                  onClick={() => pickOption(item.letter)}
                >
                  <span>{item.letter}</span>
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}
