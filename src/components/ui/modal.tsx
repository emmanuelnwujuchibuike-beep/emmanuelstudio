"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl" };

/**
 * Accessible modal on the native <dialog> element. `showModal()` provides
 * focus trapping, inert background, Escape to close and top-layer stacking
 * with no extra JS. Enter/exit animations are CSS (@starting-style) and are
 * neutralised for reduced-motion users by the global rule.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  className,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
      onClick={(event) => {
        // Click on the backdrop (the dialog element itself) closes.
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        "m-auto w-[calc(100%-2rem)] rounded-xl border border-line-strong bg-surface p-0 text-ink shadow-lg",
        "backdrop:bg-black/70 backdrop:backdrop-blur-sm",
        "opacity-0 translate-y-3 transition-[opacity,translate,display,overlay] transition-discrete duration-(--duration-base) ease-out",
        "open:opacity-100 open:translate-y-0 starting:open:opacity-0 starting:open:translate-y-3",
        sizes[size],
        className,
      )}
    >
      <div className="flex items-start justify-between gap-6 border-b border-line p-card">
        <div className="flex flex-col gap-1.5">
          <h2 id={titleId} className="type-h3">
            {title}
          </h2>
          {description ? (
            <p id={descriptionId} className="type-body-sm text-ink-secondary">
              {description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-m-2 rounded-full p-2 text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink"
        >
          <X className="size-5" aria-hidden />
          <span className="sr-only">Close dialog</span>
        </button>
      </div>
      {children ? <div className="p-card">{children}</div> : null}
      {footer ? (
        <div className="flex flex-wrap justify-end gap-3 border-t border-line p-card">{footer}</div>
      ) : null}
    </dialog>
  );
}
