import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container py-5 text-center">
      <h1 className="display-6 mb-3">404 - Page Not Found</h1>
      <p className="text-muted mb-4">The page you requested does not exist or has been moved.</p>
      <div className="d-flex justify-content-center gap-2">
        <Link href="/dashboard" className="btn btn-primary">Go to Dashboard</Link>
        <Link href="/books" className="btn btn-outline-primary">Go to Catalog</Link>
      </div>
    </section>
  );
}
