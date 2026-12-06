"use client";

import { AlertCircle, ImageUp, RefreshCw, Trash2 } from "lucide-react";
import { useId, useRef, useState, type DragEvent } from "react";
import { cn } from "@/lib/utils";
import { brandAssetRules, extensionForMime, type BrandAssetKind } from "../../assets";
import { uploadBrandAsset, UploadError } from "./upload";

interface AssetFieldProps {
  kind: BrandAssetKind;
  value: string;
  onChange: (url: string) => void;
  /** Validation message from the form (e.g. URL not in brand storage). */
  error?: string;
  /** False when storage isn't available — the tile explains why. */
  enabled: boolean;
}

type UploadState =
  | { status: "idle" }
  | { status: "uploading"; progress: number; fileName: string }
  | { status: "error"; message: string };

const frames = {
  wide: "aspect-[16/7]",
  square: "aspect-square w-36",
  portrait: "aspect-[4/5] w-40",
  social: "aspect-[1200/630]",
} as const;

/** Light-logo previews sit on dark, dark-logo previews on light. */
const previewSurface: Partial<Record<BrandAssetKind, "dark" | "light">> = {
  logo_light: "dark",
  logo_dark: "light",
};

export function AssetField({ kind, value, onChange, error, enabled }: AssetFieldProps) {
  const rule = brandAssetRules[kind];
  const inputId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<UploadState>({ status: "idle" });
  const [dragging, setDragging] = useState(false);

  const uploading = state.status === "uploading";
  const surface = previewSurface[kind] ?? "dark";
  const accept = rule.accept.join(",");
  const formats = rule.accept
    .map((t) => extensionForMime[t]?.toUpperCase())
    .filter((v, i, a) => v && a.indexOf(v) === i)
    .join(" · ");

  async function handleFile(file: File | undefined) {
    if (!file || !enabled || uploading) return;
    setState({ status: "uploading", progress: 0, fileName: file.name });
    try {
      const url = await uploadBrandAsset(kind, file, (progress) =>
        setState({ status: "uploading", progress, fileName: file.name }),
      );
      onChange(url);
      setState({ status: "idle" });
    } catch (e) {
      setState({
        status: "error",
        message: e instanceof UploadError ? e.message : "Upload failed. Please try again.",
      });
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files[0]);
  }

  const message = state.status === "error" ? state.message : error;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={inputId} className="type-body-sm font-medium text-ink">
          {rule.label}
        </label>
        <span className="type-meta text-ink-muted">{formats}</span>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (enabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        data-surface={surface === "light" ? "light" : "dark"}
        className={cn(
          "group relative overflow-hidden rounded-md border border-dashed transition-colors duration-(--duration-fast)",
          frames[rule.frame],
          dragging ? "border-champagne bg-champagne/5" : "border-line-strong bg-canvas-raised",
          message && "border-danger",
        )}
      >
        {value ? (
          // Admin preview of a remote upload; next/image would need every
          // storage host whitelisted and gains nothing for a thumbnail.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value}
            alt={`${rule.label} preview`}
            className={cn(
              "absolute inset-0 size-full",
              rule.frame === "wide" || kind === "favicon" ? "object-contain p-5" : "object-cover",
            )}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-ink-muted">
            <ImageUp className="size-6" aria-hidden />
            <span className="type-body-sm">{enabled ? "Drop an image or browse" : "Uploads unavailable"}</span>
          </div>
        )}

        {uploading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-canvas/80 p-4 backdrop-blur-sm">
            <span className="type-meta max-w-full truncate text-ink-secondary">{state.fileName}</span>
            <div
              role="progressbar"
              aria-label={`Uploading ${rule.label}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(state.progress * 100)}
              className="h-1 w-3/4 overflow-hidden rounded-full bg-line-strong"
            >
              <div
                className="h-full rounded-full bg-champagne transition-[width] duration-150"
                style={{ width: `${Math.round(state.progress * 100)}%` }}
              />
            </div>
            <span className="type-meta text-ink">{Math.round(state.progress * 100)}%</span>
          </div>
        ) : null}

        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          disabled={!enabled || uploading}
          aria-describedby={hintId}
          onChange={(e) => void handleFile(e.target.files?.[0])}
          className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
      </div>

      <div className="flex min-h-8 items-center justify-between gap-3">
        <p id={hintId} className="type-body-sm text-ink-muted">
          {rule.hint}
        </p>
        {value && !uploading ? (
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={!enabled}
              className="type-body-sm inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-ink-secondary transition-colors hover:bg-surface-raised hover:text-ink disabled:opacity-40"
            >
              <RefreshCw className="size-3.5" aria-hidden /> Replace
            </button>
            <button
              type="button"
              onClick={() => {
                onChange("");
                setState({ status: "idle" });
              }}
              className="type-body-sm inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-ink-secondary transition-colors hover:bg-surface-raised hover:text-danger"
            >
              <Trash2 className="size-3.5" aria-hidden />
              <span className="sr-only sm:not-sr-only">Remove</span>
              <span className="sr-only"> {rule.label}</span>
            </button>
          </div>
        ) : null}
      </div>

      {message ? (
        <p role="alert" className="type-body-sm flex items-start gap-2 text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {message}
        </p>
      ) : null}
    </div>
  );
}
