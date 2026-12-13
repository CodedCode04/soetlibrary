"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";

type AccessSettings = {
  faculty_requests_enabled: boolean;
  librarian_requests_enabled: boolean;
};

const defaultSettings: AccessSettings = {
  faculty_requests_enabled: true,
  librarian_requests_enabled: true,
};

export default function AccessRequestsSettingsPage() {
  const router = useRouter();
  const [form, setForm] = useState<AccessSettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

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

        const response = await fetch("/api/settings/access-request-settings", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          const payload = (await response.json()) as { error?: string };
          throw new Error(payload.error || "Failed to load settings.");
        }

        const payload = (await response.json()) as AccessSettings;
        setForm({
          faculty_requests_enabled: Boolean(payload.faculty_requests_enabled),
          librarian_requests_enabled: Boolean(payload.librarian_requests_enabled),
        });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to load settings.";
        toast.error(message);
      } finally {
        setIsLoading(false);
      }
    };

    void init();
  }, [router]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        throw new Error("Session expired. Please login again.");
      }

      const response = await fetch("/api/settings/access-request-settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error || "Save failed.");
      }

      toast.success("Access request settings saved.");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Save failed.";
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section>
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><a href="/settings">Settings</a></li>
          <li className="breadcrumb-item active">Access Request Settings</li>
        </ol>
      </nav>

      <div className="row justify-content-center">
        <div className="col-md-8">
          <div className="card shadow">
            <div className="card-header bg-primary text-white">
              <h5 className="mb-0"><i className="bi bi-sliders"></i> Access Request Settings</h5>
            </div>
            <div className="card-body">
              <div className="alert alert-info">
                <i className="bi bi-info-circle me-2"></i>
                Configure which access request options are visible on the login page.
                When enabled, users will see links to request Librarian or Faculty access.
              </div>

              {isLoading ? (
                <div className="text-center py-4 text-muted">Loading settings...</div>
              ) : (
                <>
                  <div className="card mb-3">
                    <div className="card-body">
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          <h5 className="mb-1">
                            <i className="bi bi-person-badge text-primary"></i> Librarian Access Requests
                          </h5>
                          <p className="text-muted mb-0 small">
                            Allow library staff to request librarian access from the login page.
                          </p>
                        </div>
                        <div className="form-check form-switch">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            role="switch"
                            id="show_librarian_request"
                            style={{ width: "3rem", height: "1.5rem" }}
                            checked={form.librarian_requests_enabled}
                            onChange={(e) => setForm((prev) => ({ ...prev, librarian_requests_enabled: e.target.checked }))}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="card mb-4">
                    <div className="card-body">
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          <h5 className="mb-1">
                            <i className="bi bi-mortarboard text-success"></i> Faculty Access Requests
                          </h5>
                          <p className="text-muted mb-0 small">
                            Allow faculty members to request faculty access from the login page.
                          </p>
                        </div>
                        <div className="form-check form-switch">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            role="switch"
                            id="show_faculty_request"
                            style={{ width: "3rem", height: "1.5rem" }}
                            checked={form.faculty_requests_enabled}
                            onChange={(e) => setForm((prev) => ({ ...prev, faculty_requests_enabled: e.target.checked }))}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="d-flex gap-2">
                    <button type="button" className="btn btn-primary" onClick={handleSave} disabled={isSaving}>
                      <i className="bi bi-check-lg"></i> {isSaving ? "Saving..." : "Save Settings"}
                    </button>
                    <a href="/settings" className="btn btn-outline-secondary">
                      <i className="bi bi-arrow-left"></i> Back
                    </a>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="card mt-4 bg-light">
            <div className="card-header">
              <h6 className="mb-0"><i className="bi bi-eye"></i> Login Page Preview</h6>
            </div>
            <div className="card-body">
              <p className="small text-muted mb-2">When enabled, users will see these links on the login page:</p>
              <div className="d-flex flex-wrap gap-2">
                {form.librarian_requests_enabled ? (
                  <span className="badge bg-primary fs-6">
                    <i className="bi bi-person-badge"></i> Request Librarian Access
                  </span>
                ) : null}
                {form.faculty_requests_enabled ? (
                  <span className="badge bg-success fs-6">
                    <i className="bi bi-mortarboard"></i> Request Faculty Access
                  </span>
                ) : null}
                {!form.librarian_requests_enabled && !form.faculty_requests_enabled ? (
                  <span className="badge bg-secondary fs-6">No request options shown</span>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
