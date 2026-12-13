"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";

type Props =
  | { isAdmin: boolean; showClearButton: true;  logId?: undefined; showRateLimitForm?: undefined }
  | { isAdmin: boolean; logId: string;           showClearButton?: undefined; showRateLimitForm?: undefined }
  | { isAdmin: boolean; showRateLimitForm: true; logId?: undefined; showClearButton?: undefined };

export default function ActivityLogsClient(props: Props) {
  const { isAdmin } = props;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");

  const getToken = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  };

  // ── 1. Per-row delete button ────────────────────────────────────────────────
  if ("logId" in props && props.logId) {
    const logId = props.logId;

    const handleDelete = async () => {
      if (!confirm("Delete this log entry?")) return;
      const token = await getToken();
      if (!token) return toast.error("Session expired.");
      setBusy(true);
      try {
        const res = await fetch(`/api/reports/activity-logs?id=${encodeURIComponent(logId)}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          const body = (await res.json()) as { error?: string };
          throw new Error(body.error ?? "Delete failed.");
        }
        toast.success("Log entry deleted.");
        router.refresh();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Delete failed.");
      } finally {
        setBusy(false);
      }
    };

    return (
      <button
        type="button"
        className="btn btn-sm btn-outline-danger"
        title="Delete this entry"
        onClick={handleDelete}
        disabled={busy || !isAdmin}
      >
        <i className="bi bi-trash" />
      </button>
    );
  }

  // ── 2. Rate Limit Clear form ────────────────────────────────────────────────
  if ("showRateLimitForm" in props && props.showRateLimitForm) {
    const handleClear = (e: React.FormEvent) => {
      e.preventDefault();
      toast.success(`Rate limit for "${email}" cleared (server-side integration pending).`);
      setEmail("");
    };

    return (
      <form onSubmit={handleClear} className="row g-3">
        <div className="col-md-6">
          <label htmlFor="rateLimitEmail" className="form-label">Email Address</label>
          <input
            id="rateLimitEmail"
            type="email"
            className="form-control"
            placeholder="user@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="col-md-3 d-flex align-items-end">
          <button type="submit" className="btn btn-warning">
            <i className="bi bi-arrow-counterclockwise me-1" />Clear Rate Limit
          </button>
        </div>
      </form>
    );
  }

  // ── 3. Clear All Logs button + modal ────────────────────────────────────────
  const showModal = () => {
    const el = document.getElementById("clearAllLogsModal");
    const bs = (window as unknown as { bootstrap?: { Modal?: { new(el: Element): { show(): void } } } }).bootstrap;
    if (el && bs?.Modal) new bs.Modal(el).show();
  };

  const hideModal = () => {
    const el = document.getElementById("clearAllLogsModal");
    const bs = (window as unknown as { bootstrap?: { Modal?: { getInstance(el: Element): { hide(): void } | null } } }).bootstrap;
    bs?.Modal?.getInstance(el!)?.hide();
  };

  const handleClearAll = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = await getToken();
    if (!token) return toast.error("Session expired.");
    setBusy(true);
    try {
      const res = await fetch("/api/reports/activity-logs", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? "Failed to clear logs.");
      }
      toast.success("All activity logs cleared.");
      hideModal();
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="btn btn-danger"
        onClick={showModal}
        disabled={!isAdmin}
        title={isAdmin ? undefined : "Admin access required"}
      >
        <i className="bi bi-trash me-2" />Clear All Logs
      </button>

      {/* Confirmation modal */}
      <div className="modal fade" id="clearAllLogsModal" tabIndex={-1} aria-labelledby="clearLogsLabel" aria-hidden="true">
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header bg-danger text-white">
              <h5 className="modal-title" id="clearLogsLabel">
                <i className="bi bi-trash me-2" />Clear All Activity Logs
              </h5>
              <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close" />
            </div>
            <form onSubmit={handleClearAll}>
              <div className="modal-body">
                <div className="alert alert-danger mb-3">
                  <i className="bi bi-exclamation-triangle-fill me-2" />
                  <strong>Warning:</strong> This action cannot be undone!
                </div>
                <p>
                  Are you sure you want to delete <strong>all activity logs</strong>? This will permanently
                  remove all login records, security events, and other activity data.
                </p>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" className="btn btn-danger" disabled={busy}>
                  {busy
                    ? <><span className="spinner-border spinner-border-sm me-1" role="status" />Clearing…</>
                    : <><i className="bi bi-trash me-1" />Delete All Logs</>
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
