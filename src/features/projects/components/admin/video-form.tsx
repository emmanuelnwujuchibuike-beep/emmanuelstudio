"use client";

import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { putFile, UploadError } from "@/lib/supabase/upload";
import type { Tables } from "@/types/database";
import { addVideo, createVideoUpload, updateVideo } from "../../actions";
import { classificationLabels, motionCategories } from "../../categories";
import { VideoPicker, type PickedVideo } from "./video-picker";

interface VideoFormProps {
  /** The video being edited, or null to add one. */
  video: Tables<"portfolio_videos"> | null;
  onDone: (message: string) => void;
  onCancel: () => void;
}

type Status =
  | { step: "idle"; error?: string; fields?: Record<string, string[] | undefined> }
  | { step: "uploading"; progress: number }
  | { step: "saving" };

export function VideoForm({ video, onDone, onCancel }: VideoFormProps) {
  const [picked, setPicked] = useState<PickedVideo | null>(null);
  const [status, setStatus] = useState<Status>({ step: "idle" });
  const busy = status.step !== "idle";
  const fields = status.step === "idle" ? (status.fields ?? {}) : {};

  /** Drops a field's error once that field has been changed. */
  function clear(name: string) {
    setStatus((now) =>
      now.step === "idle" && now.fields?.[name]
        ? { step: "idle", fields: { ...now.fields, [name]: undefined } }
        : now,
    );
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const details = {
      title: text("title"),
      description: text("description"),
      category: text("category"),
      classification: text("classification"),
      year: text("year") ? Number(text("year")) : null,
      featured: form.has("featured"),
      published: form.has("published"),
    };
    const missing = Object.fromEntries(
      [
        ["title", "Give the video a title."],
        ["description", "Describe the video in a sentence."],
        ["category", "Choose a category."],
        ["classification", "Say where the video came from."],
      ]
        .filter(([name]) => !text(name!))
        .map(([name, message]) => [name, [message!]]),
    );
    if (!video && !picked) missing.video = ["Choose a video first."];
    if (Object.keys(missing).length) {
      setStatus({ step: "idle", error: "Some fields need attention.", fields: missing });
      return;
    }

    try {
      let result;
      if (video) {
        setStatus({ step: "saving" });
        result = await updateVideo(video.id, details);
      } else {
        const { file, cover, width, height, seconds } = picked!;
        setStatus({ step: "uploading", progress: 0 });
        const ticket = await createVideoUpload({ type: file.type, size: file.size });
        if (!ticket.ok) throw new UploadError(ticket.error);
        await putFile(ticket.data.cover.signedUrl, cover, () => {});
        await putFile(ticket.data.video.signedUrl, file, (progress) => setStatus({ step: "uploading", progress }));
        setStatus({ step: "saving" });
        result = await addVideo({
          ...details,
          video_path: ticket.data.video.path,
          video_type: file.type,
          poster_path: ticket.data.cover.path,
          width,
          height,
          duration_seconds: seconds,
        });
      }
      if (result.ok) onDone(result.message ?? "Saved.");
      else setStatus({ step: "idle", error: result.error, fields: result.fieldErrors });
    } catch (error) {
      setStatus({
        step: "idle",
        error: error instanceof UploadError ? error.message : "Something went wrong. Check your connection and try again.",
      });
    }
  }

  const percent = status.step === "uploading" ? Math.round(status.progress * 100) : 0;
  return (
    <form onSubmit={(event) => void submit(event)} noValidate onChange={(event) => clear((event.target as unknown as HTMLInputElement).name)} className="flex max-w-3xl flex-col gap-6">
      {video ? null : <VideoPicker
          onChange={(next) => {
            setPicked(next);
            clear("video");
          }} disabled={busy} error={fields.video?.[0]} />}

      <Field label="Title" required error={fields.title?.[0]}>
        {(a11y) => <Input {...a11y} name="title" maxLength={80} defaultValue={video?.title} disabled={busy} />}
      </Field>
      <Field label="Short description" required hint="One sentence, shown under the video." error={fields.description?.[0]}>
        {(a11y) => (
          <Textarea {...a11y} name="description" rows={2} maxLength={300} defaultValue={video?.description} disabled={busy} />
        )}
      </Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Category" required error={fields.category?.[0]}>
          {(a11y) => (
            <Select {...a11y} name="category" placeholder="Choose one" defaultValue={video?.category ?? ""} disabled={busy}>
              {motionCategories.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field
          label="Where it came from"
          required
          hint="Shown to visitors. Demonstrations are always labelled."
          error={fields.classification?.[0]}
        >
          {(a11y) => (
            <Select
              {...a11y}
              name="classification"
              placeholder="Choose one"
              defaultValue={video?.classification ?? ""}
              disabled={busy}
            >
              {Object.entries(classificationLabels).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Year" hint="Optional." error={fields.year?.[0]}>
          {(a11y) => (
            <Input {...a11y} name="year" type="number" inputMode="numeric" min={2000} max={2100} defaultValue={video?.year ?? ""} disabled={busy} />
          )}
        </Field>
      </div>
      <div className="flex flex-col gap-3">
        <Check name="published" label="Show on the Work page" defaultChecked={video?.published ?? true} disabled={busy} />
        <Check name="featured" label="Feature it near the top" defaultChecked={video?.featured ?? false} disabled={busy} />
      </div>

      {status.step === "uploading" ? (
        <div className="flex items-center gap-4">
          <div
            role="progressbar"
            aria-label="Uploading the video"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-line-strong"
          >
            <div className="h-full bg-champagne transition-[width] duration-150" style={{ width: `${percent}%` }} />
          </div>
          <span className="type-meta text-ink">{percent}%</span>
        </div>
      ) : null}
      {status.step === "idle" && status.error ? (
        <p role="alert" className="type-body-sm text-danger">
          {status.error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" loading={busy}>
          {status.step === "uploading" ? "Uploading" : status.step === "saving" ? "Saving" : video ? "Save changes" : "Upload video"}
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function Check({ label, ...props }: { label: string; name: string; defaultChecked: boolean; disabled: boolean }) {
  return (
    <label className="type-body-sm inline-flex min-h-8 w-fit cursor-pointer items-center gap-3 text-ink">
      <input type="checkbox" className="size-4 accent-champagne" {...props} />
      {label}
    </label>
  );
}
