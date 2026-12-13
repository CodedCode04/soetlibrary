"use client";

import Link from "next/link";

export default function PrintActions() {
  return (
    <div className="d-flex gap-2 mb-3 no-print">
      <button type="button" className="btn btn-primary" onClick={() => window.print()}>
        <i className="bi bi-printer me-1"></i> Print / Save as PDF
      </button>
      <Link href="/books" className="btn btn-outline-secondary">
        <i className="bi bi-arrow-left me-1"></i> Back to Catalog
      </Link>
    </div>
  );
}
