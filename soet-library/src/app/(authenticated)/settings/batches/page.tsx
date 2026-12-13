"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";

type Batch = { id: string; batch_year: string; start_year?: number | null; end_year?: number | null; is_active?: boolean | null };

export default function BatchesSettingsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Batch[]>([]);
  const [startYear, setStartYear] = useState("");

  const load = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;

    const response = await fetch("/api/settings/batches", {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    const payload = (await response.json()) as { batches?: Batch[]; error?: string };
    if (!response.ok) {
      toast.error(payload.error || "Failed to load batches.");
      return;
    }

    setRows(payload.batches ?? []);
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

  const addBatch = async () => {
    if (!startYear.trim()) {
      toast.warning("Start year is required.");
      return;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;

    const response = await fetch("/api/settings/batches", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ start_year: Number(startYear) }),
    });

    const payload = (await response.json()) as { success?: boolean; error?: string };
    if (!response.ok || !payload.success) {
      toast.error(payload.error || "Create failed.");
      return;
    }

    setStartYear("");
    toast.success("Batch added.");
    await load();
  };

  const deleteBatch = async (id: string) => {
    if (!confirm("Delete batch?")) return;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;

    const response = await fetch(`/api/settings/batches/${id}`, {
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
    toast.success("Batch deleted.");
    await load();
  };

  return (
    <section>
      <h1 className="h3 mb-3">Manage Batches</h1>
      <div className="card shadow-sm p-3 mb-3 no-print">
        <div className="row g-2">
          <div className="col-md-5"><input className="form-control" type="number" placeholder="Start year (e.g. 2023)" value={startYear} onChange={(e) => setStartYear(e.target.value)} /></div>
          <div className="col-md-2"><button className="btn btn-primary w-100" type="button" onClick={addBatch}>Add</button></div>
        </div>
      </div>
      <div className="card shadow-sm"><div className="table-responsive"><table className="table mb-0"><thead><tr><th>Batch</th><th>Start Year</th><th>End Year</th><th>Status</th><th className="no-print">Actions</th></tr></thead><tbody>{rows.length === 0 ? <tr><td colSpan={5} className="text-center py-4 text-muted">No batches.</td></tr> : rows.map((row) => <tr key={row.id}><td>{row.batch_year}</td><td>{row.start_year ?? "-"}</td><td>{row.end_year ?? "-"}</td><td><span className={`badge ${row.is_active === false ? "bg-secondary" : "bg-success"}`}>{row.is_active === false ? "Inactive" : "Active"}</span></td><td className="no-print"><button className="btn btn-sm btn-outline-danger" onClick={() => deleteBatch(row.id)}>Delete</button></td></tr>)}</tbody></table></div></div>
    </section>
  );
}
