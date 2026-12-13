"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { toast } from "@/components/ui/Toast";
import { supabase } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);

    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });

    setIsSubmitting(false);
    toast.success("If the email exists, a reset link has been sent.");
  };

  return (
    <section>
      <div className="row justify-content-center">
        <div className="col-md-5">
          <div className="card shadow">
            <div className="card-body p-5">
              <div className="text-center mb-4">
                <i className="bi bi-key display-1 text-primary"></i>
                <h2 className="mt-2">Reset Password</h2>
                <p className="text-muted">Enter your email address and we&apos;ll send you a link to reset your password.</p>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label htmlFor="email" className="form-label">Email Address</label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-envelope"></i></span>
                    <input
                      id="email"
                      type="email"
                      className="form-control"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                      placeholder="Enter your registered email"
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary rounded-pill w-100 mb-3" disabled={isSubmitting}>
                  <i className="bi bi-envelope-arrow-up me-1"></i> {isSubmitting ? "Sending link..." : "Send Reset Link"}
                </button>

                <div className="alert alert-info small mb-3">
                  <i className="bi bi-info-circle me-1"></i> <strong>Note:</strong> Check your spam/junk folder if you don&apos;t receive the email within a few minutes.
                </div>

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
        </div>
      </div>
    </section>
  );
}
