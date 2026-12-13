"use client";

import { useMemo, useState } from "react";
import { toast } from "@/components/ui/Toast";
import { supabase } from "@/lib/supabase/client";
import ExportButtons from "../issued/ExportButtons";

type UserStatsItem = {
  user: {
    id: string;
    name: string | null;
    email: string | null;
    phone: string | null;
    roll_number: string | null;
    branch: string | null;
    current_semester: number | null;
    role: string | null;
    is_active: boolean | null;
  };
  total_borrowed: number;
  currently_borrowed: number;
  overdue: number;
};

type Props = {
  initialStats: UserStatsItem[];
  initialBranches: string[];
  initialFilters: {
    branch: string;
    semester: string;
    role: string;
    from: string;
    to: string;
  };
};

function roleBadgeClass(role: string | null) {
  const normalized = (role || "student").toLowerCase();
  if (normalized === "admin") return "bg-danger";
  if (normalized === "librarian") return "bg-info";
  return "bg-primary";
}

function roleLabel(role: string | null) {
  const normalized = (role || "student").toLowerCase();
  if (normalized === "user") return "Student";
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

export default function UserActivityClient({ initialStats, initialBranches, initialFilters }: Props) {
  const [stats, setStats] = useState<UserStatsItem[]>(initialStats);
  const [branches, setBranches] = useState<string[]>(initialBranches);
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(false);

  const exportRows = useMemo(() => {
    return [
      ["Name", "Email", "Branch", "Semester", "Role", "Total Borrowed", "Currently Borrowed", "Overdue", "Status"],
      ...stats.map((item) => [
        item.user.name || "N/A",
        item.user.email || "N/A",
        item.user.branch || "N/A",
        item.user.current_semester ? String(item.user.current_semester) : "N/A",
        roleLabel(item.user.role),
        String(item.total_borrowed),
        String(item.currently_borrowed),
        String(item.overdue),
        item.user.is_active ? "Active" : "Inactive",
      ]),
    ];
  }, [stats]);

  const csvHref = useMemo(() => {
    const csv = exportRows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    return `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
  }, [exportRows]);

  const runFilter = async (override?: Partial<typeof filters>) => {
    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Session expired. Please login again.");
      }

      const resolved = { ...filters, ...(override ?? {}) };

      const params = new URLSearchParams();
      if (resolved.branch) params.set("branch", resolved.branch);
      if (resolved.semester) params.set("semester", resolved.semester);
      if (resolved.role) params.set("role", resolved.role);
      if (resolved.from) params.set("from", resolved.from);
      if (resolved.to) params.set("to", resolved.to);

      const response = await fetch(`/api/reports/user-activity?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error || "Failed to load user activity.");
      }

      const payload = (await response.json()) as { user_stats?: UserStatsItem[]; branches?: string[] };
      setStats(payload.user_stats ?? []);
      setBranches(payload.branches ?? []);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to load user activity.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = async () => {
    const nextFilters = { ...filters, branch: "", semester: "", role: "" };
    setFilters(nextFilters);
    await runFilter(nextFilters);
  };

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2><i className="bi bi-people"></i> User Activity Report</h2>
        <ExportButtons csvHref={csvHref} rows={exportRows} title="User Activity Report" />
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-md-3">
              <label className="form-label small text-muted">Branch</label>
              <select className="form-select" value={filters.branch} onChange={(e) => setFilters((prev) => ({ ...prev, branch: e.target.value }))}>
                <option value="">All Branches</option>
                {branches.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small text-muted">Semester</label>
              <select className="form-select" value={filters.semester} onChange={(e) => setFilters((prev) => ({ ...prev, semester: e.target.value }))}>
                <option value="">All Semesters</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={String(sem)}>Sem {sem}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small text-muted">Role</label>
              <select className="form-select" value={filters.role} onChange={(e) => setFilters((prev) => ({ ...prev, role: e.target.value }))}>
                <option value="">All Roles</option>
                <option value="student">Student</option>
                <option value="librarian">Librarian</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small text-muted">From</label>
              <input type="date" className="form-control" value={filters.from} onChange={(e) => setFilters((prev) => ({ ...prev, from: e.target.value }))} />
            </div>
            <div className="col-md-2">
              <label className="form-label small text-muted">To</label>
              <input type="date" className="form-control" value={filters.to} onChange={(e) => setFilters((prev) => ({ ...prev, to: e.target.value }))} />
            </div>
            <div className="col-md-1 d-grid gap-2">
              <button type="button" className="btn btn-primary" onClick={() => void runFilter()} disabled={loading}>
                <i className="bi bi-filter"></i>
              </button>
              <button type="button" className="btn btn-outline-secondary" onClick={clearFilters} disabled={loading}>
                <i className="bi bi-x-circle"></i>
              </button>
            </div>
            <div className="col-md-2 text-end">
              <span className="badge bg-secondary">{stats.length} users</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow">
        <div className="card-body">
          <div className="table-responsive">
            <table className="table table-hover">
              <thead className="table-light">
                <tr>
                  <th>User Details</th>
                  <th>Contact</th>
                  <th>Role</th>
                  <th>Total Borrowed</th>
                  <th>Currently Borrowed</th>
                  <th>Overdue</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-muted">No users found</td>
                  </tr>
                ) : (
                  stats.map((item) => (
                    <tr key={item.user.id}>
                      <td>
                        <strong>{item.user.name || "N/A"}</strong>
                        {item.user.roll_number ? <><br /><small className="text-muted">{item.user.roll_number}</small></> : null}
                        {item.user.branch ? <><br /><small className="text-muted">{item.user.branch}{item.user.current_semester ? ` | Sem ${item.user.current_semester}` : ""}</small></> : null}
                      </td>
                      <td>
                        <small>{item.user.email || "N/A"}</small>
                        {item.user.phone ? <><br /><small><i className="bi bi-telephone"></i> {item.user.phone}</small></> : null}
                      </td>
                      <td><span className={`badge ${roleBadgeClass(item.user.role)}`}>{roleLabel(item.user.role)}</span></td>
                      <td>{item.total_borrowed}</td>
                      <td>{item.currently_borrowed}</td>
                      <td>{item.overdue > 0 ? <span className="badge bg-danger">{item.overdue}</span> : <span className="text-muted">0</span>}</td>
                      <td><span className={`badge ${item.user.is_active ? "bg-success" : "bg-secondary"}`}>{item.user.is_active ? "Active" : "Inactive"}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
