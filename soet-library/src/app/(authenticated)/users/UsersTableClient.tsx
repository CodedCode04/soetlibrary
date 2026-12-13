"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";

type UserRow = {
  id: string;
  name?: string | null;
  email?: string | null;
  role?: string | null;
  is_active?: boolean | null;
  branch?: string | null;
  department?: string | null;
  batch?: string | null;
  faculty_privileges_enabled?: boolean | null;
};

type UsersTableClientProps = {
  users: UserRow[];
  currentUserId: string;
  currentUserRole: string;
};

export default function UsersTableClient({ users, currentUserId, currentUserRole }: UsersTableClientProps) {
  const router = useRouter();
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const canAdmin = currentUserRole === "admin";
  const canStaff = currentUserRole === "admin" || currentUserRole === "librarian" || currentUserRole === "faculty";

  const getToken = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  };

  const updateRole = async (userId: string, role: string) => {
    const token = await getToken();
    if (!token) {
      toast.error("Session expired. Please login again.");
      return;
    }

    setBusyUserId(userId);
    try {
      const response = await fetch(`/api/users/${userId}/role`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to update role.");
      }
      toast.success("Role updated.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update role.");
    } finally {
      setBusyUserId(null);
    }
  };

  const toggleStatus = async (userId: string, currentActive: boolean) => {
    const token = await getToken();
    if (!token) {
      toast.error("Session expired. Please login again.");
      return;
    }

    setBusyUserId(userId);
    try {
      const response = await fetch(`/api/users/${userId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_active: !currentActive }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to update status.");
      }
      toast.success(`User ${currentActive ? "deactivated" : "activated"}.`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update status.");
    } finally {
      setBusyUserId(null);
    }
  };

  const removeUser = async (userId: string, label: string) => {
    if (!window.confirm(`Remove ${label}? They can be restored later from Removed Users.`)) {
      return;
    }

    const token = await getToken();
    if (!token) {
      toast.error("Session expired. Please login again.");
      return;
    }

    setBusyUserId(userId);
    try {
      const response = await fetch(`/api/users/${userId}/remove`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to remove user.");
      }
      toast.success("User removed.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to remove user.");
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div className="card shadow">
      <div className="card-body">
        <div className="table-responsive">
          <table className="table table-hover">
            <thead className="table-light">
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Branch</th>
                <th>Batch</th>
                <th className="no-print">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr><td colSpan={7} className="text-center text-muted">No users found</td></tr>
              ) : (
                users.map((user) => {
                  const role = (user.role ?? "student").toLowerCase();
                  const isCurrent = user.id === currentUserId;
                  const isAdminUser = role === "admin";
                  const canManageAdmin = canAdmin || !isAdminUser;
                  const allowActions = canStaff && !isCurrent && canManageAdmin;
                  const busy = busyUserId === user.id;

                  return (
                    <tr key={user.id}>
                      <td>
                        <Link href={`/users/${user.id}`} className="text-decoration-none">
                          {user.name ?? "N/A"}
                        </Link>
                      </td>
                      <td>{user.email ?? "-"}</td>
                      <td>
                        {role === "admin" ? (
                          <span className="badge bg-danger">Admin</span>
                        ) : role === "faculty" ? (
                          <>
                            <span className="badge bg-success">Faculty</span>
                            {user.faculty_privileges_enabled === false && (
                              <div className="small text-muted mt-1">(Normal Mode)</div>
                            )}
                          </>
                        ) : (
                          <select
                            className="form-select form-select-sm"
                            style={{ width: "auto" }}
                            value={role === "user" ? "student" : role}
                            onChange={(event) => void updateRole(user.id, event.target.value)}
                            disabled={busy || isCurrent || !canStaff}
                          >
                            <option value="student">Student</option>
                            <option value="librarian">Librarian</option>
                          </select>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${user.is_active === false ? "bg-secondary" : "bg-success"}`}>
                          {user.is_active === false ? "Inactive" : "Active"}
                        </span>
                      </td>
                      <td>{user.branch ?? user.department ?? "-"}</td>
                      <td>{user.batch ?? "-"}</td>
                      <td className="no-print">
                        {isCurrent ? (
                          <span className="text-muted">Current User</span>
                        ) : (
                          <div className="btn-group btn-group-sm">
                            <Link href={`/users/${user.id}`} className="btn btn-outline-primary" title="View/Edit Profile">
                              <i className="bi bi-eye" aria-hidden="true" />
                            </Link>
                            <button
                              type="button"
                              className={`btn btn-outline-${user.is_active === false ? "success" : "warning"}`}
                              title={user.is_active === false ? "Activate" : "Deactivate"}
                              disabled={!allowActions || busy}
                              onClick={() => void toggleStatus(user.id, user.is_active !== false)}
                            >
                              <i className={`bi bi-${user.is_active === false ? "play" : "pause"}`} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              title="Remove User"
                              disabled={!allowActions || busy}
                              onClick={() => void removeUser(user.id, user.name ?? user.email ?? "this user")}
                            >
                              <i className="bi bi-trash" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
