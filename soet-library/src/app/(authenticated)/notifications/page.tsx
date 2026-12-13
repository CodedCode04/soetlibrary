import { redirect } from "next/navigation";
import { getCurrentUser, isStaffRole } from "@/lib/auth/current-user";
import NotificationsClient from "./NotificationsClient";

export default async function NotificationsPage() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/auth/login");
  }

  const canSend = isStaffRole(currentUser.role, currentUser.faculty_privileges_enabled ?? true);

  return <NotificationsClient canSend={canSend} />;
}
