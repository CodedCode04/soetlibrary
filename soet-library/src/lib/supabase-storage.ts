import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

// ─── Bucket names ────────────────────────────────────────────────────────────
// book-covers      → front & back cover images  (matches legacy Python bucket)
// book-index-images → index / preview page images (dedicated, auto-created)
// profile-images   → user profile photos
export const BOOK_COVERS_BUCKET = "book-covers";
export const BOOK_INDEX_BUCKET  = "book-index-images";
export const PROFILE_BUCKET     = "profile-images";

// ─── Ensure a public bucket exists, create it if missing ─────────────────────
// Uses service-role admin client so it works even when RLS is enabled.
// Safe to call on every upload – listing is O(1) and cached by Supabase.
async function ensureBucket(
  bucketName: string,
  admin: ReturnType<typeof createAdminClient>,
): Promise<void> {
  // getBucket returns the bucket object or an error – we only care whether
  // it exists, not its current settings.
  const { error } = await admin.storage.getBucket(bucketName);

  if (error && error.message.toLowerCase().includes("not found")) {
    const { error: createError } = await admin.storage.createBucket(bucketName, {
      public: true,                 // images are served directly (no signed URLs)
      fileSizeLimit: 10_485_760,    // 10 MB hard cap per file
      allowedMimeTypes: ["image/webp", "image/jpeg", "image/png"],
    });

    if (createError) {
      // Ignore "already exists" races (two requests arriving at the same time)
      if (!createError.message.toLowerCase().includes("already exist")) {
        throw new Error(`Cannot create bucket "${bucketName}": ${createError.message}`);
      }
    }
  }
}

// ─── Upload a book cover (front or back) to book-covers bucket ───────────────
export async function uploadCoverImage(
  bookId: string,
  imageBuffer: Buffer,
  side: "front" | "back",
): Promise<string> {
  const admin = createAdminClient();

  // Auto-create bucket if needed (first-time setup or bucket was deleted)
  await ensureBucket(BOOK_COVERS_BUCKET, admin);

  // File name pattern matches old Python backend: front_<hash>.webp / back_<hash>.webp
  // Using timestamp for the hash-like suffix keeps filenames short and unique.
  const fileName = `${bookId}/${side}_${Date.now()}.webp`;

  const { data, error } = await admin.storage
    .from(BOOK_COVERS_BUCKET)
    .upload(fileName, imageBuffer, {
      contentType: "image/webp",
      cacheControl: "31536000",   // 1 year CDN cache
      upsert: true,               // overwrite old version if re-uploading
    });

  if (error) throw new Error(`Cover upload failed: ${error.message}`);

  const { data: urlData } = admin.storage
    .from(BOOK_COVERS_BUCKET)
    .getPublicUrl(data.path);

  return urlData.publicUrl;
}

// ─── Upload an index / preview page image to book-index-images bucket ────────
export async function uploadIndexImage(
  bookId: string,
  imageBuffer: Buffer,
  pageNumber: number,
): Promise<string> {
  const admin = createAdminClient();

  // Auto-create dedicated index bucket if needed
  await ensureBucket(BOOK_INDEX_BUCKET, admin);

  const fileName = `${bookId}/index-${pageNumber}-${Date.now()}.webp`;

  const { data, error } = await admin.storage
    .from(BOOK_INDEX_BUCKET)
    .upload(fileName, imageBuffer, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: true,
    });

  if (error) throw new Error(`Index image upload failed: ${error.message}`);

  const { data: urlData } = admin.storage
    .from(BOOK_INDEX_BUCKET)
    .getPublicUrl(data.path);

  return urlData.publicUrl;
}

// ─── Legacy unified entry-point (kept for backward compat with old calls) ────
// The upload-image API route still calls uploadBookImage(); we just redirect
// it to the correct new function.
export async function uploadBookImage(
  bookId: string,
  imageBuffer: Buffer,
  imageType: "cover-front" | "cover-back" | "index",
  indexNumber?: number,
): Promise<string> {
  switch (imageType) {
    case "cover-front":
      return uploadCoverImage(bookId, imageBuffer, "front");
    case "cover-back":
      return uploadCoverImage(bookId, imageBuffer, "back");
    case "index":
      return uploadIndexImage(bookId, imageBuffer, indexNumber ?? 1);
    default:
      throw new Error(`Unknown imageType: ${imageType}`);
  }
}

function normalizeExtension(ext: string) {
  return ext.replace(".", "").toLowerCase();
}

export async function uploadBookImageRaw(
  bookId: string,
  imageBuffer: Buffer,
  imageType: "cover-front" | "cover-back" | "index",
  mimeType: string,
  extension: string,
  indexNumber?: number,
): Promise<string> {
  const admin = createAdminClient();
  const ext = normalizeExtension(extension || "bin");

  if (imageType === "index") {
    await ensureBucket(BOOK_INDEX_BUCKET, admin);
    const fileName = `${bookId}/index-${indexNumber ?? 1}-${Date.now()}.${ext}`;
    const { data, error } = await admin.storage
      .from(BOOK_INDEX_BUCKET)
      .upload(fileName, imageBuffer, {
        contentType: mimeType || "application/octet-stream",
        cacheControl: "31536000",
        upsert: true,
      });
    if (error) throw new Error(`Index image upload failed: ${error.message}`);
    const { data: urlData } = admin.storage
      .from(BOOK_INDEX_BUCKET)
      .getPublicUrl(data.path);
    return urlData.publicUrl;
  }

  await ensureBucket(BOOK_COVERS_BUCKET, admin);
  const side = imageType === "cover-back" ? "back" : "front";
  const fileName = `${bookId}/${side}_${Date.now()}.${ext}`;
  const { data, error } = await admin.storage
    .from(BOOK_COVERS_BUCKET)
    .upload(fileName, imageBuffer, {
      contentType: mimeType || "application/octet-stream",
      cacheControl: "31536000",
      upsert: true,
    });
  if (error) throw new Error(`Cover upload failed: ${error.message}`);
  const { data: urlData } = admin.storage
    .from(BOOK_COVERS_BUCKET)
    .getPublicUrl(data.path);
  return urlData.publicUrl;
}

// ─── Delete a specific file from any book storage bucket ─────────────────────
export async function deleteBookImage(
  filePath: string,
  bucket: string = BOOK_COVERS_BUCKET,
): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.storage.from(bucket).remove([filePath]);
  if (error) throw new Error(`Delete failed: ${error.message}`);
}

// ─── Upload a user profile image ─────────────────────────────────────────────
export async function uploadProfileImage(
  userId: string,
  imageBuffer: Buffer,
): Promise<string> {
  const admin = createAdminClient();

  await ensureBucket(PROFILE_BUCKET, admin);

  const fileName = `${userId}/profile-${Date.now()}.webp`;

  const { data, error } = await admin.storage
    .from(PROFILE_BUCKET)
    .upload(fileName, imageBuffer, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: true,
    });

  if (error) throw new Error(`Profile upload failed: ${error.message}`);

  const { data: urlData } = admin.storage
    .from(PROFILE_BUCKET)
    .getPublicUrl(data.path);

  return urlData.publicUrl;
}
