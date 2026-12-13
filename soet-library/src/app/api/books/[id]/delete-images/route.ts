import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

export const runtime = "nodejs";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: bookId } = await params;

  try {
    const { data: files } = await admin.storage.from("book-images").list(bookId);

    if (files && files.length > 0) {
      const filePaths = files.map((item) => `${bookId}/${item.name}`);
      await admin.storage.from("book-images").remove(filePaths);
    }

    await admin.from("books").update({ cover_image_url: null, cover_image_back_url: null }).eq("id", bookId);
    await admin.from("book_index_images").delete().eq("book_id", bookId);

    return NextResponse.json({ success: true, message: "All images deleted" });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Delete failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
