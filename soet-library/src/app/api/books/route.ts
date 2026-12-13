import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyToken } from "@/lib/api-auth";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const category = searchParams.get("category")?.trim() ?? "";
  const status = searchParams.get("status")?.trim() ?? "";
  const includeInactive = searchParams.get("includeInactive") === "1";

  if (includeInactive) {
    const auth = await verifyToken(req);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const permissions = await resolveApiPermissions(auth);
    if (!permissions.isStaff) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const admin = createAdminClient();
  let query = admin
    .from("books")
    .select("*")
    .order("title", { ascending: true });

  if (!includeInactive) {
    query = query.eq("is_active", true);
  }
  if (q) {
    query = query.or(`title.ilike.%${q}%,author.ilike.%${q}%,isbn.ilike.%${q}%`);
  }
  if (category) {
    query = query.eq("category", category);
  }
  if (status === "available") {
    query = query.gt("available_copies", 0);
  }
  if (status === "unavailable") {
    query = query.lte("available_copies", 0);
  }

  const { data, error } = await query;

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ books: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  if (!body?.title || !body?.author) {
    return NextResponse.json({ error: "Title and author are required" }, { status: 400 });
  }

  const isbnRaw = typeof body.isbn === "string" ? body.isbn.trim() : "";
  const isbnValue = isbnRaw.length > 0 ? isbnRaw : null;

  if (isbnValue) {
    const { data: existingBook, error: existingError } = await admin
      .from("books")
      .select("id")
      .eq("isbn", isbnValue)
      .maybeSingle();

    if (existingError) {
      return NextResponse.json({ error: existingError.message }, { status: 400 });
    }

    if (existingBook) {
      return NextResponse.json({ error: "ISBN already exists." }, { status: 409 });
    }
  }

  const payload = {
    title: body.title,
    author: body.author,
    isbn: isbnValue,
    category: body.category ?? null,
    publisher: body.publisher ?? null,
    publication_year: body.publication_year ?? null,
    total_copies: Number(body.total_copies ?? 1),
    available_copies: Number(body.available_copies ?? body.total_copies ?? 1),
    shelf_location: body.shelf_location ?? null,
    description: body.description ?? null,
  };

  const { data, error } = await admin.from("books").insert(payload).select("*").single();

  if (error) {
    const messageParts = [error.message, error.details, error.hint].filter(Boolean);
    const message = messageParts.join(" ").trim();
    const normalized = message.toLowerCase();
    const missingShelfLocation = normalized.includes("shelf_location")
      || normalized.includes("shelf location")
      || (normalized.includes("column") && normalized.includes("shelf"))
      || (normalized.includes("schema cache") && normalized.includes("shelf"));

    if (!missingShelfLocation) {
      return NextResponse.json({ error: message || "Failed to add book." }, { status: 400 });
    }

    const fallbackPayload = { ...payload } as typeof payload & { shelf_location?: string | null };
    delete fallbackPayload.shelf_location;

    const { data: retryData, error: retryError } = await admin
      .from("books")
      .insert(fallbackPayload)
      .select("*")
      .single();

    if (retryError) {
      return NextResponse.json({ error: retryError.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, book: retryData, warning: "Missing shelf_location column." });
  }

  return NextResponse.json({ success: true, book: data });
}
