"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase/client";

type PendingApprovalClientProps = {
  userName: string;
  userEmail: string;
  requestDate: string;
  requestType: string;
  department: string;
  designation: string;
};

export default function PendingApprovalClient({
  userName,
  userEmail,
  requestDate,
  requestType,
  department,
  designation,
}: PendingApprovalClientProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.replace("/auth/login");
    router.refresh();
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">
          <div className="card shadow-lg border-0">
            <div className="card-body p-5 text-center">
              <div className="mb-4">
                <div className="bg-warning bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center" style={{ width: 100, height: 100 }}>
                  <i className="bi bi-hourglass-split text-warning" style={{ fontSize: 48 }}></i>
                </div>
              </div>

              <h2 className="mb-3">Request Pending Approval</h2>

              <p className="text-muted mb-4">
                Hello <strong>{userName}</strong>,
                <br />
                Your {requestType || "access"} request is currently under review by the administrator.
              </p>

              <div className="alert alert-warning d-flex align-items-center mb-4">
                <i className="bi bi-clock-history me-3 fs-4"></i>
                <div className="text-start">
                  <strong>Status: Pending</strong>
                  <br />
                  <small>Submitted on {requestDate || "N/A"}</small>
                </div>
              </div>

              <div className="card bg-light mb-4">
                <div className="card-body text-start">
                  <h6 className="card-title mb-3">
                    <i className="bi bi-info-circle me-2"></i>Your Request Details
                  </h6>
                  <div className="row g-2">
                    <div className="col-6">
                      <small className="text-muted">Name</small>
                      <p className="mb-2"><strong>{userName}</strong></p>
                    </div>
                    <div className="col-6">
                      <small className="text-muted">Email</small>
                      <p className="mb-2"><strong>{userEmail}</strong></p>
                    </div>
                    <div className="col-6">
                      <small className="text-muted">Requesting Role</small>
                      <p className="mb-2"><strong className="text-capitalize">{requestType || "N/A"}</strong></p>
                    </div>
                    {requestType === "faculty" ? (
                      <>
                        <div className="col-6">
                          <small className="text-muted">Department</small>
                          <p className="mb-2"><strong>{department || "N/A"}</strong></p>
                        </div>
                        {designation ? (
                          <div className="col-12">
                            <small className="text-muted">Designation</small>
                            <p className="mb-0"><strong>{designation}</strong></p>
                          </div>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <p className="text-muted small mb-2">
                  <i className="bi bi-envelope me-1"></i>
                  You will receive an email notification once your request is reviewed.
                </p>
                <p className="text-muted small mb-0">
                  <i className="bi bi-clock me-1"></i>
                  Typical review time: 24-48 hours
                </p>
              </div>

              <div className="d-grid gap-2">
                <button type="button" className="btn btn-outline-secondary" onClick={handleLogout} disabled={signingOut}>
                  <i className="bi bi-box-arrow-left me-2"></i>{signingOut ? "Logging out..." : "Logout"}
                </button>
              </div>

              <hr className="my-4" />

              <p className="text-muted small mb-0">Need help? Contact the library administrator.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
