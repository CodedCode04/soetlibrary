import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PendingApprovalClient from "./PendingApprovalClient";

export default async function PendingApprovalPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: userRow } = await supabase
    .from("users")
    .select("id,name,email,role,pending_role,approval_status")
    .eq("id", user.id)
    .maybeSingle();

  if (!userRow) {
    redirect("/auth/login");
  }

  const approvalStatus = typeof userRow.approval_status === "string"
    ? userRow.approval_status.toLowerCase()
    : "approved";

  if (approvalStatus !== "pending") {
    redirect("/dashboard");
  }

  const userEmail = userRow.email || user.email || "";
  const requestedRole = typeof userRow.pending_role === "string"
    ? userRow.pending_role
    : typeof userRow.role === "string"
      ? userRow.role
      : "access";

  let requestDate = "";
  let department = "";
  let designation = "";

  if (requestedRole === "faculty") {
    const { data: facultyRequest } = await supabase
      .from("faculty_requests")
      .select("created_at,department,designation,status")
      .eq("email", userEmail)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    requestDate = facultyRequest?.created_at?.slice(0, 10) ?? "";
    department = facultyRequest?.department ?? "";
    designation = facultyRequest?.designation ?? "";
  } else {
    const { data: librarianRequest } = await supabase
      .from("librarian_requests")
      .select("created_at,status")
      .eq("email", userEmail)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    requestDate = librarianRequest?.created_at?.slice(0, 10) ?? "";
  }

  return (
    <PendingApprovalClient
      userName={userRow.name || "User"}
      userEmail={userEmail}
      requestDate={requestDate}
      requestType={requestedRole}
      department={department}
      designation={designation}
    />
  );
}
