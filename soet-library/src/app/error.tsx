"use client";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="container py-5 text-center">
      <h1 className="h3 mb-3">Something went wrong</h1>
      <p className="text-muted mb-4">{error.message || "An unexpected error occurred."}</p>
      <button type="button" className="btn btn-primary" onClick={reset}>Try Again</button>
    </section>
  );
}
