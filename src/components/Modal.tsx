"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

type Props = {
  titleId: string;
  onClose: () => void;
  children: React.ReactNode;
  width?: "sm" | "lg";
};

// Rendered into <body> through a portal. Inside the sticky, blurred header a
// fixed element is positioned against the header instead of the screen, which
// is what cut the sign-in box off at the top.
export function Modal({ titleId, onClose, children, width = "sm" }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="animate-fade-in fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`animate-fade-up relative my-8 w-full rounded-2xl border border-border bg-surface p-6 shadow-2xl ${width === "lg" ? "max-w-lg" : "max-w-sm"}`}>
        <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 rounded-md p-1 text-muted hover:bg-surface-2 hover:text-foreground">
          <X size={18} />
        </button>
        {children}
      </div>
    </div>,
    document.body,
  );
}
