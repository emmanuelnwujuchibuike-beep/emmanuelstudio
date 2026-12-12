"use client";

import { supabasePublicConfig } from "./env";

export class UploadError extends Error {}

/**
 * PUTs a file to a signed Storage URL. XHR rather than fetch, which can't
 * report upload progress.
 */
export function putFile(
  signedUrl: string,
  file: Blob,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
  /** Overwrite a file at the same path (replacing media keeps its address). */
  upsert = false,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", signedUrl);
    xhr.setRequestHeader("content-type", file.type);
    xhr.setRequestHeader("cache-control", "max-age=31536000");
    xhr.setRequestHeader("x-upsert", upsert ? "true" : "false");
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
}
