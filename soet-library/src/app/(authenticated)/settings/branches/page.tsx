"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";

type Branch = { id: string; name: string; code?: string | null; is_active?: boolean };

export default function BranchesSettingsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Branch[]>([]);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");

  const load = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;

    const response = await fetch("/api/settings/branches", {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    const payload = (await response.json()) as { branches?: Branch[]; error?: string };
    if (!response.ok) {
      toast.error(payload.error || "Failed to load branches.");
      return;
    }

    setRows(payload.branches ?? []);
  };

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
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
      const staff = role === "admin" || role === "librarian" || (role === "faculty" && facultyEnabled);
      if (!staff) {
        router.replace("/dashboard");
        return;
      }
      await load();
    };
    void init();
  }, [router]);

  const addBranch = async () => {
    if (!name.trim() || !code.trim()) {
      toast.warning("Branch code and name are required.");
      return;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;

    const response = await fetch("/api/settings/branches", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ code, name }),
    });

    const payload = (await response.json()) as { success?: boolean; error?: string };
    if (!response.ok || !payload.success) {
      toast.error(payload.error || "Create failed.");
      return;
    }

    setName("");
    setCode("");
    toast.success("Branch added.");
    await load();
  };

  const deleteBranch = async (id: string) => {
    if (!confirm("Delete branch?")) return;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;

    const response = await fetch(`/api/settings/branches/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    const payload = (await response.json()) as { success?: boolean; error?: string };
    if (!response.ok || !payload.success) {
      toast.error(payload.error || "Delete failed.");
      return;
    }
    toast.success("Branch deleted.");
    await load();
  };

  return (
    <section>
      <h1 className="h3 mb-3">Manage Branches</h1>
      <div className="card shadow-sm p-3 mb-3 no-print">
        <div className="row g-2">
          <div className="col-md-5"><input className="form-control" placeholder="Branch name" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="col-md-3"><input className="form-control" placeholder="Code (e.g. CE-BTech)" value={code} onChange={(e) => setCode(e.target.value)} /></div>
          <div className="col-md-2"><button className="btn btn-primary w-100" type="button" onClick={addBranch}>Add</button></div>
        </div>
      </div>
      <div className="card shadow-sm">
        <div className="table-responsive">
          <table className="table mb-0"><thead><tr><th>Code</th><th>Name</th><th>Status</th><th className="no-print">Actions</th></tr></thead><tbody>{rows.length === 0 ? <tr><td colSpan={4} className="text-center py-4 text-muted">No branches.</td></tr> : rows.map((row) => <tr key={row.id}><td>{row.code ?? "-"}</td><td>{row.name}</td><td><span className={`badge ${row.is_active === false ? "bg-secondary" : "bg-success"}`}>{row.is_active === false ? "Inactive" : "Active"}</span></td><td className="no-print"><button className="btn btn-sm btn-outline-danger" onClick={() => deleteBranch(row.id)}>Delete</button></td></tr>)}</tbody></table>
        </div>
      </div>
    </section>
  );
}
