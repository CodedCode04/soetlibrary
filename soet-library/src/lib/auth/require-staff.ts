import "server-only";

import { redirect } from "next/navigation";
import { getCurrentUser, isStaffRole } from "@/lib/auth/current-user";

export async function requireStaffUser() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/auth/login");
  }

  if (currentUser.is_removed || currentUser.is_active === false) {
    if (currentUser.role === "faculty") {
      redirect("/auth/request-faculty-access?reason=reactivate");
    }
    if (currentUser.role === "librarian") {
      redirect("/auth/request-librarian-access?reason=reactivate");
    }
    redirect("/auth/complete-profile?reason=reactivate");
  }

  if (!isStaffRole(currentUser.role, currentUser.faculty_privileges_enabled ?? true)) {
    redirect("/dashboard");
  }

  return currentUser;
}
