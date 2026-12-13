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
};

type RemovedUsersTableClientProps = {
  users: UserRow[];
};

function roleBadge(role: string) {
  if (role === "admin") return "bg-danger";
  if (role === "librarian") return "bg-primary";
  if (role === "faculty") return "bg-success";
  return "bg-secondary";
}

export default function RemovedUsersTableClient({ users }: RemovedUsersTableClientProps) {
  const router = useRouter();
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const getToken = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  };

  const restoreUser = async (userId: string, label: string) => {
    if (!window.confirm(`Restore ${label}?`)) {
      return;
    }

    const token = await getToken();
    if (!token) {
      toast.error("Session expired. Please login again.");
      return;
    }

    setBusyUserId(userId);
    try {
      const response = await fetch(`/api/users/${userId}/restore`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to restore user.");
      }
      toast.success("User restored.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to restore user.");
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
                  const busy = busyUserId === user.id;

                  return (
                    <tr key={user.id}>
                      <td>
                        <Link href={`/users/${user.id}`} className="text-decoration-none">
                          {user.name ?? "N/A"}
                        </Link>
                      </td>
                      <td>{user.email ?? "-"}</td>
                      <td><span className={`badge ${roleBadge(role)}`}>{role}</span></td>
                      <td>
                        <span className={`badge ${user.is_active === false ? "bg-secondary" : "bg-success"}`}>
                          {user.is_active === false ? "Inactive" : "Active"}
                        </span>
                      </td>
                      <td>{user.branch ?? user.department ?? "-"}</td>
                      <td>{user.batch ?? "-"}</td>
                      <td className="no-print">
                        <div className="btn-group btn-group-sm">
                          <Link href={`/users/${user.id}`} className="btn btn-outline-primary" title="View Profile">
                            <i className="bi bi-eye" aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            className="btn btn-outline-success"
                            title="Restore User"
                            disabled={busy}
                            onClick={() => void restoreUser(user.id, user.name ?? user.email ?? "this user")}
                          >
                            <i className="bi bi-arrow-counterclockwise" aria-hidden="true" />
                          </button>
                        </div>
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
