"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";

type RequestRow = {
  id: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  employee_id?: string | null;
  department?: string | null;
  designation?: string | null;
  reason?: string | null;
  status?: string | null;
  created_at?: string | null;
};

export default function FacultyRequestsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [status, setStatus] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const getToken = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  }, []);

  const loadRows = useCallback(async (activeStatus: string) => {
    setLoading(true);
    try {
      const token = await getToken();
      if (!token) throw new Error("Session expired. Please login again.");

      const response = await fetch(`/api/settings/faculty-requests?status=${encodeURIComponent(activeStatus)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error || "Failed to load requests.");
      }

      const payload = (await response.json()) as { requests?: RequestRow[] };
      setRows(payload.requests ?? []);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to load requests.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    const init = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/auth/login");
        return;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("role,faculty_privileges_enabled")
        .eq("id", user.id)
        .maybeSingle();

      const role = String(profile?.role ?? user.user_metadata?.role ?? "").toLowerCase();
      const facultyEnabled = typeof profile?.faculty_privileges_enabled === "boolean"
        ? profile.faculty_privileges_enabled
        : typeof user.user_metadata?.faculty_privileges_enabled === "boolean"
          ? user.user_metadata.faculty_privileges_enabled
          : true;
      const canReview = role === "admin" || role === "librarian" || (role === "faculty" && facultyEnabled);

      if (!canReview) {
        router.replace("/dashboard");
        return;
      }

      await loadRows("pending");
    };

    void init();
  }, [router, loadRows]);

  const reviewRequest = async (id: string, nextStatus: "approved" | "rejected") => {
    setBusyId(id);
    try {
      const token = await getToken();
      if (!token) throw new Error("Session expired. Please login again.");

      const response = await fetch(`/api/settings/faculty-requests/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error || "Failed to update request.");
      }

      toast.success(`Request ${nextStatus}.`);
      await loadRows(status);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to update request.";
      toast.error(message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Faculty Requests</h1>
        <a href="/settings" className="btn btn-outline-secondary btn-sm">Back to Settings</a>
      </div>

      <div className="card shadow-sm p-3 mb-3">
        <div className="row g-2 align-items-center">
          <div className="col-md-4">
            <label className="form-label mb-1">Filter by Status</label>
            <select
              className="form-select"
              value={status}
              onChange={(event) => {
                const value = event.target.value;
                setStatus(value);
                void loadRows(value);
              }}
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="all">All</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="text-center py-4 text-muted">Loading requests...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-4 text-muted">No requests found.</td></tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.name || "-"}</td>
                    <td>{row.email || "-"}</td>
                    <td>{row.phone || "-"}</td>
                    <td>{row.department || "-"}</td>
                    <td>{row.designation || "-"}</td>
                    <td>{row.reason || "-"}</td>
                    <td><span className={`badge ${row.status === "approved" ? "bg-success" : row.status === "rejected" ? "bg-danger" : "bg-warning text-dark"}`}>{row.status || "pending"}</span></td>
                    <td>{row.created_at ? new Date(row.created_at).toLocaleDateString() : "-"}</td>
                    <td>
                      {row.status === "pending" ? (
                        <div className="btn-group btn-group-sm">
                          <button
                            className="btn btn-outline-success"
                            type="button"
                            onClick={() => void reviewRequest(row.id, "approved")}
                            disabled={busyId === row.id}
                          >Approve</button>
                          <button
                            className="btn btn-outline-danger"
                            type="button"
                            onClick={() => void reviewRequest(row.id, "rejected")}
                            disabled={busyId === row.id}
                          >Reject</button>
                        </div>
                      ) : (
                        <span className="text-muted small">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
