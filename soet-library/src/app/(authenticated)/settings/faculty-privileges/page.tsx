"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";

type FacultyUser = {
  id: string;
  name: string | null;
  email: string;
  department: string | null;
  branch: string | null;
  is_active: boolean;
  approval_status: string;
  faculty_privileges_enabled: boolean;
};

export default function FacultyPrivilegesPage() {
  const router = useRouter();
  const [facultyUsers, setFacultyUsers] = useState<FacultyUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingIds, setUpdatingIds] = useState<Record<string, boolean>>({});

  const getAccessToken = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    return session?.access_token ?? null;
  };

  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/auth/login");
        return;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      const role = String(profile?.role ?? user.user_metadata?.role ?? "").toLowerCase();
      if (role !== "admin") {
        router.replace("/dashboard");
        return;
      }

      try {
        const token = await getAccessToken();
        if (!token) {
          throw new Error("Session expired. Please login again.");
        }

        const response = await fetch("/api/settings/faculty-privileges", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          const payload = (await response.json()) as { error?: string };
          throw new Error(payload.error || "Failed to load faculty users.");
        }

        const payload = (await response.json()) as { faculty?: FacultyUser[] };
        setFacultyUsers(payload.faculty ?? []);
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to load faculty users.";
        toast.error(message);
      } finally {
        setIsLoading(false);
      }
    };

    void init();
  }, [router]);

  const toggleFacultyPrivileges = async (facultyUser: FacultyUser) => {
    setUpdatingIds((prev) => ({ ...prev, [facultyUser.id]: true }));
    try {
      const token = await getAccessToken();
      if (!token) {
        throw new Error("Session expired. Please login again.");
      }

      const nextValue = !facultyUser.faculty_privileges_enabled;
      const response = await fetch(`/api/settings/faculty-privileges/${facultyUser.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ faculty_privileges_enabled: nextValue }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error || "Failed to update faculty privileges.");
      }

      setFacultyUsers((prev) => prev.map((item) => item.id === facultyUser.id
        ? { ...item, faculty_privileges_enabled: nextValue }
        : item));
      toast.success("Faculty privileges updated.");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to update faculty privileges.";
      toast.error(message);
    } finally {
      setUpdatingIds((prev) => ({ ...prev, [facultyUser.id]: false }));
    }
  };

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2><i className="bi bi-lightning-charge-fill text-warning"></i> Faculty Privileges Management</h2>
        <a href="/settings" className="btn btn-outline-secondary">
          <i className="bi bi-arrow-left"></i> Back to Settings
        </a>
      </div>

      <div className="alert alert-info mb-4">
        <i className="bi bi-info-circle-fill"></i>
        <strong> About Faculty Privileges:</strong>
        When enabled, faculty members have the same powers as librarians (can issue/return books, manage users, etc.).
        When disabled, they act as normal students and can only borrow books.
      </div>

      <div className="card shadow">
        <div className="card-header" style={{ background: "linear-gradient(135deg, #36d1dc 0%, #5b86e5 100%)", color: "white" }}>
          <h5 className="mb-0"><i className="bi bi-people-fill"></i> Faculty Members</h5>
        </div>
        <div className="card-body">
          {isLoading ? (
            <div className="text-center py-4 text-muted">Loading faculty members...</div>
          ) : facultyUsers.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-person-x text-muted" style={{ fontSize: "4rem" }}></i>
              <h5 className="text-muted mt-3">No Faculty Members Found</h5>
              <p className="text-muted">Faculty members will appear here once they register and are approved.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Privileges</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {facultyUsers.map((faculty) => (
                    <tr key={faculty.id}>
                      <td>
                        <i className="bi bi-person-circle text-primary me-2"></i>
                        {faculty.name || "N/A"}
                      </td>
                      <td>{faculty.email}</td>
                      <td>{faculty.department || faculty.branch || "-"}</td>
                      <td>
                        {faculty.is_active ? (
                          <span className="badge bg-success">Active</span>
                        ) : (
                          <span className="badge bg-secondary">Inactive</span>
                        )}
                      </td>
                      <td>
                        {faculty.faculty_privileges_enabled ? (
                          <span className="badge bg-info"><i className="bi bi-lightning-charge-fill"></i> Enabled</span>
                        ) : (
                          <span className="badge bg-secondary"><i className="bi bi-lightning-charge"></i> Disabled</span>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-sm ${faculty.faculty_privileges_enabled ? "btn-warning" : "btn-success"}`}
                          onClick={() => void toggleFacultyPrivileges(faculty)}
                          disabled={Boolean(updatingIds[faculty.id])}
                          title={faculty.faculty_privileges_enabled ? "Disable Privileges" : "Enable Privileges"}
                        >
                          {updatingIds[faculty.id] ? (
                            <><span className="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Updating</>
                          ) : faculty.faculty_privileges_enabled ? (
                            <><i className="bi bi-toggle-on"></i> Disable</>
                          ) : (
                            <><i className="bi bi-toggle-off"></i> Enable</>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card mt-4">
        <div className="card-body">
          <h6><i className="bi bi-lightbulb"></i> Legend</h6>
          <div className="row">
            <div className="col-md-6">
              <span className="badge bg-info me-2"><i className="bi bi-lightning-charge-fill"></i> Enabled</span>
              Faculty has full librarian-level powers
            </div>
            <div className="col-md-6">
              <span className="badge bg-secondary me-2"><i className="bi bi-lightning-charge"></i> Disabled</span>
              Faculty has student-level access only
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
