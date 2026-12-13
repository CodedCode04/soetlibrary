"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "@/components/ui/Toast";

type FormState = {
  name: string;
  email: string;
  phone: string;
  employee_id: string;
  reason: string;
  password: string;
  confirm_password: string;
};

const initialState: FormState = {
  name: "",
  email: "",
  phone: "",
  employee_id: "",
  reason: "",
  password: "",
  confirm_password: "",
};

export default function RequestLibrarianAccessPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initialState);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    const response = await fetch("/api/public/request-librarian-access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const payload = (await response.json()) as { success?: boolean; message?: string; error?: string };
    setSubmitting(false);

    if (!response.ok || !payload.success) {
      toast.error(payload.error || "Failed to submit request.");
      return;
    }

    toast.success(payload.message || "Request submitted successfully.");
    router.push("/auth/login");
  };

  return (
    <section>
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card shadow">
            <div className="card-header bg-primary text-white text-center py-4">
              <i className="bi bi-person-badge display-4"></i>
              <h3 className="mt-2 mb-0">Request Librarian Access</h3>
              <p className="mb-0 opacity-75">For SOET Library Staff Only</p>
            </div>
            <div className="card-body p-4">
              <div className="alert alert-info mb-4">
                <i className="bi bi-info-circle me-2"></i>
                <strong>Librarian Access Request</strong>
                <br />
                Submit this form to request librarian access. Your request will be reviewed by an administrator.
              </div>

              <form onSubmit={onSubmit}>
                <div className="mb-3">
                  <label className="form-label">Full Name <span className="text-danger">*</span></label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-person"></i></span>
                    <input
                      type="text"
                      className="form-control"
                      value={form.name}
                      onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                      required
                      placeholder="Enter your full name"
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label">Email Address <span className="text-danger">*</span></label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-envelope"></i></span>
                    <input
                      type="email"
                      className="form-control"
                      value={form.email}
                      onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                      required
                      placeholder="your.email@example.com"
                    />
                  </div>
                  <small className="text-muted">You will use this email to login after approval</small>
                </div>

                <div className="mb-3">
                  <label className="form-label">Phone Number</label>
                  <div className="input-group">
                    <span className="input-group-text">+91</span>
                    <input
                      type="tel"
                      className="form-control"
                      value={form.phone}
                      onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                      pattern="[0-9]{10}"
                      placeholder="10-digit mobile number"
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label">Employee ID / Staff ID</label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-card-text"></i></span>
                    <input
                      type="text"
                      className="form-control"
                      value={form.employee_id}
                      onChange={(event) => setForm((prev) => ({ ...prev, employee_id: event.target.value }))}
                      placeholder="e.g., EMP001 (optional)"
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label">Reason for Request</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={form.reason}
                    onChange={(event) => setForm((prev) => ({ ...prev, reason: event.target.value }))}
                    placeholder="Briefly explain why you need librarian access..."
                  />
                </div>

                <hr className="my-4" />
                <h6 className="mb-3"><i className="bi bi-key"></i> Set Your Password</h6>

                <div className="mb-3">
                  <label className="form-label">Password <span className="text-danger">*</span></label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-lock"></i></span>
                    <input
                      type="password"
                      className="form-control"
                      value={form.password}
                      onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
                      required
                      minLength={6}
                      placeholder="Enter password (min 6 characters)"
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <label className="form-label">Confirm Password <span className="text-danger">*</span></label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-lock-fill"></i></span>
                    <input
                      type="password"
                      className="form-control"
                      value={form.confirm_password}
                      onChange={(event) => setForm((prev) => ({ ...prev, confirm_password: event.target.value }))}
                      required
                      minLength={6}
                      placeholder="Confirm your password"
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary rounded-pill w-100 mb-3" disabled={submitting}>
                  <i className="bi bi-person-plus me-1"></i> {submitting ? "Submitting..." : "Create Account & Submit Request"}
                </button>
              </form>

              <div className="text-center mt-3">
                <p className="text-muted mb-2">Already have an account?</p>
                <div className="d-grid gap-2 d-sm-flex justify-content-sm-center">
                  <Link href="/auth/login" className="btn btn-outline-secondary rounded-pill">
                    <i className="bi bi-box-arrow-in-right me-1"></i> Login Here
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="text-center mt-3">
            <small className="text-muted">
              <i className="bi bi-shield-check"></i> Your request will be reviewed within 24-48 hours
            </small>
          </div>
        </div>
      </div>
    </section>
  );
}
