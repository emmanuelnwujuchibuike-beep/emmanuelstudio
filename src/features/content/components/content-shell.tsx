"use client";

import { Eye } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { discardContentDraft, publishContent, resetContentToDefaults, saveContentDraft } from "../actions";
import type { ContentKey } from "../types";

type Confirm = "publish" | "discard" | "reset";

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : null);

/**
 * Draft → publish for one piece of site content. Saving writes a private
 * draft; only Publish changes the site. The editor inside supplies the value.
 */
export function ContentShell({
  contentKey,
  value,
  dirty,
  onSaved,
  onReset,
  hasDraft: initialDraft,
  hasLive,
  draftUpdatedAt,
  publishedAt,
  previewHref,
  children,
}: {
  contentKey: ContentKey;
  value: unknown;
  dirty: boolean;
  onSaved: () => void;
  onReset: () => void;
  hasDraft: boolean;
  hasLive: boolean;
  draftUpdatedAt: string | null;
  publishedAt: string | null;
  previewHref?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [hasDraft, setHasDraft] = useState(initialDraft);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  async function save() {
    setBusy(true);
    const result = await saveContentDraft(contentKey, value);
    setBusy(false);
    setNotice({ ok: result.ok, text: result.ok ? (result.message ?? "Draft saved.") : result.error });
    if (result.ok) {
      setHasDraft(true);
      onSaved();
    }
  }

  async function act(kind: Confirm) {
    setBusy(true);
    const result = kind === "publish" ? await publishContent(contentKey) : kind === "discard" ? await discardContentDraft(contentKey) : await resetContentToDefaults(contentKey);
    setBusy(false);
    setConfirm(null);
    setNotice({ ok: result.ok, text: result.ok ? (result.message ?? "Done.") : result.error });
    if (!result.ok) return;
    setHasDraft(false);
    if (kind !== "publish") onReset();
    router.refresh();
  }

  const texts: Record<Confirm, { title: string; body: string; button: string; danger?: boolean }> = {
    publish: { title: "Publish these changes?", body: "The site shows the saved draft straight away.", button: "Publish" },
    discard: { title: "Discard the draft?", body: "The unpublished changes are removed. The live site is not affected.", button: "Discard draft", danger: true },
    reset: { title: "Go back to the built-in wording?", body: "Removes every published edit and draft here. The site shows the original wording straight away.", button: "Reset", danger: true },
  };

  return (
    <div className="flex flex-col gap-8 pb-28">
      <div className="flex flex-wrap items-center gap-3" data-content-status>
        <Badge tone={hasDraft ? "warning" : "success"}>{hasDraft ? "Unpublished draft" : "Up to date"}</Badge>
        <span className="type-meta text-ink-muted">
          {hasLive ? `Live edits published ${when(publishedAt)}` : "The site shows the built-in wording"}
          {hasDraft && draftUpdatedAt ? ` · draft saved ${when(draftUpdatedAt)}` : ""}
        </span>
        {previewHref && hasDraft ? (
          <Link href={previewHref} target="_blank" className="type-body-sm inline-flex items-center gap-1.5 text-ink-secondary hover:text-ink">
            <Eye className="size-4" aria-hidden /> Preview the draft
          </Link>
        ) : null}
      </div>

      {children}

      <div className="fixed inset-x-0 bottom-0 z-(--z-header) border-t border-line bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-site flex-wrap items-center gap-3 px-gutter py-3 lg:pl-[calc(var(--spacing-gutter)+17.5rem)]">
          <Button onClick={save} loading={busy} disabled={!dirty}>
            Save draft
          </Button>
          <Button variant="accent" disabled={busy || dirty || !hasDraft} onClick={() => setConfirm("publish")}>
            Publish
          </Button>
          {hasDraft ? (
            <Button variant="ghost" disabled={busy} onClick={() => setConfirm("discard")}>
              Discard draft
            </Button>
          ) : null}
          {hasLive || hasDraft ? (
            <Button variant="ghost" disabled={busy} onClick={() => setConfirm("reset")}>
              Reset to built-in
            </Button>
          ) : null}
          <p role="status" className={`type-body-sm ${notice ? (notice.ok ? "text-success" : "text-danger") : "text-ink-muted"}`}>
            {notice?.text ?? (dirty ? "Unsaved changes." : hasDraft ? "Draft saved, not published." : "Nothing to publish.")}
          </p>
        </div>
      </div>

      {confirm ? (
        <Modal
          open
          size="sm"
          onClose={() => setConfirm(null)}
          title={texts[confirm].title}
          description={texts[confirm].body}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirm(null)}>
                Cancel
              </Button>
              <Button variant={texts[confirm].danger ? "danger" : "primary"} loading={busy} onClick={() => act(confirm)}>
                {texts[confirm].button}
              </Button>
            </>
          }
        />
      ) : null}
    </div>
  );
}
