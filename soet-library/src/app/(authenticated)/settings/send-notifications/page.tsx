"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";

export default function SendNotificationsPage() {
  const router = useRouter();
  const [scope, setScope] = useState("all_students");
  const [title, setTitle] = useState("Library Notice");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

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
      const staff = role === "admin" || role === "librarian" || (role === "faculty" && facultyEnabled);
      if (!staff) {
        router.replace("/dashboard");
      }
    };

    void init();
  }, [router]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSending(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Session expired. Please login again.");
      }

      const response = await fetch("/api/settings/send-notifications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ title, message, scope }),
      });

      const payload = (await response.json()) as { error?: string; sent_count?: number };

      if (!response.ok) {
        throw new Error(payload.error || "Failed to send notifications.");
      }

      toast.success(`Notification sent to ${payload.sent_count ?? 0} users.`);
      setMessage("");
    } catch (error: unknown) {
      const text = error instanceof Error ? error.message : "Failed to send notifications.";
      toast.error(text);
    } finally {
      setSending(false);
    }
  };

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Send Notifications</h1>
        <a href="/settings" className="btn btn-outline-secondary btn-sm">Back to Settings</a>
      </div>

      <div className="card shadow-sm">
        <div className="card-body">
          <p className="text-muted">Send notifications to students about overdue books, announcements, or library updates.</p>
          <form onSubmit={onSubmit}>
            <div className="mb-3">
              <label className="form-label">Audience</label>
              <select className="form-select" value={scope} onChange={(event) => setScope(event.target.value)}>
                <option value="all_students">All Students</option>
                <option value="overdue_students">Only Overdue Students</option>
              </select>
            </div>

            <div className="mb-3">
              <label className="form-label">Title</label>
              <input className="form-control" value={title} onChange={(event) => setTitle(event.target.value)} required />
            </div>

            <div className="mb-3">
              <label className="form-label">Message</label>
              <textarea className="form-control" rows={5} value={message} onChange={(event) => setMessage(event.target.value)} required />
            </div>

            <button type="submit" className="btn btn-primary" disabled={sending}>
              {sending ? "Sending..." : "Send Notifications"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
