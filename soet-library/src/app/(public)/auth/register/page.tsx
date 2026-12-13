"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { toast } from "@/components/ui/Toast";
import { getBrowserClient, signInWithGoogleOAuth } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const passwordStrongEnough = useMemo(() => password.length >= 6, [password]);

  const handleGoogleAuth = async () => {
    if (isGoogleSubmitting) return;
    setIsGoogleSubmitting(true);

    try {
      const { error } = await signInWithGoogleOAuth("/dashboard");
      if (error) {
        setIsGoogleSubmitting(false);
        toast.error(error.message || "Google sign-in failed.");
      }
    } catch (err) {
      setIsGoogleSubmitting(false);
      toast.error(err instanceof Error ? err.message : "Google sign-in failed.");
    }
  };

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!passwordStrongEnough) {
      toast.warning("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const client = await getBrowserClient();
      const { error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: {
            profile_completed: false,
          },
        },
      });

      setIsSubmitting(false);

      if (error) {
        toast.error(error.message || "Registration failed.");
        return;
      }
    } catch (err) {
      setIsSubmitting(false);
      toast.error(err instanceof Error ? err.message : "Registration failed.");
      return;
    }

    toast.success("Registration successful. Complete your profile.");
    router.push("/auth/complete-profile");
  };

  return (
    <section>
      <div className="row justify-content-center">
        <div className="col-md-5">
          <div className="card shadow">
            <div className="card-body p-5">
              <div className="text-center mb-4">
                <i className="bi bi-person-plus display-1 text-primary"></i>
                <h2 className="mt-2">Create Account</h2>
                <p className="text-muted">Register to access SOET Library</p>
              </div>

              <form onSubmit={handleRegister}>
                <div className="mb-3">
                  <label htmlFor="email" className="form-label">Email Address <span className="text-danger">*</span></label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-envelope"></i></span>
                    <input
                      type="email"
                      className="form-control"
                      id="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                      placeholder="Enter your email"
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="password" className="form-label">Password <span className="text-danger">*</span></label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-lock"></i></span>
                    <input
                      type={showPassword ? "text" : "password"}
                      className="form-control"
                      id="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      minLength={6}
                      placeholder="Create a password (min 6 characters)"
                    />
                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`} id="password-icon"></i>
                    </button>
                  </div>
                </div>

                <div className="mb-4">
                  <label htmlFor="confirmPassword" className="form-label">Confirm Password <span className="text-danger">*</span></label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-lock-fill"></i></span>
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      className="form-control"
                      id="confirmPassword"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      required
                      minLength={6}
                      placeholder="Confirm your password"
                    />
                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                    >
                      <i className={`bi ${showConfirmPassword ? "bi-eye-slash" : "bi-eye"}`} id="confirm_password-icon"></i>
                    </button>
                  </div>
                  {confirmPassword && password !== confirmPassword ? (
                    <div className="text-danger small mt-1">Passwords do not match!</div>
                  ) : null}
                </div>

                <button type="submit" className="btn btn-primary rounded-pill w-100 mb-3" disabled={isSubmitting}>
                  <i className="bi bi-person-plus me-1"></i> {isSubmitting ? "Creating account..." : "Create Account"}
                </button>
              </form>

              <div className="text-center my-3 position-relative">
                <hr className="text-muted" />
                <span className="px-3 bg-white text-muted position-absolute top-50 start-50 translate-middle">or</span>
              </div>

              <button type="button" className="btn btn-outline-dark rounded-pill w-100 mb-4" onClick={handleGoogleAuth} disabled={isGoogleSubmitting}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 48 48" className="me-2" aria-hidden="true">
                  <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z" />
                  <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z" />
                  <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z" />
                  <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z" />
                </svg>
                {isGoogleSubmitting ? "Redirecting to Google..." : "Sign up with Google"}
              </button>

              <div className="text-center small">
                <p className="mb-0 text-secondary">Already have an account? <Link href="/auth/login" className="fw-medium text-decoration-none" style={{ color: "#1a365d" }}>Sign in here</Link></p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
