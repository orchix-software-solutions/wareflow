"use client";

import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ZoomIn, ZoomOut, Maximize, RotateCcw, ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ImagePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Image source URL. When empty/null a placeholder is shown instead. */
  src?: string | null;
  /** Accessible alt text / caption for the image. */
  alt?: string;
  /** Optional title shown in the top bar. */
  title?: string;
}

const MIN_SCALE = 0.25;
const MAX_SCALE = 5;
const STEP = 0.25;

const clamp = (value: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));

/**
 * Reusable full-screen image lightbox with a dark backdrop and zoom controls.
 * Generic — works for product images, supplier docs, logos, branding assets, etc.
 */
export function ImagePreviewDialog({
  open,
  onOpenChange,
  src,
  alt = "Image preview",
  title,
}: ImagePreviewDialogProps) {
  const [scale, setScale] = useState(1);

  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  const zoomIn = useCallback(() => setScale((s) => clamp(s + STEP)), []);
  const zoomOut = useCallback(() => setScale((s) => clamp(s - STEP)), []);
  const reset = useCallback(() => setScale(1), []);

  // Reset zoom whenever the dialog opens or the image changes.
  useEffect(() => {
    if (open) setScale(1);
  }, [open, src]);

  // Lock body scroll while open.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Keyboard shortcuts: ESC to close, +/- to zoom, 0 to reset.
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "+" || e.key === "=") zoomIn();
      else if (e.key === "-") zoomOut();
      else if (e.key === "0") reset();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, close, zoomIn, zoomOut, reset]);

  const hasImage = Boolean(src);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="image-preview"
          role="dialog"
          aria-modal="true"
          aria-label={title ?? alt}
          className="fixed inset-0 z-[60] flex flex-col"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          {/* Dark backdrop — clicking it closes the dialog */}
          <div className="absolute inset-0 bg-black/80" aria-hidden="true" onClick={close} />

          {/* Top bar: title + close */}
          <div className="pointer-events-none relative z-10 flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <p className="pointer-events-auto min-w-0 truncate text-[14px] font-medium text-white/90">
              {title ?? alt}
            </p>
            <button
              type="button"
              onClick={close}
              aria-label="Close preview"
              className="pointer-events-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Image stage — clicking the empty space (not the image) closes */}
          <div
            className="relative z-10 flex flex-1 items-center justify-center overflow-auto px-4 pb-4"
            onClick={close}
          >
            {hasImage ? (
              <motion.img
                src={src ?? undefined}
                alt={alt}
                onClick={(e) => e.stopPropagation()}
                className="max-h-[78vh] max-w-[92vw] select-none rounded-lg object-contain shadow-2xl"
                initial={{ scale: 0.96, opacity: 0 }}
                animate={{ scale, opacity: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                draggable={false}
              />
            ) : (
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex flex-col items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-10 py-12 text-center"
              >
                <ImageOff className="h-10 w-10 text-white/40" />
                <p className="text-[14px] font-medium text-white/70">No image available</p>
                <p className="max-w-[220px] text-[12px] text-white/40">
                  This item doesn&apos;t have an image uploaded yet.
                </p>
              </div>
            )}
          </div>

          {/* Zoom toolbar — hidden when there's no image to zoom */}
          {hasImage && (
            <div className="pointer-events-none relative z-10 flex justify-center pb-5">
              <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/10 bg-black/60 px-2 py-1.5 backdrop-blur">
                <ToolbarButton label="Zoom out" onClick={zoomOut} disabled={scale <= MIN_SCALE}>
                  <ZoomOut className="h-[18px] w-[18px]" />
                </ToolbarButton>
                <span className="w-12 select-none text-center text-[12px] font-medium tabular-nums text-white/80">
                  {Math.round(scale * 100)}%
                </span>
                <ToolbarButton label="Zoom in" onClick={zoomIn} disabled={scale >= MAX_SCALE}>
                  <ZoomIn className="h-[18px] w-[18px]" />
                </ToolbarButton>
                <span className="mx-1 h-5 w-px bg-white/15" aria-hidden="true" />
                <ToolbarButton label="Fit to screen" onClick={reset}>
                  <Maximize className="h-[18px] w-[18px]" />
                </ToolbarButton>
                <ToolbarButton label="Reset zoom" onClick={reset} disabled={scale === 1}>
                  <RotateCcw className="h-[18px] w-[18px]" />
                </ToolbarButton>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ToolbarButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition-colors",
        "hover:bg-white/10 hover:text-white",
        "disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent",
      )}
    >
      {children}
    </button>
  );
}
