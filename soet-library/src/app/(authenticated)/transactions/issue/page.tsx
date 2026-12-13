"use client";

import Link from "next/link";
import IssueBookForm from "./IssueBookForm";

export default function IssueBookPage() {
  return (
    <section>
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link href="/transactions" className="text-decoration-none">Transactions</Link></li>
          <li className="breadcrumb-item active">Issue Book</li>
        </ol>
      </nav>

      <div className="row justify-content-center">
        <div className="col-md-10">
          <div className="card shadow">
            <div className="card-header bg-success text-white d-flex justify-content-between align-items-center">
              <h5 className="mb-0"><i className="bi bi-box-arrow-right me-2"></i> Issue Book to Borrower</h5>
              <Link href="/transactions/scan" className="btn btn-sm btn-outline-light">
                <i className="bi bi-qr-code-scan me-1"></i> Scan Issue QR
              </Link>
            </div>
            <div className="card-body">
              <IssueBookForm />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

