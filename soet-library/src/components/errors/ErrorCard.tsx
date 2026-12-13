"use client";

import Link from "next/link";

type ErrorCardProps = {
  code: number | string;
  message: string;
  showSupportHint?: boolean;
  showRetry?: boolean;
  onRetry?: () => void;
};

export default function ErrorCard({
  code,
  message,
  showSupportHint = false,
  showRetry = false,
  onRetry,
}: ErrorCardProps) {
  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-8">
          <div className="card shadow">
            <div className="card-body text-center py-5">
              <div className="mb-4">
                <i className="bi bi-exclamation-triangle text-warning" style={{ fontSize: "5rem" }}></i>
              </div>
              <h1 className="display-4">Error {code}</h1>
              <p className="lead text-muted mb-4">{message}</p>

              <div className="mt-4 d-flex justify-content-center flex-wrap gap-2">
                <Link href="/" className="btn btn-primary btn-lg">
                  <i className="bi bi-house me-2"></i>Go to Home
                </Link>
                <button type="button" className="btn btn-outline-secondary btn-lg" onClick={() => window.history.back()}>
                  <i className="bi bi-arrow-left me-2"></i>Go Back
                </button>
                {showRetry && onRetry ? (
                  <button type="button" className="btn btn-outline-primary btn-lg" onClick={onRetry}>
                    <i className="bi bi-arrow-clockwise me-2"></i>Try Again
                  </button>
                ) : null}
              </div>

              {showSupportHint ? (
                <div className="alert alert-info mt-4">
                  <p className="mb-0">
                    <i className="bi bi-info-circle me-2"></i>
                    If this problem persists, please contact the administrator.
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
