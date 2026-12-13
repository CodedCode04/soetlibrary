import Link from "next/link";
import { requireStaffUser } from "@/lib/auth/require-staff";
import { supabaseAdmin } from "@/lib/supabase/admin";
import UsersTableClient from "@/app/(authenticated)/users/UsersTableClient";

type UsersPageProps = {
  searchParams: Promise<{
    branch?: string;
    batch?: string;
    role?: string;
    q?: string;
    graduated?: string;
    page?: string;
  }>;
};

const PAGE_SIZE = 20;

export default async function UsersPage({ searchParams }: UsersPageProps) {
  const currentUser = await requireStaffUser();
  const params = await searchParams;

  const branch = (params.branch ?? "").trim();
  const batch = (params.batch ?? "").trim();
  const role = (params.role ?? "").trim();
  const q = (params.q ?? "").trim();
  const showGraduated = params.graduated === "1";
  const page = Math.max(1, Number(params.page ?? "1"));
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabaseAdmin
    .from("users")
    .select("id,name,email,roll_number,branch,department,batch,role,graduation_year,is_removed,is_active,faculty_privileges_enabled", { count: "exact" })
    .eq("is_removed", false)
    .order("name", { ascending: true })
    .range(from, to);

  if (branch) query = query.eq("branch", branch);
  if (batch) query = query.eq("batch", batch);
  if (role) query = query.eq("role", role);
  const currentYear = new Date().getFullYear();
  if (!showGraduated) query = query.or(`graduation_year.is.null,graduation_year.gte.${currentYear}`);
  if (q) query = query.or(`name.ilike.%${q}%,email.ilike.%${q}%,roll_number.ilike.%${q}%`);

  const [
    { data: users, count },
    { data: branches },
    { data: batches },
    librarianRequests,
    facultyRequests,
  ] = await Promise.all([
    query,
    supabaseAdmin.from("users").select("branch").not("branch", "is", null).eq("is_removed", false),
    supabaseAdmin.from("users").select("batch").not("batch", "is", null).eq("is_removed", false),
    supabaseAdmin.from("librarian_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabaseAdmin.from("faculty_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const branchOptions = Array.from(new Set((branches ?? []).map((item) => item.branch).filter(Boolean))).sort();
  const batchOptions = Array.from(new Set((batches ?? []).map((item) => item.batch).filter(Boolean))).sort();
  const pendingLibrarian = librarianRequests.count ?? 0;
  const pendingFaculty = facultyRequests.count ?? 0;
  const showRequests = currentUser.role === "admin" || currentUser.role === "faculty";
  const isFiltered = Boolean(branch || batch || role || q);

  return (
    <section>
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-3 gap-2">
        <h1 className="h3 mb-0"><i className="bi bi-people me-2" aria-hidden="true" />Manage Users</h1>
        <div className="d-flex flex-wrap gap-2">
          {showRequests ? (
            <>
              <Link href="/settings/librarian-requests" className="btn btn-info">
                <i className="bi bi-person-badge me-1" aria-hidden="true" /> Librarian Requests
                {pendingLibrarian > 0 ? <span className="badge bg-danger ms-2">{pendingLibrarian}</span> : null}
              </Link>
              <Link href="/settings/faculty-requests" className="btn btn-success">
                <i className="bi bi-mortarboard me-1" aria-hidden="true" /> Faculty Requests
                {pendingFaculty > 0 ? <span className="badge bg-danger ms-2">{pendingFaculty}</span> : null}
              </Link>
            </>
          ) : null}
          <Link href="/users/removed" className="btn btn-outline-secondary">
            <i className="bi bi-trash me-1" aria-hidden="true" /> Removed Users
          </Link>
          <Link href="/auth/register" className="btn btn-primary">
            <i className="bi bi-person-plus me-1" aria-hidden="true" /> Add User
          </Link>
        </div>
      </div>

      <form className="card shadow mb-4" method="get">
        <div className="card-body">
        <div className="row g-3 align-items-end">
          <div className="col-md-3">
            <label className="form-label"><i className="bi bi-search me-1" aria-hidden="true" />Search</label>
            <input name="q" className="form-control" defaultValue={q} placeholder="Name, email, roll no..." />
          </div>
          <div className="col-md-2">
            <label className="form-label"><i className="bi bi-building me-1" aria-hidden="true" />Branch</label>
            <select name="branch" defaultValue={branch} className="form-select">
              <option value="">All Branches</option>
              {branchOptions.map((item) => <option value={item} key={item}>{item}</option>)}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label"><i className="bi bi-calendar me-1" aria-hidden="true" />Batch</label>
            <select name="batch" defaultValue={batch} className="form-select">
              <option value="">All Batches</option>
              {batchOptions.map((item) => <option value={item} key={item}>{item}</option>)}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label"><i className="bi bi-person-badge me-1" aria-hidden="true" />Role</label>
            <select name="role" defaultValue={role} className="form-select">
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="librarian">Librarian</option>
              <option value="faculty">Faculty</option>
              <option value="student">Student</option>
            </select>
          </div>
          <div className="col-md-3 d-flex flex-column">
            <label className="form-label">&nbsp;</label>
            <div>
              <button className="btn btn-primary me-2" type="submit"><i className="bi bi-filter me-1" aria-hidden="true" />Filter</button>
              <Link className="btn btn-outline-secondary" href="/users"><i className="bi bi-x-circle me-1" aria-hidden="true" />Clear</Link>
            </div>
          </div>
          <div className="col-12 mt-2">
            <div className="form-check">
              <input className="form-check-input" type="checkbox" id="graduatedToggle" name="graduated" value="1" defaultChecked={showGraduated} />
              <label className="form-check-label text-muted" htmlFor="graduatedToggle">
                <i className="bi bi-mortarboard me-1" aria-hidden="true" />Show graduated students (batch ended)
              </label>
            </div>
          </div>
        </div>
        </div>
      </form>

      <p className="text-muted mb-3">
        <i className="bi bi-people me-1" aria-hidden="true" />Showing <strong>{users?.length ?? 0}</strong> users
        {isFiltered ? " (filtered)" : null}
        {!showGraduated ? <span className="badge bg-info ms-2"><i className="bi bi-mortarboard" aria-hidden="true" /> Hiding graduated</span> : null}
      </p>
      <UsersTableClient
        users={(users ?? []) as Array<{ id: string; name?: string | null; email?: string | null; role?: string | null; is_active?: boolean | null; branch?: string | null; department?: string | null; batch?: string | null; faculty_privileges_enabled?: boolean | null }>}
        currentUserId={currentUser.id}
        currentUserRole={currentUser.role}
      />

      <nav className="mt-3 no-print">
        <ul className="pagination justify-content-center">
          <li className={`page-item ${page <= 1 ? "disabled" : ""}`}>
            <Link className="page-link" href={`/users?page=${Math.max(1, page - 1)}&branch=${encodeURIComponent(branch)}&batch=${encodeURIComponent(batch)}&role=${encodeURIComponent(role)}&q=${encodeURIComponent(q)}&graduated=${showGraduated ? "1" : ""}`}>Previous</Link>
          </li>
          <li className="page-item active"><span className="page-link">{page}</span></li>
          <li className={`page-item ${page >= totalPages ? "disabled" : ""}`}>
            <Link className="page-link" href={`/users?page=${Math.min(totalPages, page + 1)}&branch=${encodeURIComponent(branch)}&batch=${encodeURIComponent(batch)}&role=${encodeURIComponent(role)}&q=${encodeURIComponent(q)}&graduated=${showGraduated ? "1" : ""}`}>Next</Link>
          </li>
        </ul>
      </nav>
    </section>
  );
}
