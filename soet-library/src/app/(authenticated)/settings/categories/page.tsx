"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";

type Category = { id: string; name: string; description?: string };

export default function CategoriesSettingsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const load = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;

    const response = await fetch("/api/settings/categories", {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    const payload = (await response.json()) as { categories?: Category[]; error?: string };
    if (!response.ok) {
      toast.error(payload.error || "Failed to load categories.");
      return;
    }

    setRows(payload.categories ?? []);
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

  const addCategory = async () => {
    if (!name.trim()) return;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;

    const response = await fetch("/api/settings/categories", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ name, description }),
    });

    const payload = (await response.json()) as { success?: boolean; error?: string };
    if (!response.ok || !payload.success) {
      toast.error(payload.error || "Create failed.");
      return;
    }
    setName("");
    setDescription("");
    toast.success("Category added.");
    await load();
  };

  const deleteCategory = async (id: string) => {
    if (!confirm("Delete category?")) return;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;

    const response = await fetch(`/api/settings/categories/${id}`, {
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
    toast.success("Category deleted.");
    await load();
  };

  return (
    <section>
      <h1 className="h3 mb-3">Manage Categories</h1>
      <div className="card shadow-sm p-3 mb-3 no-print">
        <div className="row g-2">
          <div className="col-md-4"><input className="form-control" placeholder="Category name" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="col-md-6"><input className="form-control" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          <div className="col-md-2"><button className="btn btn-primary w-100" type="button" onClick={addCategory}>Add</button></div>
        </div>
      </div>
      <div className="card shadow-sm"><div className="table-responsive"><table className="table mb-0"><thead><tr><th>Name</th><th>Description</th><th className="no-print">Actions</th></tr></thead><tbody>{rows.length === 0 ? <tr><td colSpan={3} className="text-center py-4 text-muted">No categories.</td></tr> : rows.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.description ?? "-"}</td><td className="no-print"><button className="btn btn-sm btn-outline-danger" onClick={() => deleteCategory(row.id)}>Delete</button></td></tr>)}</tbody></table></div></div>
    </section>
  );
}
