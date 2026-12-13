"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "@/components/ui/Toast";
import { supabase } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [hasRecoveryToken, setHasRecoveryToken] = useState(false);
  const [tokenChecked, setTokenChecked] = useState(false);

  const passwordsMatch = useMemo(
    () => !confirmPassword || password === confirmPassword,
    [confirmPassword, password],
  );

  useEffect(() => {
    const checkToken = async () => {
      const hash = window.location.hash?.substring(1) ?? "";
      const hashParams = new URLSearchParams(hash);
      const accessToken = hashParams.get("access_token") || "";

      const queryParams = new URLSearchParams(window.location.search);
      const queryToken = queryParams.get("access_token") || queryParams.get("token") || "";

      const { data } = await supabase.auth.getSession();
      const hasSession = Boolean(data.session);

      setHasRecoveryToken(Boolean(accessToken || queryToken || hasSession));
      setTokenChecked(true);

      if (hash && accessToken) {
        history.replaceState(null, "", window.location.pathname);
      }
    };

    void checkToken();
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!hasRecoveryToken && tokenChecked) {
      toast.error("Invalid or expired reset link. Please request a new reset link.");
      return;
    }

    if (password.length < 8) {
      toast.warning("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password });
    setIsSubmitting(false);

    if (error) {
      toast.error(error.message || "Could not reset password.");
      return;
    }

    toast.success("Password reset successful. Please sign in.");
    router.push("/auth/login");
  };

  return (
    <section>
      <div className="row justify-content-center">
        <div className="col-md-5">
          <div className="card shadow">
            <div className="card-body p-5">
              <div className="text-center mb-4">
                <i className="bi bi-shield-lock display-1 text-success"></i>
                <h2 className="mt-2">Set New Password</h2>
                <p className="text-muted">Enter your new password below.</p>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="password" className="form-label fw-bold">New Password <span className="text-danger">*</span></label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-key"></i></span>
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      className="form-control"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      minLength={8}
                      placeholder="Enter new password (min 8 characters)"
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`} id="new_password_icon"></i>
                    </button>
                  </div>
                  <div className="form-text">Password must be at least 8 characters long.</div>
                </div>

                <div className="mb-4">
                  <label htmlFor="confirmPassword" className="form-label fw-bold">Confirm Password <span className="text-danger">*</span></label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-key-fill"></i></span>
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      className={`form-control ${passwordsMatch ? "" : "is-invalid"}`}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      required
                      placeholder="Confirm your new password"
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                    >
                      <i className={`bi ${showConfirmPassword ? "bi-eye-slash" : "bi-eye"}`} id="confirm_password_icon"></i>
                    </button>
                  </div>
                  <div className="invalid-feedback" style={{ display: passwordsMatch ? "none" : "block" }}>
                    Passwords do not match!
                  </div>
                </div>

                <button type="submit" className="btn btn-success rounded-pill w-100 mb-3" disabled={isSubmitting}>
                  <i className="bi bi-check-circle me-1"></i> {isSubmitting ? "Updating..." : "Reset Password"}
                </button>

                <div className="text-center mt-3">
                  <div className="d-grid gap-2 d-sm-flex justify-content-sm-center">
                    <Link href="/auth/login" className="btn btn-outline-secondary rounded-pill">
                      <i className="bi bi-arrow-left me-1"></i> Back to Login
                    </Link>
                  </div>
                </div>
              </form>
            </div>
          </div>

          {tokenChecked && !hasRecoveryToken ? (
            <div className="alert alert-warning mt-3">
              <i className="bi bi-exclamation-triangle"></i>
              <strong>Invalid Reset Link</strong>
              <br />
              The password reset link is invalid or has expired. <Link href="/auth/forgot-password">Request a new reset link</Link>.
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
