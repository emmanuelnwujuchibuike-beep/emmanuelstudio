"use client";

import { putFile, UploadError } from "@/lib/supabase/upload";
import { createBrandAssetUpload } from "../../actions";
import { validateAssetFile, type BrandAssetKind } from "../../assets";

export { UploadError };

/**
 * Uploads a brand asset:
 *  1. validates type/size locally (instant feedback),
 *  2. asks the server for a signed upload URL (admin + type/size re-checked),
 *  3. sends the file straight to Supabase Storage, reporting progress.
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

  await putFile(ticket.data.signedUrl, file, onProgress, signal);
  return ticket.data.publicUrl;
}
