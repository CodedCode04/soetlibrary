"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { toast } from "@/components/ui/Toast";
import { supabase } from "@/lib/supabase/client";
import { buildReturnQrPayload } from "@/lib/qr/payload";
import type { User } from "@/types";

type ProfileFormData = Partial<User>;

const roleBadgeMap: Record<string, { label: string; className: string }> = {
  librarian: { label: "Librarian", className: "bg-warning" },
  admin: { label: "Administrator", className: "bg-danger" },
  faculty: { label: "Faculty", className: "bg-info" },
  student: { label: "Student", className: "bg-primary" },
  user: { label: "Student", className: "bg-primary" },
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [returnQrSrc, setReturnQrSrc] = useState<string>("");

  useEffect(() => {
    const loadProfile = async () => {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        toast.error("Unable to load profile.");
        setLoading(false);
        return;
      }

      const { data: profileRow } = await supabase
        .from("users")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      const mergedProfile: ProfileFormData = {
        id: user.id,
        email: user.email ?? "",
        name: user.user_metadata?.name ?? user.user_metadata?.full_name ?? "",
        role: (user.user_metadata?.role as User["role"]) ?? "student",
        phone: user.user_metadata?.phone,
        roll_number: user.user_metadata?.roll_number,
        student_id: user.user_metadata?.student_id,
        department: user.user_metadata?.department,
        branch: user.user_metadata?.branch,
        course: user.user_metadata?.course,
        batch: user.user_metadata?.batch,
        admission_year: user.user_metadata?.admission_year,
        graduation_year: user.user_metadata?.graduation_year,
        current_year: user.user_metadata?.current_year,
        current_semester: user.user_metadata?.current_semester,
        university: user.user_metadata?.university,
        profile_completed: user.user_metadata?.profile_completed,
        approval_status: user.user_metadata?.approval_status,
        auth_provider: user.app_metadata?.provider,
        password_set: !!user.user_metadata?.password_set,
        created_at: user.created_at,
        updated_at: user.updated_at,
        ...profileRow,
      };

      setProfile(mergedProfile);
      setLoading(false);
    };

    void loadProfile();
  }, []);

  const isGoogleOnly = useMemo(
    () =>
      (profile?.auth_provider === "google" || profile?.auth_provider === "google_oauth") &&
      !profile?.password_set,
    [profile],
  );

  const roleInfo = roleBadgeMap[String(profile?.role ?? "student")] ?? roleBadgeMap.student;

  const loginBadge = useMemo(() => {
    if (profile?.auth_provider === "google" || profile?.auth_provider === "google_oauth") {
      if (profile?.password_set) {
        return { className: "bg-info", label: "Google + Email" };
      }
      return { className: "bg-danger", label: "Google Only" };
    }
    return { className: "bg-primary", label: "Email" };
  }, [profile]);

  const passwordsMatch = useMemo(
    () => !confirmPassword || newPassword === confirmPassword,
    [confirmPassword, newPassword],
  );

  useEffect(() => {
    const studentKey = profile?.student_id || profile?.roll_number || profile?.id;
    if (!studentKey) {
      const timer = window.setTimeout(() => setReturnQrSrc(""), 0);
      return () => window.clearTimeout(timer);
    }

    let cancelled = false;

    const payload = buildReturnQrPayload({
      studentKey,
      studentName: profile?.name ?? undefined,
      studentRoll: profile?.roll_number ?? profile?.student_id ?? undefined,
    });

    const timer = window.setTimeout(() => {
      void QRCode.toDataURL(payload, {
        width: 220,
        margin: 2,
        color: { dark: "#000000", light: "#FFFFFF" },
      })
        .then((src) => {
          if (!cancelled) setReturnQrSrc(src);
        })
        .catch(() => {
          if (!cancelled) setReturnQrSrc("");
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [profile]);

  const downloadReturnQr = () => {
    if (!returnQrSrc) return;
    const link = document.createElement("a");
    link.href = returnQrSrc;
    link.download = `return_qr_${Date.now()}.png`;
    link.click();
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isGoogleOnly && !currentPassword) {
      toast.warning("Please enter your current password.");
      return;
    }

    if (!newPassword || newPassword.length < 8) {
      toast.warning("Password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
      data: { password_set: true },
    });

    if (error) {
      toast.error(error.message || "Password update failed.");
      return;
    }

    toast.success(isGoogleOnly ? "Password created." : "Password changed.");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setProfile((prev) => (prev ? { ...prev, password_set: true } : prev));

    const modalElement = document.getElementById("passwordModal");
    type BootstrapModalInstance = { hide: () => void };
    type BootstrapModalStatic = {
      getInstance: (element: Element) => BootstrapModalInstance | null;
      new (element: Element): BootstrapModalInstance;
    };
    const bootstrapRef = (window as Window & { bootstrap?: { Modal?: BootstrapModalStatic } }).bootstrap;
    if (modalElement && bootstrapRef?.Modal) {
      const modal = bootstrapRef.Modal.getInstance(modalElement) || new bootstrapRef.Modal(modalElement);
      modal.hide();
    }
  };

  if (loading || !profile) {
    return <div className="text-center py-5">Loading profile...</div>;
  }

  return (
    <section className="row justify-content-center">
      <div className="col-md-8">
        <div className="card shadow">
          <div className="card-header bg-primary text-white">
            <h5 className="mb-0"><i className="bi bi-person"></i> My Profile</h5>
          </div>
          <div className="card-body">
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label">Full Name</label>
                <input type="text" className="form-control bg-light" value={profile.name ?? ""} readOnly />
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label">Email Address</label>
                <input type="email" className="form-control bg-light" value={profile.email ?? ""} readOnly />
                <small className="text-muted">Email cannot be changed</small>
              </div>
            </div>

            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label">Phone Number</label>
                <input type="tel" className="form-control bg-light" value={profile.phone ?? "-"} readOnly />
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label">Roll Number / Student ID</label>
                <input
                  type="text"
                  className="form-control bg-light"
                  value={profile.roll_number ?? profile.student_id ?? "-"}
                  readOnly
                />
              </div>
            </div>

            <div className="row">
              <div className="col-md-4 mb-3">
                <label className="form-label">Course</label>
                <input type="text" className="form-control bg-light" value={profile.course ?? "-"} readOnly />
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label">Branch</label>
                <input type="text" className="form-control bg-light" value={profile.branch ?? "-"} readOnly />
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label">Batch</label>
                <input type="text" className="form-control bg-light" value={profile.batch ?? "-"} readOnly />
              </div>
            </div>

            <div className="row">
              <div className="col-md-4 mb-3">
                <label className="form-label">Current Year</label>
                <input type="text" className="form-control bg-light" value={profile.current_year ?? "-"} readOnly />
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label">Current Semester</label>
                <input type="text" className="form-control bg-light" value={profile.current_semester ?? "-"} readOnly />
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label">Department</label>
                <input type="text" className="form-control bg-light" value={profile.department ?? "SOET"} readOnly />
              </div>
            </div>

            <hr />

            <div className="text-center mb-3">
              {isGoogleOnly ? (
                <>
                  <button type="button" className="btn btn-success" data-bs-toggle="modal" data-bs-target="#passwordModal">
                    <i className="bi bi-key"></i> Set Password for Email Login
                  </button>
                  <p className="text-muted small mt-2">
                    <i className="bi bi-google"></i> You signed in with Google. Set a password to also login with email.
                  </p>
                </>
              ) : (
                <button type="button" className="btn btn-warning" data-bs-toggle="modal" data-bs-target="#passwordModal">
                  <i className="bi bi-shield-lock"></i> Change Password
                </button>
              )}
            </div>

            <hr />

            <div className="d-grid gap-2">
              <Link href="/auth/complete-profile" className="btn btn-primary">
                <i className="bi bi-pencil"></i> Update Academic Details
              </Link>
            </div>
          </div>
        </div>

        <div className="card shadow mt-4">
          <div className="card-header">
            <h5 className="mb-0"><i className="bi bi-info-circle"></i> Account Information</h5>
          </div>
          <div className="card-body">
            <div className="row">
              <div className="col-md-4">
                <p>
                  <strong>Role:</strong>{" "}
                  <span className={`badge ${roleInfo.className}`}>{roleInfo.label}</span>
                </p>
              </div>
              <div className="col-md-4">
                <p>
                  <strong>Login Method:</strong>{" "}
                  <span className={`badge ${loginBadge.className}`}>
                    {loginBadge.label === "Google Only" || loginBadge.label === "Google + Email" ? (
                      <>
                        <i className="bi bi-google"></i> {loginBadge.label}
                      </>
                    ) : (
                      <>
                        <i className="bi bi-envelope"></i> {loginBadge.label}
                      </>
                    )}
                  </span>
                </p>
              </div>
              <div className="col-md-4">
                <p>
                  <strong>Status:</strong>{" "}
                  <span className={`badge ${profile.is_active ?? true ? "bg-success" : "bg-secondary"}`}>
                    {profile.is_active ?? true ? "Active" : "Inactive"}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {returnQrSrc ? (
          <div className="card shadow mt-4">
            <div className="card-header bg-light">
              <h5 className="mb-0"><i className="bi bi-qr-code"></i> Return QR (Account)</h5>
            </div>
            <div className="card-body text-center">
              <Image src={returnQrSrc} alt="Return QR" width={220} height={220} className="img-fluid mb-3" />
              <div className="d-grid gap-2">
                <button type="button" className="btn btn-outline-primary" onClick={downloadReturnQr}>
                  <i className="bi bi-download"></i> Download Return QR
                </button>
              </div>
              <small className="text-muted d-block mt-2">Show this QR to staff to open all books currently issued on this account.</small>
            </div>
          </div>
        ) : null}
      </div>

      <div
        className="modal fade"
        id="passwordModal"
        tabIndex={-1}
        aria-labelledby="passwordModalLabel"
        aria-hidden="true"
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className={`modal-header ${isGoogleOnly ? "bg-success" : "bg-warning"} bg-opacity-25`}>
              <h5 className="modal-title" id="passwordModalLabel">
                {isGoogleOnly ? (
                  <><i className="bi bi-key"></i> Set Password</>
                ) : (
                  <><i className="bi bi-shield-lock"></i> Change Password</>
                )}
              </h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <form onSubmit={handlePasswordSubmit}>
              <div className="modal-body">
                {isGoogleOnly ? (
                  <div className="alert alert-info mb-3">
                    <i className="bi bi-google"></i> You signed in with Google.
                    Create a password to also login with your email address.
                  </div>
                ) : (
                  <div className="mb-3">
                    <label className="form-label fw-bold">Current Password <span className="text-danger">*</span></label>
                    <div className="input-group">
                      <input
                        type={showCurrentPassword ? "text" : "password"}
                        className="form-control"
                        value={currentPassword}
                        onChange={(event) => setCurrentPassword(event.target.value)}
                        placeholder="Enter your current password"
                      />
                      <button
                        className="btn btn-outline-secondary"
                        type="button"
                        onClick={() => setShowCurrentPassword((prev) => !prev)}
                      >
                        <i className={`bi ${showCurrentPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                      </button>
                    </div>
                  </div>
                )}

                <div className="mb-3">
                  <label className="form-label fw-bold">
                    {isGoogleOnly ? "Create Password" : "New Password"} <span className="text-danger">*</span>
                  </label>
                  <div className="input-group">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      className="form-control"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      placeholder="Enter password (min 8 characters)"
                      minLength={8}
                    />
                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                    >
                      <i className={`bi ${showNewPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                    </button>
                  </div>
                  <div className="form-text">Password must be at least 8 characters long.</div>
                </div>

                <div className="mb-0">
                  <label className="form-label fw-bold">Confirm Password <span className="text-danger">*</span></label>
                  <div className="input-group">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      className={`form-control ${passwordsMatch ? "" : "is-invalid"}`}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Confirm your password"
                    />
                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                    >
                      <i className={`bi ${showConfirmPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                    </button>
                  </div>
                  <div className="invalid-feedback" style={{ display: passwordsMatch ? "none" : "block" }}>
                    Passwords do not match!
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" className={`btn ${isGoogleOnly ? "btn-success" : "btn-warning"}`}>
                  {isGoogleOnly ? (
                    <><i className="bi bi-key"></i> Set Password</>
                  ) : (
                    <><i className="bi bi-shield-check"></i> Update Password</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
