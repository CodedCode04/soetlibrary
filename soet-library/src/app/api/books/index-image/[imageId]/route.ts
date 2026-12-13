import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

export const runtime = "nodejs";

function extractStoragePath(imageUrl: string): string | null {
  const marker = "/storage/v1/object/public/book-images/";
  const index = imageUrl.indexOf(marker);
  if (index === -1) return null;

  const rawPath = imageUrl.slice(index + marker.length);
  try {
    return decodeURIComponent(rawPath);
  } catch {
    return rawPath;
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ imageId: string }> },
) {
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Forbidden: staff access required." }, { status: 403 });
  }

  const { imageId } = await params;
  const admin = createAdminClient();

  const { data: record, error: readError } = await admin
    .from("book_index_images")
    .select("id,image_url")
    .eq("id", imageId)
    .maybeSingle();

  if (readError) {
    return NextResponse.json({ error: readError.message || "Failed to load index image." }, { status: 500 });
  }

  if (!record) {
    return NextResponse.json({ error: "Index image not found." }, { status: 404 });
  }

  const { error: deleteError } = await admin
    .from("book_index_images")
    .delete()
    .eq("id", imageId);

  if (deleteError) {
    return NextResponse.json({ error: deleteError.message || "Failed to delete index image." }, { status: 500 });
  }

  if (record.image_url) {
    const storagePath = extractStoragePath(record.image_url);
    if (storagePath) {
      await admin.storage.from("book-images").remove([storagePath]);
    }
  }

  return NextResponse.json({ success: true });
}
