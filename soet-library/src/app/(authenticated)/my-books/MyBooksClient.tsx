"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { buildBookSlug } from "@/lib/slug";

type MyBookItem = {
  id: string;
  book_id: string;
  issue_date: string | null;
  due_date: string | null;
  status: string;
  book_title?: string;
  book_author?: string;
};

async function getAccessToken() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

export default function MyBooksClient() {
  const [items, setItems] = useState<MyBookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());

  const loadMyBooks = useCallback(async (showLoader = false) => {
    if (showLoader) {
      setLoading(true);
      setError(null);
    }

    const token = await getAccessToken();
    if (!token) {
      setError("Session expired. Please sign in again.");
      setLoading(false);
      return;
    }

    const response = await fetch("/api/transactions/my", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(payload?.error || "Failed to load your borrowed books.");
      setLoading(false);
      return;
    }

    setItems(Array.isArray(payload.transactions) ? payload.transactions : []);
    setNow(Date.now());
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadMyBooks(false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadMyBooks]);

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0"><i className="bi bi-journal-bookmark"></i> My Borrowed Books</h2>
        <button type="button" className="btn btn-outline-secondary" onClick={() => void loadMyBooks(true)} disabled={loading}>
          <i className="bi bi-arrow-clockwise"></i> Refresh
        </button>
      </div>

      {error ? (
        <div className="alert alert-danger" role="alert">
          <i className="bi bi-exclamation-triangle me-2"></i>{error}
        </div>
      ) : null}

      {loading ? (
        <div className="text-center py-5 text-muted">
          <div className="spinner-border" role="status" aria-hidden="true" />
          <p className="mt-3 mb-0">Loading your books...</p>
        </div>
      ) : items.length > 0 ? (
        <div className="row">
          {items.map((item) => {
            const dueAt = item.due_date ? new Date(item.due_date).getTime() : now;
            const isOverdue = dueAt < now || item.status === "overdue";
            const daysRemaining = Math.max(0, Math.ceil((dueAt - now) / (24 * 60 * 60 * 1000)));

            return (
              <div className="col-md-6 mb-4" key={item.id}>
                <div className={`card shadow h-100 ${isOverdue ? "border-danger" : ""}`}>
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start">
                      <div>
                        <h5 className="card-title">
                          <Link href={`/books/${buildBookSlug(item.book_title ?? undefined, item.book_author ?? undefined) || item.book_id}`} className="text-decoration-none">
                            {item.book_title ?? "Unknown Book"}
                          </Link>
                        </h5>
                        <p className="card-text text-muted">by {item.book_author ?? "Unknown"}</p>
                      </div>
                      {isOverdue ? (
                        <span className="badge bg-danger">Overdue</span>
                      ) : daysRemaining <= 3 ? (
                        <span className="badge bg-warning">Due Soon</span>
                      ) : (
                        <span className="badge bg-success">Active</span>
                      )}
                    </div>

                    <hr />

                    <div className="row">
                      <div className="col-6">
                        <small className="text-muted">Issued:</small><br />
                        {item.issue_date ? item.issue_date.slice(0, 10) : "-"}
                      </div>
                      <div className="col-6">
                        <small className="text-muted">Due:</small><br />
                        {item.due_date ? item.due_date.slice(0, 10) : "-"}
                      </div>
                    </div>

                    <div className="mt-3">
                      {isOverdue ? (
                        <div className="alert alert-danger py-2 mb-0">
                          <small><i className="bi bi-exclamation-triangle"></i> Please return this book immediately!</small>
                        </div>
                      ) : daysRemaining <= 3 ? (
                        <div className="alert alert-warning py-2 mb-0">
                          <small><i className="bi bi-clock"></i> {daysRemaining} days remaining</small>
                        </div>
                      ) : (
                        <small className="text-success">
                          <i className="bi bi-check-circle"></i> {daysRemaining} days remaining
                        </small>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card shadow">
          <div className="card-body text-center py-5">
            <i className="bi bi-book display-1 text-muted"></i>
            <h4 className="mt-3">No Books Borrowed</h4>
            <p className="text-muted">You haven&apos;t borrowed any books yet.</p>
            <Link href="/books" className="btn btn-primary">
              <i className="bi bi-search"></i> Browse Catalog
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
