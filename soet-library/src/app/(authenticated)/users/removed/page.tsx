import Link from "next/link";
import { requireStaffUser } from "@/lib/auth/require-staff";
import { supabaseAdmin } from "@/lib/supabase/admin";
import RemovedUsersTableClient from "@/app/(authenticated)/users/RemovedUsersTableClient";

export default async function RemovedUsersPage() {
  await requireStaffUser();

  const { data: users } = await supabaseAdmin
    .from("users")
    .select("id,name,email,branch,department,batch,role,is_active")
    .eq("is_removed", true)
    .order("name", { ascending: true });

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0"><i className="bi bi-trash me-2" aria-hidden="true" />Removed Users</h1>
        <Link href="/users" className="btn btn-outline-secondary">
          <i className="bi bi-arrow-left me-1" aria-hidden="true" /> Back
        </Link>
      </div>

      <p className="text-muted mb-3">
        <i className="bi bi-people me-1" aria-hidden="true" />Showing <strong>{users?.length ?? 0}</strong> users
      </p>

      <RemovedUsersTableClient users={(users ?? []) as Array<{ id: string; name?: string | null; email?: string | null; role?: string | null; is_active?: boolean | null; branch?: string | null; department?: string | null; batch?: string | null }>} />
    </section>
  );
}
