"use client";

import { Film } from "lucide-react";
import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { validateVideoFile, videoExtensions } from "../../video-schema";

export interface PickedVideo {
  file: File;
  width: number;
  height: number;
  seconds: number | null;
  /** JPEG cover taken from a frame of the video. */
  cover: Blob;
}

interface VideoPickerProps {
  onChange: (video: PickedVideo | null) => void;
  disabled: boolean;
  error?: string;
}

/** Choose a video, then the frame that becomes its cover. Nothing is sent yet. */
export function VideoPicker({ onChange, disabled, error }: VideoPickerProps) {
  const inputId = useId();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [chosen, setChosen] = useState<{ file: File; url: string } | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const positioned = useRef(false);

  // Object URLs hold the whole file in memory until released.
  useEffect(() => () => void (chosen && URL.revokeObjectURL(chosen.url)), [chosen]);
  useEffect(() => () => void (coverUrl && URL.revokeObjectURL(coverUrl)), [coverUrl]);

  function choose(file: File | undefined) {
    if (!file || disabled) return;
    const invalid = validateVideoFile(file);
    setProblem(invalid);
    setCoverUrl(null);
    onChange(null);
    positioned.current = false;
    setChosen(invalid ? null : { file, url: URL.createObjectURL(file) });
  }

  /** Draws the frame on screen into a JPEG. */
  async function captureFrame() {
    const video = videoRef.current;
    if (!video || !chosen || !video.videoWidth) return;
    const scale = Math.min(1, 1920 / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    const cover = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
    if (!cover) {
      setProblem("A cover could not be made from that frame. Try another one.");
      return;
    }
    setProblem(null);
    setCoverUrl(URL.createObjectURL(cover));
    onChange({
      file: chosen.file,
      width: video.videoWidth,
      height: video.videoHeight,
      seconds: Number.isFinite(video.duration) && video.duration > 0 ? video.duration : null,
      cover,
    });
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    choose(event.dataTransfer.files[0]);
  }

  const message = problem ?? error;
  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "relative flex items-center gap-4 rounded-md border border-dashed p-5 transition-colors focus-within:border-champagne",
          dragging ? "border-champagne bg-champagne/5" : "border-line-strong bg-canvas-raised",
          message && "border-danger",
        )}
      >
        <Film className="size-6 shrink-0 text-ink-muted" aria-hidden />
        <div className="flex min-w-0 flex-col gap-0.5">
          <label htmlFor={inputId} className="type-body-sm font-medium text-ink">
            {chosen ? "Choose a different video" : "Choose a video, or drop one here"}
          </label>
          <span className="type-body-sm truncate text-ink-muted">
            {chosen ? `${chosen.file.name}, ${(chosen.file.size / 1024 / 1024).toFixed(1)} MB` : "MP4 or WebM, up to 50 MB"}
          </span>
        </div>
        <input
          id={inputId}
          type="file"
          accept={Object.keys(videoExtensions).join(",")}
          disabled={disabled}
          onChange={(event) => {
            choose(event.target.files?.[0]);
            event.target.value = "";
          }}
          className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
      </div>

      {message ? (
        <p role="alert" className="type-body-sm text-danger">
          {message}
        </p>
      ) : null}

      {chosen ? (
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-3">
            <p className="type-body-sm text-ink-secondary">Pause on the frame you want as the cover.</p>
            <video
              key={chosen.url}
              ref={videoRef}
              src={chosen.url}
              controls
              muted
              playsInline
              preload="auto"
              aria-label="Preview of the chosen video"
              className="aspect-video w-full rounded-sm bg-black"
              onLoadedMetadata={(event) => {
                const video = event.currentTarget;
                if (!video.videoWidth) {
                  setProblem("This browser can’t show the picture in that video. Export it as H.264 MP4.");
                  return;
                }
                // Most films open on black: start a quarter of the way in.
                video.currentTime = Number.isFinite(video.duration) ? video.duration * 0.25 : 1;
              }}
              onSeeked={() => {
                if (positioned.current) return;
                positioned.current = true;
                void captureFrame();
              }}
              onError={() => {
                setProblem("This browser can’t play that video. Export it as H.264 MP4.");
                onChange(null);
              }}
            />
            <Button variant="secondary" size="sm" className="self-start" disabled={disabled} onClick={() => void captureFrame()}>
              Use this frame as the cover
            </Button>
          </div>
          <div className="flex flex-col gap-3">
            <p className="type-body-sm text-ink-secondary">Cover</p>
            {coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- local preview of a file not yet uploaded
              <img src={coverUrl} alt="The chosen cover" className="aspect-video w-full rounded-sm bg-black object-contain" />
            ) : (
              <div className="aspect-video w-full animate-pulse rounded-sm bg-surface motion-reduce:animate-none" />
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
