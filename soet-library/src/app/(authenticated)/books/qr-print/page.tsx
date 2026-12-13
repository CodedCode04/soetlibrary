import { redirect } from "next/navigation";
import { getCurrentUser, isStaffRole } from "@/lib/auth/current-user";
import QrPrintClient from "./QrPrintClient";

export default async function BookQrPrintPage() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/auth/login");
  }

  const isStaff = isStaffRole(currentUser.role, currentUser.faculty_privileges_enabled ?? true);
  if (!isStaff) {
    redirect("/books");
  }

  return <QrPrintClient />;
}
