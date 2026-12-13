"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";

type BookRow = {
  id: string;
  title?: string | null;
  author?: string | null;
  isbn?: string | null;
  accession_no?: string | null;
  total_copies?: number | null;
  available_copies?: number | null;
  cover_image_url?: string | null;
  is_active?: boolean | null;
};

export default function DeleteBookPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [books, setBooks] = useState<BookRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchHint, setSearchHint] = useState<string | null>(null);

  useEffect(() => {
    const guard = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/auth/login");
        return;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("role,faculty_privileges_enabled")
        .eq("id", user.id)
        .maybeSingle();

      const role = String(profile?.role ?? user.user_metadata?.role ?? "").toLowerCase();
      const facultyEnabled = typeof profile?.faculty_privileges_enabled === "boolean"
        ? profile.faculty_privileges_enabled
        : typeof user.user_metadata?.faculty_privileges_enabled === "boolean"
          ? user.user_metadata.faculty_privileges_enabled
          : true;
      const staff = role === "admin" || role === "librarian" || (role === "faculty" && facultyEnabled);
      if (!staff) {
        router.replace("/dashboard");
      }
    };

    void guard();
  }, [router]);

  const normalizedQuery = useMemo(() => search.trim(), [search]);

  const normalizeText = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

  const highlightMatch = (value: string, query: string) => {
    if (!query) return value;
    const safe = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(${safe})`, "ig");
    const parts = value.split(regex);
    return parts.map((part, index) => (
      regex.test(part)
        ? <mark key={`${part}-${index}`} className="px-1">{part}</mark>
        : <span key={`${part}-${index}`}>{part}</span>
    ));
  };

  const scoreBook = useCallback((book: BookRow, query: string) => {
    const normalized = normalizeText(query);
    const title = normalizeText(book.title ?? "");
    const author = normalizeText(book.author ?? "");
    const isbn = normalizeText(book.isbn ?? "");

    const matchesTitle = title.includes(normalized);
    const matchesAuthor = author.includes(normalized);
    const matchesIsbn = isbn.includes(normalized);

    let score = 0;
    if (matchesTitle) score += 120 + normalized.length;
    if (matchesAuthor) score += 100 + normalized.length;
    if (matchesIsbn) score += 140 + normalized.length;

    return score;
  }, []);

  const sortBooks = useCallback((rows: BookRow[], query: string) => {
    if (!query) return rows;
    return [...rows].sort((a, b) => scoreBook(b, query) - scoreBook(a, query));
  }, [scoreBook]);

  const performSearch = useCallback(async (queryOverride?: string) => {
    const q = (queryOverride ?? search).trim();
    if (!q) {
      setBooks([]);
      setSearchHint(null);
      return;
    }

    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Session expired. Please sign in again.");
      }

      const response = await fetch(`/api/books?q=${encodeURIComponent(q)}&includeInactive=1`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });
      const payload = (await response.json()) as { books?: BookRow[]; error?: string };

      if (!response.ok) {
        throw new Error(payload.error || "Failed to search books.");
      }
      setSearchHint(null);

      const initialResults = payload.books ?? [];
      if (initialResults.length > 0) {
        setBooks(sortBooks(initialResults, q));
        return;
      }

      const fallbackQuery = q.length >= 4 ? q.slice(0, -1) : q.length >= 3 ? q.slice(0, 3) : "";
      if (!fallbackQuery || fallbackQuery === q) {
        setBooks([]);
        return;
      }

      const fallbackResponse = await fetch(`/api/books?q=${encodeURIComponent(fallbackQuery)}&includeInactive=1`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });
      const fallbackPayload = (await fallbackResponse.json()) as { books?: BookRow[]; error?: string };
      if (!fallbackResponse.ok) {
        throw new Error(fallbackPayload.error || "Failed to search books.");
      }
      const fallbackResults = fallbackPayload.books ?? [];
      setBooks(sortBooks(fallbackResults, fallbackQuery));
      setSearchHint(`Showing close matches for "${fallbackQuery}"`);
    } catch (error) {
      setBooks([]);
      setSearchHint(null);
      toast.error(error instanceof Error ? error.message : "Failed to search books.");
    } finally {
      setLoading(false);
    }
  }, [search, sortBooks]);

  useEffect(() => {
    if (!normalizedQuery) return;

    const handler = window.setTimeout(() => {
      void performSearch(normalizedQuery);
    }, 350);

    return () => window.clearTimeout(handler);
  }, [normalizedQuery, performSearch]);

  const handleDelete = async (book: BookRow) => {
    const title = book.title || "this book";
    if (!confirm(`Are you sure you want to delete \"${title}\"?\n\nThis will remove the book from the catalog.`)) {
      return;
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      toast.error("Session expired. Please sign in again.");
      return;
    }

    try {
      const response = await fetch(`/api/books/${book.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const payload = (await response.json()) as { success?: boolean; error?: string };
      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "Delete failed.");
      }

      setBooks((prev) => prev.filter((item) => item.id !== book.id));
      toast.success("Book deleted successfully.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Delete failed.");
    }
  };

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h3 mb-0"><i className="bi bi-trash text-danger me-2" />Delete Book</h1>
        <button type="button" className="btn btn-outline-secondary" onClick={() => router.push("/settings")}>
          <i className="bi bi-arrow-left me-1" />Back to Settings
        </button>
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-10">
              <div className="input-group">
                <span className="input-group-text"><i className="bi bi-search" /></span>
                <input
                  type="text"
                  className="form-control"
                  value={search}
                  placeholder="Start typing a title, author, or ISBN..."
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    setSearch(nextValue);
                    if (!nextValue.trim()) {
                      setBooks([]);
                      setSearchHint(null);
                      setLoading(false);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void performSearch();
                    }
                  }}
                />
              </div>
            </div>
            <div className="col-md-2 d-grid">
              <button type="button" className="btn btn-primary" onClick={() => void performSearch()} disabled={loading}>
                <i className="bi bi-search me-1" />{loading ? "Searching..." : "Search"}
              </button>
            </div>
          </div>
          <div className="mt-2 small text-muted">
            Results update as you type. Minor typos will still surface close matches.
          </div>
        </div>
      </div>

      {!search.trim() ? (
        <div className="card shadow-sm">
          <div className="card-body text-center py-5 text-muted">
            <i className="bi bi-search" style={{ fontSize: "3rem" }} />
            <h5 className="mt-3">Search for a Book to Delete</h5>
            <p className="mb-0">Start typing a title, author, or ISBN above.</p>
          </div>
        </div>
      ) : (
        <div className="card shadow-sm">
          <div className="card-header text-white" style={{ backgroundColor: "#1a365d" }}>
            <h5 className="mb-0"><i className="bi bi-exclamation-triangle me-2" />Search Results ({books.length} found)</h5>
          </div>
          <div className="card-body">
            {searchHint ? (
              <div className="alert alert-info py-2">
                <i className="bi bi-lightbulb me-2" />{searchHint}
              </div>
            ) : null}
            {books.length > 0 ? (
              <>
                <div className="alert alert-warning">
                  <i className="bi bi-exclamation-triangle me-2" />
                  <strong>Warning:</strong> Deleting a book removes it from the catalog.
                </div>

                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead className="table-dark">
                      <tr>
                        <th>Cover</th>
                        <th>Title</th>
                        <th>Author</th>
                        <th>ISBN</th>
                        <th>Accession No</th>
                        <th>Copies</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {books.map((book) => (
                        <tr key={book.id}>
                          <td>
                            {book.cover_image_url ? (
                              <Image
                                src={book.cover_image_url}
                                alt={book.title || "Cover"}
                                width={40}
                                height={56}
                                unoptimized
                                style={{ objectFit: "cover" }}
                                className="rounded"
                              />
                            ) : (
                              <div
                                className="bg-light text-muted border rounded d-flex align-items-center justify-content-center"
                                style={{ width: 40, height: 56 }}
                              >
                                <i className="bi bi-book" />
                              </div>
                            )}
                          </td>
                          <td>{book.title ? highlightMatch(book.title, normalizedQuery) : "-"}</td>
                          <td>{book.author ? highlightMatch(book.author, normalizedQuery) : "-"}</td>
                          <td><code>{book.isbn || "-"}</code></td>
                          <td>{book.accession_no || "-"}</td>
                          <td>
                            <span className="badge bg-primary">
                              {book.available_copies ?? 0}/{book.total_copies ?? 0}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${book.is_active === false ? "bg-secondary" : "bg-success"}`}>
                              {book.is_active === false ? "Inactive" : "Active"}
                            </span>
                          </td>
                          <td>
                            <button type="button" className="btn btn-sm btn-danger" onClick={() => void handleDelete(book)}>
                              <i className="bi bi-trash me-1" />Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="text-center py-4 text-muted">
                <i className="bi bi-search" style={{ fontSize: "2.5rem" }} />
                <p className="mt-3 mb-0">No books found matching this query.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
