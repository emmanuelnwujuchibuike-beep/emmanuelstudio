"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { storagePublicUrl } from "@/lib/supabase/storage";
import type { Tables } from "@/types/database";
import { deleteVideo } from "../../actions";
import { classificationLabels, motionCategories } from "../../categories";
import { VideoForm } from "./video-form";

type Video = Tables<"portfolio_videos">;

/** Add, edit, hide and delete the motion graphics films on the Work page. */
export function VideoManager({ videos }: { videos: Video[] }) {
  /** "new", the id of the video being edited, or null. */
  const [open, setOpen] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function done(message: string) {
    setOpen(null);
    setNotice(message);
  }
  function start(id: string) {
    setNotice(null);
    setOpen(id);
  }

  return (
    <div className="flex flex-col gap-8">
      <p role="status" className="type-body-sm text-success empty:hidden">
        {notice}
      </p>

      {open === "new" ? (
        <section aria-labelledby="add-title" className="flex flex-col gap-6 rounded-lg border border-line bg-surface p-card">
          <h2 id="add-title" className="type-h3">
            Add a video
          </h2>
          <VideoForm video={null} onDone={done} onCancel={() => setOpen(null)} />
        </section>
      ) : (
        <Button className="self-start" iconLeft={<Plus className="size-4" aria-hidden />} onClick={() => start("new")}>
          Add a video
        </Button>
      )}

      {videos.length ? (
        <ul className="flex flex-col">
          {videos.map((video) => (
            <li key={video.id} className="border-t border-line py-6 last:border-b">
              {open === video.id ? (
                <VideoForm video={video} onDone={done} onCancel={() => setOpen(null)} />
              ) : (
                <VideoRow video={video} onEdit={() => start(video.id)} onDeleted={done} />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="type-body text-ink-secondary">No videos uploaded yet.</p>
      )}
    </div>
  );
}

function VideoRow({ video, onEdit, onDeleted }: { video: Video; onEdit: () => void; onDeleted: (message: string) => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    try {
      const result = await deleteVideo(video.id);
      if (result.ok) return onDeleted(result.message ?? "Deleted.");
      setError(result.error);
    } catch {
      setError("The video could not be deleted. Check your connection and try again.");
    }
    setBusy(false);
    setConfirming(false);
  }

  return (
    <div className="grid gap-5 sm:grid-cols-[11rem_1fr]">
      {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
      <img
        src={storagePublicUrl("portfolioMedia", video.poster_path)}
        alt=""
        loading="lazy"
        className="aspect-video w-full rounded-sm bg-black object-contain"
      />
      <div className="flex flex-col items-start gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="type-h3">{video.title}</h3>
          <Badge tone={video.published ? "success" : "neutral"}>{video.published ? "Published" : "Draft"}</Badge>
          {video.featured ? <Badge tone="champagne">Featured</Badge> : null}
        </div>
        <p className="type-body-sm text-ink-secondary">{video.description}</p>
        <p className="type-body-sm text-ink-muted">
          {[
            motionCategories.find((c) => c.id === video.category)?.label ?? video.category,
            classificationLabels[video.classification],
            video.year,
          ]
            .filter(Boolean)
            .join(", ")}
        </p>
        {error ? (
          <p role="alert" className="type-body-sm text-danger">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          {confirming ? (
            <>
              <span className="type-body-sm text-ink">Delete this video for good?</span>
              <Button size="sm" variant="secondary" loading={busy} onClick={() => void remove()}>
                Delete
              </Button>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => setConfirming(false)}>
                Keep it
              </Button>
            </>
          ) : (
            <>
              <Button size="sm" variant="secondary" onClick={onEdit}>
                Edit<span className="sr-only"> {video.title}</span>
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
                Delete<span className="sr-only"> {video.title}</span>
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
