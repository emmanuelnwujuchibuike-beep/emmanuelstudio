"use client";

import { supabasePublicConfig } from "@/lib/supabase/env";
import { createBrandAssetUpload } from "../../actions";
import { validateAssetFile, type BrandAssetKind } from "../../assets";

export class UploadError extends Error {}

/**
 * Uploads a brand asset:
 *  1. validates type/size locally (instant feedback),
 *  2. asks the server for a signed upload URL (admin + type/size re-checked),
 *  3. PUTs the file straight to Supabase Storage with XHR so real progress
 *     can be reported (fetch has no upload progress events).
 * Resolves to the public URL to store in the brand settings.
 */
export async function uploadBrandAsset(
  kind: BrandAssetKind,
  file: File,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<string> {
  const invalid = validateAssetFile(kind, file);
  if (invalid) throw new UploadError(invalid);

  const ticket = await createBrandAssetUpload({ kind, type: file.type, size: file.size });
  if (!ticket.ok) throw new UploadError(ticket.error);

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", ticket.data.signedUrl);
    xhr.setRequestHeader("content-type", file.type);
    xhr.setRequestHeader("cache-control", "max-age=31536000");
    xhr.setRequestHeader("x-upsert", "false");
    if (supabasePublicConfig) xhr.setRequestHeader("apikey", supabasePublicConfig.publishableKey);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(1);
        resolve();
        return;
      }
      let message = `Upload failed (${xhr.status}).`;
      try {
        const body = JSON.parse(xhr.responseText) as { message?: string; error?: string };
        message = body.message ?? body.error ?? message;
      } catch {
        /* keep generic message */
      }
      reject(new UploadError(message));
    };
    xhr.onerror = () => reject(new UploadError("Network error during upload. Check your connection."));
    xhr.onabort = () => reject(new UploadError("Upload cancelled."));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(file);
  });

  return ticket.data.publicUrl;
}
