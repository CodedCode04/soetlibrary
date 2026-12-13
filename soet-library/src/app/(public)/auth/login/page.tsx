"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { toast } from "@/components/ui/Toast";
import { getBrowserClient, signInWithGoogleOAuth } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reason = searchParams.get("reason");
  const authError = searchParams.get("error");
  const authErrorDescription = searchParams.get("error_description");
  const nextPath = searchParams.get("next") ?? "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("rememberMe") === "true";
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [googleAccount, setGoogleAccount] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [showLibrarianRequest, setShowLibrarianRequest] = useState(false);
  const [showFacultyRequest, setShowFacultyRequest] = useState(false);

  useEffect(() => {
    const loadAccessRequestOptions = async () => {
      try {
        const response = await fetch("/api/public/access-request-options", { cache: "no-store" });
        if (!response.ok) return;

        const payload = (await response.json()) as {
          librarian_requests_enabled?: boolean;
          faculty_requests_enabled?: boolean;
        };

        if (typeof payload.librarian_requests_enabled === "boolean") {
          setShowLibrarianRequest(payload.librarian_requests_enabled);
        }
        if (typeof payload.faculty_requests_enabled === "boolean") {
          setShowFacultyRequest(payload.faculty_requests_enabled);
        }
      } catch {
        // Fallback to showing both options to avoid blocking requests.
      }
    };

    void loadAccessRequestOptions();
  }, []);

  useEffect(() => {
    if (reason !== "inactive") return;
    const signOutInactive = async () => {
      try {
        const client = await getBrowserClient();
        await client.auth.signOut();
      } catch {
        // Ignore signOut errors when auth config is unavailable.
      }
    };
    void signOutInactive();
  }, [reason]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);

    // Store remember me preference
    localStorage.setItem("rememberMe", rememberMe.toString());

    try {
      const client = await getBrowserClient();
      const { error } = await client.auth.signInWithPassword({
        email,
        password,
      });

      setIsSubmitting(false);

      if (error) {
        toast.error(error.message || "Invalid email or password.");
        return;
      }
    } catch (err) {
      setIsSubmitting(false);
      toast.error(err instanceof Error ? err.message : "Unable to sign in right now.");
      return;
    }

    if (rememberMe) {
      toast.success("Signed in successfully. You'll stay logged in.");
    } else {
      toast.warning("Signed in successfully. Session will end when browser is closed.");
    }

    router.push("/dashboard");
    router.refresh();
  };

  const handleRememberMeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const checked = event.target.checked;
    setRememberMe(checked);
    localStorage.setItem("rememberMe", checked.toString());
  };

  const handleGoogleAuth = async () => {
    if (isGoogleSubmitting) return;
    setIsGoogleSubmitting(true);

    try {
      const { error } = await signInWithGoogleOAuth(nextPath);
      if (error) {
        setIsGoogleSubmitting(false);
        toast.error(error.message || "Google sign-in failed.");
      }
    } catch (err) {
      setIsGoogleSubmitting(false);
      toast.error(err instanceof Error ? err.message : "Google sign-in failed.");
    }
  };

  return (
    <section>
      <style dangerouslySetInnerHTML={{ __html: `
        .login-card {
            border: none;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08); 
            overflow: hidden;
        }
        .login-header h2 {
            font-weight: 600;
            color: #1a2a47;
        }
        .login-header p {
            font-size: 0.9rem;
            color: #64748b !important;
        }
        .input-group-seamless .input-group-text {
            background-color: transparent;
            border-right: none;
            color: #64748b;
        }
        .input-group-seamless .form-control {
            border-left: none;
            padding-left: 0;
        }
        .input-group-seamless .form-control:focus {
            box-shadow: none;
            border-color: #dee2e6;
        }
        .input-group-seamless:focus-within {
            box-shadow: 0 0 0 0.25rem rgba(13, 110, 253, 0.25);
            border-radius: 0.375rem;
        }
        .input-group-seamless:focus-within .input-group-text, 
        .input-group-seamless:focus-within .form-control,
        .input-group-seamless:focus-within .btn-outline-secondary {
            border-color: #86b7fe;
        }
        .input-group-seamless .btn-outline-secondary {
            border-color: #dee2e6;
            border-left: none;
            background-color: transparent;
            color: #64748b;
        }
        .input-group-seamless .btn-outline-secondary:hover {
            background-color: transparent;
            color: #475569;
        }
        .btn-sign-in {
            background-color: #1a365d;
            border-color: #1a365d;
            color: #fff;
            font-weight: 500;
            padding: 0.6rem 1rem;
            border-radius: 6px;
        }
        .btn-sign-in:hover {
            background-color: #132a4b;
            border-color: #132a4b;
            color: #fff;
        }
        .btn-google {
            border: 1px solid #d1d5db;
            color: #374151;
            font-weight: 500;
            background-color: #fff;
            padding: 0.6rem 1rem;
            border-radius: 6px;
        }
        .btn-google:hover {
            background-color: #f9fafb;
            color: #111827;
        }
        .divider-text {
            color: #94a3b8;
            font-size: 0.875rem;
        }
      `}} />
      <div className="row justify-content-center my-4">
        <div className="col-md-6 col-lg-5">
          <div className="card login-card">
            <div className="card-body p-5">
              <div className="text-center mb-4 login-header">
                <Image src="/images/logo.png" alt="SOET Logo" height={90} width={90} className="mb-3" />
                <h2 className="mb-1">SoET Library</h2>
                <p className="text-muted mb-0">
                  School of Engineering and Technology
                  <br />
                   Samrat Vikramaditya Vishwavidyalaya, Ujjain
                </p>
              </div>

              {authError ? (
                <div className="alert alert-danger rounded-3 fs-sm">
                  <i className="bi bi-exclamation-triangle me-2"></i>
                  {authErrorDescription || "Google sign-in could not be completed. Please try again."}
                </div>
              ) : null}

              {reason === "inactive" ? (
                <div className="alert alert-danger rounded-3 fs-sm">
                  <i className="bi bi-x-circle me-2"></i>
                  Your account is terminated. Please contact the admin.
                </div>
              ) : reason === "reactivate" ? (
                <div className="alert alert-warning rounded-3 fs-sm">
                  <i className="bi bi-arrow-repeat me-2"></i>
                  Your account was removed. Please complete registration again.
                </div>
              ) : null}

              {googleAccount ? (
                <div className="alert alert-warning rounded-3 fs-sm">
                  <i className="bi bi-google me-2"></i>
                  <strong>Google Account Detected!</strong>
                  <br />
                  This account ({userEmail}) doesn&apos;t have a password set.
                  <hr className="my-2" />
                  <div className="d-flex gap-2">
                    <button type="button" className="btn btn-outline-dark btn-sm flex-fill" onClick={handleGoogleAuth} disabled={isGoogleSubmitting}>
                      <i className="bi bi-google"></i> {isGoogleSubmitting ? "Redirecting..." : "Login with Google"}
                    </button>
                    <Link href="/auth/forgot-password" className="btn btn-primary btn-sm flex-fill">
                      <i className="bi bi-key"></i> Set Password
                    </Link>
                  </div>
                </div>
              ) : null}

              <form onSubmit={handleLogin}>
                <div className="mb-3">
                  <label htmlFor="email" className="form-label text-secondary small fw-medium mb-1">Email Address</label>
                  <div className="input-group input-group-seamless">
                    <span className="input-group-text"><i className="bi bi-envelope"></i></span>
                    <input
                      type="email"
                      className="form-control"
                      id="email"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setUserEmail(event.target.value);
                        setGoogleAccount(false);
                      }}
                      required
                      placeholder="Enter your email"
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="password" className="form-label text-secondary small fw-medium mb-1">Password</label>
                  <div className="input-group input-group-seamless">
                    <span className="input-group-text"><i className="bi bi-lock"></i></span>
                    <input
                      type={showPassword ? "text" : "password"}
                      className="form-control"
                      id="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      placeholder="Enter your password"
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

                <div className="d-flex justify-content-between align-items-center mb-4 small">
                  <div className="form-check mb-0">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="remember"
                      checked={rememberMe}
                      onChange={handleRememberMeChange}
                    />
                    <label className="form-check-label text-secondary" htmlFor="remember">Remember me</label>
                  </div>
                  <Link href="/auth/forgot-password" className="text-decoration-none fw-medium" style={{ color: "#1a365d" }}>Forgot Password?</Link>
                </div>

                <button type="submit" className="btn btn-sign-in w-100 mb-4 shadow-sm" disabled={isSubmitting}>
                  <i className="bi bi-box-arrow-in-right me-1"></i> {isSubmitting ? "Signing In..." : "Sign In"}
                </button>
              </form>

              <div className="text-center mb-4 position-relative">
                <hr className="text-muted" />
                <span className="px-3 bg-white divider-text position-absolute top-50 start-50 translate-middle">or</span>
              </div>

              <button type="button" className="btn btn-google w-100 mb-4 d-flex align-items-center justify-content-center shadow-sm" onClick={handleGoogleAuth} disabled={isGoogleSubmitting}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 48 48" className="me-2" aria-hidden="true">
                  <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z" />
                  <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z" />
                  <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z" />
                  <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z" />
                </svg>
                {isGoogleSubmitting ? "Redirecting to Google..." : "Continue with Google"}
              </button>

              <div className="text-center small">
                <p className="mb-0 text-secondary">Don&apos;t have an account? <Link href="/auth/register" className="fw-medium text-decoration-none" style={{ color: "#1a365d" }}>Register here</Link></p>
              </div>

              {showLibrarianRequest || showFacultyRequest ? (
                <div className="mt-4 pt-3 border-top">
                  <p className="text-muted small mb-3 text-center">Staff / Faculty Access</p>
                  <div className="d-grid gap-2 d-sm-flex justify-content-sm-center">
                    {showLibrarianRequest ? (
                      <Link href="/auth/request-librarian-access" className="btn btn-outline-primary btn-sm rounded-pill px-3">
                        <i className="bi bi-person-badge me-1"></i> Request Librarian Access
                      </Link>
                    ) : null}
                    {showFacultyRequest ? (
                      <Link href="/auth/request-faculty-access" className="btn btn-outline-success btn-sm rounded-pill px-3">
                        <i className="bi bi-mortarboard me-1"></i> Request Faculty Access
                      </Link>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
