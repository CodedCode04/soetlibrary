"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "@/components/ui/Toast";

type FormState = {
  name: string;
  email: string;
  password: string;
  confirm_password: string;
  phone: string;
  employee_id: string;
  department: string;
  designation: string;
  reason: string;
};

const initialState: FormState = {
  name: "",
  email: "",
  password: "",
  confirm_password: "",
  phone: "",
  employee_id: "",
  department: "",
  designation: "",
  reason: "",
};

export default function RequestFacultyAccessPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initialState);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    const response = await fetch("/api/public/request-faculty-access", {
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
            <div className="card-header bg-success text-white text-center py-4">
              <i className="bi bi-mortarboard display-4"></i>
              <h3 className="mt-2 mb-0">Request Faculty Access</h3>
              <p className="mb-0 opacity-75">For SOET Faculty Members</p>
            </div>
            <div className="card-body p-4">
              <div className="alert alert-info mb-4">
                <i className="bi bi-info-circle me-2"></i>
                <strong>Faculty Access Request</strong>
                <br />
                Create your account and submit request. You can login immediately to check approval status.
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
                </div>

                <div className="row mb-3">
                  <div className="col-md-6">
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
                        placeholder="Min 6 characters"
                      />
                    </div>
                  </div>
                  <div className="col-md-6">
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
                        placeholder="Repeat password"
                      />
                    </div>
                  </div>
                </div>

                <div className="row mb-3">
                  <div className="col-md-6">
                    <label className="form-label">Phone Number</label>
                    <div className="input-group">
                      <span className="input-group-text">+91</span>
                      <input
                        type="tel"
                        className="form-control"
                        value={form.phone}
                        onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                        pattern="[0-9]{10}"
                        placeholder="10-digit mobile"
                      />
                    </div>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Employee ID</label>
                    <div className="input-group">
                      <span className="input-group-text"><i className="bi bi-card-text"></i></span>
                      <input
                        type="text"
                        className="form-control"
                        value={form.employee_id}
                        onChange={(event) => setForm((prev) => ({ ...prev, employee_id: event.target.value }))}
                        placeholder="e.g., FAC001"
                      />
                    </div>
                  </div>
                </div>

                <div className="row mb-3">
                  <div className="col-md-6">
                    <label className="form-label">Department</label>
                    <select
                      className="form-select"
                      value={form.department}
                      onChange={(event) => setForm((prev) => ({ ...prev, department: event.target.value }))}
                    >
                      <option value="">-- Select Department --</option>
                      <option value="Civil Engineering">Civil Engineering</option>
                      <option value="Mechanical Engineering">Mechanical Engineering</option>
                      <option value="Electrical Engineering">Electrical Engineering</option>
                      <option value="Electronics and Communication">Electronics and Communication</option>
                      <option value="Electronics and Computer Science">Electronics and Computer Science</option>
                      <option value="Agricultural Engineering">Agricultural Engineering</option>
                      <option value="Dairy Technology">Dairy Technology</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Designation</label>
                    <select
                      className="form-select"
                      value={form.designation}
                      onChange={(event) => setForm((prev) => ({ ...prev, designation: event.target.value }))}
                    >
                      <option value="">-- Select Designation --</option>
                      <option value="HOD">HOD (Head of Department)</option>
                      <option value="Professor">Professor</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="form-label">Reason for Request</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={form.reason}
                    onChange={(event) => setForm((prev) => ({ ...prev, reason: event.target.value }))}
                    placeholder="Briefly explain why you need faculty access..."
                  />
                </div>

                <button type="submit" className="btn btn-success rounded-pill w-100 mb-3" disabled={submitting}>
                  <i className="bi bi-send me-1"></i> {submitting ? "Submitting..." : "Create Account & Submit Request"}
                </button>
              </form>

              <div className="text-center mt-3">
                <p className="text-muted mb-2">Already submitted a request?</p>
                <div className="d-grid gap-2 d-sm-flex justify-content-sm-center">
                  <Link href="/auth/login" className="btn btn-outline-secondary rounded-pill">
                    <i className="bi bi-box-arrow-in-right me-1"></i> Login to Check Status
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
