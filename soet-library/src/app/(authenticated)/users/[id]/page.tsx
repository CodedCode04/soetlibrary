"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";

type UserRow = {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  roll_number?: string;
  student_id?: string;
  course?: string;
  branch?: string;
  current_year?: number;
  current_semester?: number;
  batch?: string;
  role?: string;
  department?: string;
  admission_year?: number;
  graduation_year?: number;
  approval_status?: string;
  profile_completed?: boolean;
};

export default function UserDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const userId = params.id;

  const [canEditRole, setCanEditRole] = useState(false);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<UserRow | null>(null);
  const [history, setHistory] = useState<Array<{ id: string; status: string; borrow_date?: string; due_date?: string }>>([]);

  useEffect(() => {
    const load = async () => {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      if (!authUser) {
        router.replace("/auth/login");
        return;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("role,faculty_privileges_enabled")
        .eq("id", authUser.id)
        .maybeSingle();

      const role = String(profile?.role ?? authUser.user_metadata?.role ?? "").toLowerCase();
      const facultyEnabled = typeof profile?.faculty_privileges_enabled === "boolean"
        ? profile.faculty_privileges_enabled
        : typeof authUser.user_metadata?.faculty_privileges_enabled === "boolean"
          ? authUser.user_metadata.faculty_privileges_enabled
          : true;
      const staff = role === "admin" || role === "librarian" || (role === "faculty" && facultyEnabled);

      if (!staff) {
        router.replace("/dashboard");
        return;
      }

      setCanEditRole(role === "admin");

      const [{ data: userRow }, { data: txRows }] = await Promise.all([
        supabase.from("users").select("*").eq("id", userId).maybeSingle(),
        supabase.from("transactions").select("id,status,borrow_date,due_date").eq("user_id", userId).order("borrow_date", { ascending: false }).limit(20),
      ]);

      if (!userRow) {
        toast.error("User not found.");
        router.replace("/users");
        return;
      }

      setUser(userRow as UserRow);
      setHistory((txRows ?? []) as Array<{ id: string; status: string; borrow_date?: string; due_date?: string }>);
      setReady(true);
    };

    void load();
  }, [router, userId]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user) return;
    setSaving(true);

    const { error } = await supabase
      .from("users")
      .update({
        name: user.name,
        phone: user.phone,
        roll_number: user.roll_number,
        student_id: user.student_id,
        course: user.course,
        branch: user.branch,
        current_year: user.current_year,
        current_semester: user.current_semester,
        batch: user.batch,
        role: canEditRole ? user.role : undefined,
      })
      .eq("id", user.id);

    setSaving(false);

    if (error) {
      toast.error(error.message || "Update failed.");
      return;
    }

    toast.success("User updated successfully.");
  };

  if (!ready || !user) {
    return <div className="text-center py-5">Loading user profile...</div>;
  }

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">User Profile</h1>
        <button type="button" className="btn btn-outline-secondary" onClick={() => router.push("/users")}>Back</button>
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-header bg-primary text-white">Edit User</div>
        <div className="card-body">
          <form className="row g-3" onSubmit={handleSave}>
            <div className="col-md-6"><label className="form-label">Name</label><input className="form-control" value={user.name ?? ""} onChange={(e) => setUser({ ...user, name: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label">Email</label><input className="form-control" value={user.email ?? ""} readOnly /></div>
            <div className="col-md-4"><label className="form-label">Phone</label><input className="form-control" value={user.phone ?? ""} onChange={(e) => setUser({ ...user, phone: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label">Roll Number</label><input className="form-control" value={user.roll_number ?? ""} onChange={(e) => setUser({ ...user, roll_number: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label">Student ID</label><input className="form-control" value={user.student_id ?? ""} onChange={(e) => setUser({ ...user, student_id: e.target.value })} /></div>
            <div className="col-md-3"><label className="form-label">Course</label><input className="form-control" value={user.course ?? ""} onChange={(e) => setUser({ ...user, course: e.target.value })} /></div>
            <div className="col-md-3"><label className="form-label">Branch</label><input className="form-control" value={user.branch ?? ""} onChange={(e) => setUser({ ...user, branch: e.target.value })} /></div>
            <div className="col-md-2"><label className="form-label">Year</label><input type="number" className="form-control" value={user.current_year ?? ""} onChange={(e) => setUser({ ...user, current_year: Number(e.target.value) })} /></div>
            <div className="col-md-2"><label className="form-label">Semester</label><input type="number" className="form-control" value={user.current_semester ?? ""} onChange={(e) => setUser({ ...user, current_semester: Number(e.target.value) })} /></div>
            <div className="col-md-2"><label className="form-label">Batch</label><input className="form-control" value={user.batch ?? ""} onChange={(e) => setUser({ ...user, batch: e.target.value })} /></div>
            <div className="col-md-3">
              <label className="form-label">Role</label>
              <select className="form-select" value={user.role ?? "student"} onChange={(e) => setUser({ ...user, role: e.target.value })} disabled={!canEditRole}>
                <option value="student">student</option>
                <option value="faculty">faculty</option>
                <option value="librarian">librarian</option>
                <option value="admin">admin</option>
              </select>
            </div>
            <div className="col-12"><button className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</button></div>
          </form>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-header bg-primary text-white">Activity History</div>
        <div className="table-responsive">
          <table className="table mb-0">
            <thead><tr><th>Transaction ID</th><th>Status</th><th>Issue Date</th><th>Due Date</th></tr></thead>
            <tbody>
              {history.length === 0 ? (
                <tr><td colSpan={4} className="text-center py-4 text-muted">No activity found.</td></tr>
              ) : (
                history.map((item) => (
                  <tr key={item.id}>
                    <td className="small">{item.id.slice(0, 8)}...</td>
                    <td>{item.status}</td>
                    <td>{item.borrow_date ? new Date(item.borrow_date).toLocaleDateString() : "-"}</td>
                    <td>{item.due_date ? new Date(item.due_date).toLocaleDateString() : "-"}</td>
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
