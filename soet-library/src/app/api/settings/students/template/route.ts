import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

const SAMPLE_ROWS = [
  "roll_no,name,email (optional),phone (optional)",
  "21B01A0501,John Doe,john@example.com,9876543210",
  "21B01A0502,Jane Smith,jane@example.com,9876543211",
  "22B01A1201,Bob Wilson,bob@example.com,9876543212",
];

async function requireStaff(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return { error: NextResponse.json({ error: "Forbidden: staff access required." }, { status: 403 }) };
  }

  return { auth };
}

export async function GET(req: NextRequest) {
  const guard = await requireStaff(req);
  if (guard.error) return guard.error;

  const type = (req.nextUrl.searchParams.get("type") || "csv").toLowerCase();
  const csvContent = `${SAMPLE_ROWS.join("\n")}\n`;

  if (type !== "csv") {
    return NextResponse.json({ error: "Only CSV templates are available right now." }, { status: 400 });
  }

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=students_template.csv",
    },
  });
}
