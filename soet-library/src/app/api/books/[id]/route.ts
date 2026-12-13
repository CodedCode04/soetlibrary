import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyToken } from "@/lib/api-auth";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const admin = createAdminClient();
  const { data, error } = await admin.from("books").select("*").eq("id", id).maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Book not found" }, { status: 404 });

  return NextResponse.json({ book: data });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();
  const admin = createAdminClient();
  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload: Record<string, unknown> = {};
  if (body.title !== undefined) payload.title = body.title;
  if (body.author !== undefined) payload.author = body.author;
  if (body.isbn !== undefined) {
    const isbnRaw = typeof body.isbn === "string" ? body.isbn.trim() : "";
    payload.isbn = isbnRaw.length > 0 ? isbnRaw : null;
  }
  if (body.category !== undefined) payload.category = body.category ?? null;
  if (body.publisher !== undefined) payload.publisher = body.publisher ?? null;
  if (body.publication_year !== undefined) payload.publication_year = body.publication_year ?? null;
  if (body.total_copies !== undefined) payload.total_copies = Number(body.total_copies);
  if (body.available_copies !== undefined) payload.available_copies = Number(body.available_copies);
  if (body.shelf_location !== undefined) payload.shelf_location = body.shelf_location ?? null;
  if (body.description !== undefined) payload.description = body.description ?? null;
  if (body.is_active !== undefined) payload.is_active = Boolean(body.is_active);

  const { data, error } = await admin.from("books").update(payload).eq("id", id).select("*").maybeSingle();

  if (error) {
    const messageParts = [error.message, error.details, error.hint].filter(Boolean);
    const message = messageParts.join(" ").trim();
    const normalized = message.toLowerCase();
    const missingShelfLocation = normalized.includes("shelf_location")
      || normalized.includes("shelf location")
      || (normalized.includes("column") && normalized.includes("shelf"))
      || (normalized.includes("schema cache") && normalized.includes("shelf"));

    if (!missingShelfLocation) {
      return NextResponse.json({ error: message || "Failed to update book." }, { status: 400 });
    }

    const fallbackPayload = { ...payload };
    delete fallbackPayload.shelf_location;

    const { data: retryData, error: retryError } = await admin
      .from("books")
      .update(fallbackPayload)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (retryError) {
      return NextResponse.json({ error: retryError.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, book: retryData, warning: "Missing shelf_location column." });
  }

  return NextResponse.json({ success: true, book: data });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const admin = createAdminClient();
  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error: softDeleteError } = await admin
    .from("books")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (softDeleteError) {
    const missingIsActiveColumn = softDeleteError.message?.toLowerCase().includes("is_active");
    if (!missingIsActiveColumn) {
      return NextResponse.json({ error: softDeleteError.message }, { status: 400 });
    }

    const { error: hardDeleteError } = await admin.from("books").delete().eq("id", id);
    if (hardDeleteError) {
      return NextResponse.json({ error: hardDeleteError.message }, { status: 400 });
    }
  }

  return NextResponse.json({ success: true });
}
