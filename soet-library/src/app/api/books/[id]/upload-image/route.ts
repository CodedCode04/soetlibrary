import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";
import { generateBlurDataURL, processImage } from "@/lib/image-processor";
import { uploadBookImage, uploadBookImageRaw } from "@/lib/supabase-storage";

export const runtime = "nodejs";

const isMissingColumnError = (message: string | undefined, column: string) => {
  if (!message) return false;
  const normalized = message.toLowerCase();
  const target = column.toLowerCase();
  return normalized.includes(target) && (normalized.includes("column") || normalized.includes("schema cache"));
};

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  // ── Auth ────────────────────────────────────────────────────────────────────
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ── Parse form data ─────────────────────────────────────────────────────────
  const { id: bookId } = await params;
  const formData = await req.formData();
  const file = formData.get("image") as File | null;
  const imageType = (formData.get("type") as string) || "cover-front";
  const indexNumber = formData.get("index_number")
    ? parseInt(formData.get("index_number") as string, 10)
    : undefined;

  if (!file) {
    return NextResponse.json({ error: "No image file provided" }, { status: 400 });
  }

  if (file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "File too large. Max 10MB." }, { status: 400 });
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  const originalMime = typeof file.type === "string" ? file.type : "";
  const originalExt = originalMime.split("/").pop() || "bin";

  try {
    // ── Process image (WebP conversion + resize) ────────────────────────────
    const processType = imageType.startsWith("cover") ? "cover" : "index";
    let processedBuffer: Buffer = rawBuffer;
    let sizeKB = Math.round(processedBuffer.length / 1024);
    let publicUrl: string;
    let blurDataURL: string | null = null;
    let format = "raw";

    try {
      const processed = await processImage(rawBuffer, processType);
      processedBuffer = Buffer.from(processed.buffer);
      sizeKB = processed.sizeKB;
      format = "webp";
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Image processing failed";
      console.warn("[upload-image] processing fallback:", message);
    }

    try {
      blurDataURL = await generateBlurDataURL(rawBuffer);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Blur generation failed";
      console.warn("[upload-image] blur fallback:", message);
    }

    if (format === "webp") {
      publicUrl = await uploadBookImage(
        bookId,
        processedBuffer,
        imageType as "cover-front" | "cover-back" | "index",
        indexNumber,
      );
    } else {
      publicUrl = await uploadBookImageRaw(
        bookId,
        processedBuffer,
        imageType as "cover-front" | "cover-back" | "index",
        originalMime,
        originalExt,
        indexNumber,
      );
    }

    // ── Persist URL to the database ─────────────────────────────────────────
    // Each branch is its own table/column so we handle them explicitly.
    const now = new Date().toISOString();

    if (imageType === "cover-front") {
      const { error } = await admin
        .from("books")
        .update({ cover_image_url: publicUrl, blur_data_url: blurDataURL, updated_at: now })
        .eq("id", bookId);
      if (error) {
        if (isMissingColumnError(error.message, "blur_data_url")) {
          const { error: retryError } = await admin
            .from("books")
            .update({ cover_image_url: publicUrl, updated_at: now })
            .eq("id", bookId);
          if (retryError) throw new Error(`Failed to update front cover: ${retryError.message}`);
        } else {
          throw new Error(`Failed to update front cover: ${error.message}`);
        }
      }
    } else if (imageType === "cover-back") {
      const { error } = await admin
        .from("books")
        .update({ cover_image_back_url: publicUrl, updated_at: now })
        .eq("id", bookId);
      if (error) throw new Error(`Failed to update back cover: ${error.message}`);
    } else if (imageType === "index") {
      // Auto-assign page_number = existing count + 1 if not provided
      let resolvedPage = indexNumber;
      if (!resolvedPage) {
        const { count } = await admin
          .from("book_index_images")
          .select("id", { count: "exact", head: true })
          .eq("book_id", bookId);
        resolvedPage = (count ?? 0) + 1;
      }
      const { error: insertError } = await admin.from("book_index_images").insert({
        book_id: bookId,
        image_url: publicUrl,
        page_number: resolvedPage,
        blur_data_url: blurDataURL,
      });
      if (insertError) {
        if (isMissingColumnError(insertError.message, "blur_data_url")) {
          const { error: retryError } = await admin.from("book_index_images").insert({
            book_id: bookId,
            image_url: publicUrl,
            page_number: resolvedPage,
          });
          if (retryError) throw new Error(`Failed to save index image: ${retryError.message}`);
        } else {
          throw new Error(`Failed to save index image: ${insertError.message}`);
        }
      }

      const { error: touchError } = await admin
        .from("books")
        .update({ updated_at: now })
        .eq("id", bookId);
      if (touchError) throw new Error(`Failed to update book timestamp: ${touchError.message}`);
    }

    return NextResponse.json({
      success: true,
      url: publicUrl,
      sizeKB,
      format,
      blurDataURL: blurDataURL ?? undefined,
      message: `Image uploaded successfully (${sizeKB}KB WebP)`,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to process image";
    console.error("[upload-image] error:", message);

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
