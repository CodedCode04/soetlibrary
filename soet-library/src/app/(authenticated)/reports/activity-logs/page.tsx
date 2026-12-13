import Link from "next/link";
import ExportButtons from "../issued/ExportButtons";
import ActivityLogsClient from "./ActivityLogsClient";
import { requireStaffUser } from "@/lib/auth/require-staff";
import { isAdminRole } from "@/lib/auth/current-user";
import { supabaseAdmin } from "@/lib/supabase/admin";

// ─── Action badge metadata (mirrors old Python template) ──────────────────────
const ACTION_META: Record<string, { icon: string; color: string; label: string }> = {
  SECURITY_LOGIN_SUCCESS:   { icon: "box-arrow-in-right", color: "success",   label: "Login" },
  SECURITY_LOGIN_FAILED:    { icon: "x-circle",           color: "danger",    label: "Failed Login" },
  SECURITY_LOGOUT:          { icon: "box-arrow-right",     color: "secondary", label: "Logout" },
  SECURITY_ROLE_CHANGE:     { icon: "person-gear",         color: "warning",   label: "Role Changed" },
  SECURITY_REQUEST:         { icon: "shield",              color: "info",      label: "Security Request" },
  SECURITY_PASSWORD_CHANGE: { icon: "key",                 color: "primary",   label: "Password Changed" },
  BOOK_ISSUED:              { icon: "book",                color: "primary",   label: "Book Issued" },
  BOOK_RETURNED:            { icon: "book-half",           color: "success",   label: "Book Returned" },
  BOOK_ADDED:               { icon: "plus-circle",         color: "success",   label: "Book Added" },
  BOOK_UPDATED:             { icon: "pencil",              color: "info",      label: "Book Updated" },
  BOOK_DELETED:             { icon: "trash",               color: "danger",    label: "Book Deleted" },
  USER_CREATED:             { icon: "person-plus",         color: "success",   label: "User Created" },
  USER_UPDATED:             { icon: "person-gear",         color: "info",      label: "User Updated" },
  USER_DELETED:             { icon: "person-x",            color: "danger",    label: "User Deleted" },
};

function getActionMeta(action: string | null) {
  if (!action) return { icon: "activity", color: "secondary", label: "Unknown" };
  return (
    ACTION_META[action] ?? {
      icon: "activity",
      color: "secondary",
      label: action.replace(/^SECURITY_/, "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    }
  );
}

type PageProps = {
  searchParams: Promise<{ action?: string; user?: string; page?: string }>;
};

export type LogRow = {
  id: string;
  user_id: string | null;
  action: string | null;
  details: string | null;
  ip_address: string | null;
  created_at: string | null;
  who: string | null;
  actionMeta: { icon: string; color: string; label: string };
};

export default async function ActivityLogsReportPage({ searchParams }: PageProps) {
  const currentUser = await requireStaffUser();
  const isAdmin = isAdminRole(currentUser.role);

  if (!isAdmin) {
    return (
      <section>
        <div className="alert alert-danger">
          <i className="bi bi-shield-exclamation me-2" />
          Access denied. Admin privileges required to view activity logs.
        </div>
      </section>
    );
  }

  const params          = await searchParams;
  const actionFilter    = params.action ?? "";
  const userFilter      = params.user ?? "";
  const page            = Math.max(1, parseInt(params.page ?? "1", 10) || 1);
  const perPage         = 25;

  // ── Fetch logs with pagination ─────────────────────────────────────────────
  let baseQuery = supabaseAdmin
    .from("activity_logs")
    .select("id,user_id,action,details,ip_address,created_at", { count: "exact" })
    .order("created_at", { ascending: false });

  if (actionFilter) baseQuery = baseQuery.eq("action", actionFilter);
  if (userFilter) baseQuery = baseQuery.eq("user_id", userFilter);

  const rangeStart = (page - 1) * perPage;
  const rangeEnd = rangeStart + perPage - 1;

  const { data: pagedRaw, count } = await baseQuery.range(rangeStart, rangeEnd);
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / perPage));

  // ── Resolve user names ─────────────────────────────────────────────────────
  const userIds = Array.from(new Set((pagedRaw ?? []).map((r) => r.user_id).filter(Boolean) as string[]));
  const { data: usersRaw } = userIds.length
    ? await supabaseAdmin.from("users").select("id,name,email").in("id", userIds).order("name", { ascending: true })
    : { data: [] as { id: string; name?: string | null; email?: string | null }[] };

  const userMap = new Map((usersRaw ?? []).map((u) => [u.id, u.name ?? u.email ?? "Unknown"]));

  // ── Distinct actions for dropdown ──────────────────────────────────────────
  const { data: actionsRaw } = await supabaseAdmin.from("activity_logs").select("action");
  const actions = Array.from(
    new Set((actionsRaw ?? []).map((r) => r.action).filter(Boolean) as string[])
  ).sort();

  // ── Enrich rows ────────────────────────────────────────────────────────────
  const enrichedRows: LogRow[] = (pagedRaw ?? []).map((r) => ({
    id:         r.id,
    user_id:    r.user_id,
    action:     r.action,
    details:    r.details,
    ip_address: r.ip_address,
    created_at: r.created_at,
    who:        r.user_id ? (userMap.get(r.user_id) ?? null) : null,
    actionMeta: getActionMeta(r.action),
  }));

  // ── User list for filter dropdown ──────────────────────────────────────────
  const { data: allUsers } = await supabaseAdmin
    .from("users")
    .select("id,name,email")
    .eq("is_removed", false)
    .order("name", { ascending: true })
    .limit(2000);

  const userList = (allUsers ?? []).map((u) => ({
    id: u.id,
    label: u.name ?? u.email ?? u.id,
  }));

  // ── Export (CSV) ───────────────────────────────────────────────────────────
  const csvRows: Array<Array<string | number>> = [
    ["When", "Who", "Action", "What Happened", "From"],
    ...enrichedRows.map((row) => [
      row.created_at ?? "",
      row.who ?? row.user_id ?? "System",
      row.action ?? "",
      row.details ?? "",
      row.ip_address ?? "",
    ]),
  ];
  const csvContent = csvRows
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const csvHref = `data:text/csv;charset=utf-8,${encodeURIComponent(csvContent)}`;

  // ── Pagination href helper ─────────────────────────────────────────────────
  const pageHref = (p: number) => {
    const q = new URLSearchParams();
    if (actionFilter) q.set("action", actionFilter);
    if (userFilter)   q.set("user", userFilter);
    q.set("page", String(p));
    return `/reports/activity-logs?${q.toString()}`;
  };

  const pageNumbers = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (n) => n >= page - 2 && n <= page + 2,
  );

  return (
    <section>
      {/* ── Header row: title left, Clear All + Export right ── */}
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h2 className="h3 mb-0">
          <i className="bi bi-journal-text me-2" />Activity Logs
        </h2>
        <div className="d-flex gap-2">
          {/* Export dropdown (CSV / Excel / PDF) */}
          <ExportButtons csvHref={csvHref} rows={csvRows} title="Activity Logs Report" />
          {/* Clear All Logs — client button + modal handled in ActivityLogsClient */}
          <ActivityLogsClient isAdmin={isAdmin} showClearButton />
        </div>
      </div>

      <p className="text-muted small mb-3">
        Showing {enrichedRows.length} of {total} entries
        {actionFilter && <> · Action: <span className="badge bg-secondary ms-1">{actionFilter}</span></>}
      </p>

      {/* ── Filters ── */}
      <div className="card shadow mb-4">
        <div className="card-body">
          <form method="get" className="row g-3">
            <div className="col-md-4">
              <label className="form-label small text-muted">Filter by Action</label>
              <select className="form-select" name="action" defaultValue={actionFilter}>
                <option value="">All Actions</option>
                {actions.map((a) => (
                  <option key={a} value={a}>{getActionMeta(a).label}</option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small text-muted">Filter by User</label>
              <select className="form-select" name="user" defaultValue={userFilter}>
                <option value="">All Users</option>
                {userList.map((u) => (
                  <option key={u.id} value={u.id}>{u.label}</option>
                ))}
              </select>
            </div>
            <div className="col-md-4 d-flex align-items-end gap-2">
              <button type="submit" className="btn btn-primary">
                <i className="bi bi-filter me-1" />Filter
              </button>
              {(actionFilter || userFilter) && (
                <Link href="/reports/activity-logs" className="btn btn-outline-secondary">
                  <i className="bi bi-x-circle me-1" />Clear
                </Link>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* ── Logs table ── */}
      <div className="card shadow">
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: 140 }}>When</th>
                <th style={{ width: 150 }}>Who</th>
                <th style={{ width: 160 }}>Action</th>
                <th>What Happened</th>
                <th style={{ width: 130 }}>From</th>
                <th style={{ width: 60 }}>Del</th>
              </tr>
            </thead>
            <tbody>
              {enrichedRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-5">
                    <i className="bi bi-inbox fs-1 d-block mb-2" />
                    No activity logs found
                  </td>
                </tr>
              ) : (
                enrichedRows.map((row) => {
                  const dt       = row.created_at ? new Date(row.created_at) : null;
                  const dateStr  = dt ? `${String(dt.getDate()).padStart(2,"0")}/${String(dt.getMonth()+1).padStart(2,"0")}/${dt.getFullYear()}` : "N/A";
                  const timeStr  = dt ? dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "";
                  const isLocal  = row.ip_address === "127.0.0.1" || row.ip_address === "::1";

                  return (
                    <tr key={row.id}>
                      {/* When */}
                      <td>
                        <small>
                          <i className="bi bi-calendar3 text-muted me-1" />{dateStr}<br />
                          <i className="bi bi-clock text-muted me-1" />{timeStr}
                        </small>
                      </td>

                      {/* Who */}
                      <td>
                        {row.who ? (
                          <><i className="bi bi-person-circle text-primary me-1" /><strong>{row.who}</strong></>
                        ) : (
                          <><i className="bi bi-robot text-muted me-1" /><span className="text-muted">System</span></>
                        )}
                      </td>

                      {/* Action badge */}
                      <td>
                        <span className={`badge bg-${row.actionMeta.color}`}>
                          <i className={`bi bi-${row.actionMeta.icon} me-1`} />
                          {row.actionMeta.label}
                        </span>
                      </td>

                      {/* Details */}
                      <td>
                        {row.details
                          ? <span className="text-dark">{row.details}</span>
                          : <span className="text-muted">-</span>}
                      </td>

                      {/* IP */}
                      <td>
                        {row.ip_address ? (
                          <small className="text-muted">
                            <i className="bi bi-geo-alt me-1" />
                            {isLocal ? "Local" : row.ip_address}
                          </small>
                        ) : (
                          <small className="text-muted">-</small>
                        )}
                      </td>

                      {/* Delete single row — client component handles confirm + fetch */}
                      <td>
                        <ActivityLogsClient isAdmin={isAdmin} logId={row.id} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="card-footer">
            <nav aria-label="Activity log pagination">
              <ul className="pagination justify-content-center mb-0">
                <li className={`page-item ${page <= 1 ? "disabled" : ""}`}>
                  <Link className="page-link" href={pageHref(Math.max(1, page - 1))}>Previous</Link>
                </li>
                {page > 3 && (
                  <>
                    <li className="page-item"><Link className="page-link" href={pageHref(1)}>1</Link></li>
                    <li className="page-item disabled"><span className="page-link">…</span></li>
                  </>
                )}
                {pageNumbers.map((n) => (
                  <li key={n} className={`page-item ${n === page ? "active" : ""}`}>
                    <Link className="page-link" href={pageHref(n)}>{n}</Link>
                  </li>
                ))}
                {page < pages - 2 && (
                  <>
                    <li className="page-item disabled"><span className="page-link">…</span></li>
                    <li className="page-item"><Link className="page-link" href={pageHref(pages)}>{pages}</Link></li>
                  </>
                )}
                <li className={`page-item ${page >= pages ? "disabled" : ""}`}>
                  <Link className="page-link" href={pageHref(Math.min(pages, page + 1))}>Next</Link>
                </li>
              </ul>
            </nav>
          </div>
        )}
      </div>

      {/* ── Clear Rate Limit section ── */}
      <div className="card shadow mt-4">
        <div className="card-header bg-light">
          <h5 className="mb-0"><i className="bi bi-shield-exclamation me-2" />Clear Rate Limit</h5>
        </div>
        <div className="card-body">
          <p className="text-muted mb-3">
            Clear failed login rate limiting for a user to unlock accounts temporarily blocked
            after too many failed login attempts.
          </p>
          <ActivityLogsClient isAdmin={isAdmin} showRateLimitForm />
        </div>
      </div>
    </section>
  );
}
