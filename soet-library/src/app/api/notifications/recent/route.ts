import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("notifications")
    .select("id,user_id,title,message,type,is_read,created_at,read_at,is_auto,book_id,transaction_id")
    .eq("user_id", auth.user_id)
    .order("created_at", { ascending: false })
    .limit(5);

  if (error) {
    return NextResponse.json({ notifications: [], unread_count: 0, error: error.message }, { status: 400 });
  }

  const notifications = data ?? [];
  const unread_count = notifications.filter((item) => !item.is_read).length;

  return NextResponse.json({ notifications, unread_count });
}
