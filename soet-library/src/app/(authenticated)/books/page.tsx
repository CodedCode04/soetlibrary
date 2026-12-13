import Image from "next/image";
import Link from "next/link";
import { getCurrentUser, isStaffUser } from "@/lib/auth/current-user";
import { supabaseAdmin } from "@/lib/supabase/admin";
import BooksSelectAllClient from "@/app/(authenticated)/books/BooksSelectAllClient";
import QrPrintSubmitButton from "@/app/(authenticated)/books/QrPrintSubmitButton";
import "./books.css";

type BooksPageProps = {
  searchParams: Promise<{
    q?: string;
    category?: string;
    status?: string;
    page?: string;
  }>;
};

const appendCacheBust = (url: string | null, version?: number | null) => {
  if (!url || !version) return url;
  if (!url.startsWith("http")) return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}v=${version}`;
};

const PAGE_SIZE = 12;

export default async function BooksPage({ searchParams }: BooksPageProps) {
  const currentUser = await getCurrentUser();
  const params = await searchParams;
  const query = (params.q ?? "").trim();
  const category = (params.category ?? "").trim();
  const status = (params.status ?? "").trim();
  const page = Math.max(1, Number(params.page ?? "1"));
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let booksQuery = supabaseAdmin
    .from("books")
    .select("id,title,author,category,cover_image_url,cover_image_back_url,cover_image_type,available_copies,total_copies,updated_at", { count: "exact" })
    .eq("is_active", true)
    .order("title", { ascending: true })
    .range(from, to);

  if (query) {
    booksQuery = booksQuery.or(`title.ilike.%${query}%,author.ilike.%${query}%`);
  }

  if (category) {
    booksQuery = booksQuery.eq("category", category);
  }

  if (status === "Available") {
    booksQuery = booksQuery.gt("available_copies", 0);
  }

  if (status === "Issued") {
    booksQuery = booksQuery.lte("available_copies", 0);
  }

  const [{ data: books, count }, { data: categoryRows }] = await Promise.all([
    booksQuery,
    supabaseAdmin.from("books").select("category").eq("is_active", true).not("category", "is", null),
  ]);

  const resolveCoverUrl = async (bookId: string, coverUrl: string | null, version?: number | null) => {
    if (coverUrl) return appendCacheBust(coverUrl, version);
    try {
      const { data: files } = await supabaseAdmin.storage
        .from("book-covers")
        .list(bookId);
      const frontCandidates = (files ?? [])
        .filter((file) => typeof file.name === "string" && file.name.toLowerCase().startsWith("front"))
        .sort((a, b) => b.name.localeCompare(a.name));
      const frontFile = frontCandidates[0];
      if (!frontFile) return null;
      const { data: urlData } = supabaseAdmin.storage
        .from("book-covers")
        .getPublicUrl(`${bookId}/${frontFile.name}`);
      return appendCacheBust(urlData.publicUrl ?? null, version);
    } catch {
      return null;
    }
  };

  const resolvedBooks = await Promise.all(
    (books ?? []).map(async (book) => {
      const rawCoverVersion = typeof book.updated_at === "string" ? Date.parse(book.updated_at) : NaN;
      const coverVersion = Number.isFinite(rawCoverVersion) ? rawCoverVersion : null;
      return {
        ...book,
        resolved_cover_url: await resolveCoverUrl(
          book.id,
          typeof book.cover_image_url === "string" && book.cover_image_url.length > 0
            ? book.cover_image_url
            : null,
          coverVersion,
        ),
      };
    }),
  );

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const categories = Array.from(new Set((categoryRows ?? []).map((row) => row.category).filter(Boolean))).sort();

  return (
    <section>
      <div className="catalog-header mb-3">
        <div className="catalog-title">
          <h1 className="h3 mb-0"><i className="bi bi-book me-2" aria-hidden="true" />Book Catalog</h1>
        </div>
        <div className="catalog-actions">
          <Link href="/transactions/scan" className="btn btn-outline-primary catalog-btn scan-btn">
            <i className="bi bi-qr-code-scan"></i>
            <span>Scan QR</span>
          </Link>
          {isStaffUser(currentUser) ? (
            <Link href="/books/add" className="btn btn-primary catalog-btn add-btn">
              <i className="bi bi-plus-circle"></i>
              <span>Add Book</span>
            </Link>
          ) : null}
        </div>
      </div>

      <form className="card shadow-sm p-3 mb-4" method="get">
        <div className="row g-2 align-items-center">
          <div className="col-lg-5 col-md-12">
            <div className="input-group">
              <span className="input-group-text"><i className="bi bi-search"></i></span>
              <input
                name="q"
                defaultValue={query}
                className="form-control"
                placeholder="Search by title, author, or ISBN"
              />
            </div>
          </div>
          <div className="col-lg-3 col-sm-6">
            <select name="category" defaultValue={category} className="form-select">
              <option value="">All Categories</option>
              {categories.map((item) => (
                <option value={item} key={item}>{item}</option>
              ))}
            </select>
          </div>
          <div className="col-lg-2 col-sm-6">
            <select name="status" defaultValue={status} className="form-select">
              <option value="">All Status</option>
              <option value="Available">Available</option>
              <option value="Issued">Issued</option>
            </select>
          </div>
          <div className="col-lg-2 col-12">
            <button className="btn btn-primary w-100" type="submit">
              <i className="bi bi-search d-lg-none"></i>
              <span className="d-none d-lg-inline">Search</span>
            </button>
          </div>
        </div>
      </form>

      <div className="alert alert-light border mb-3" role="alert">
        <i className="bi bi-info-circle"></i> Showing <strong>{(books ?? []).length}</strong> book{(books ?? []).length !== 1 ? "s" : ""}
      </div>

      <form method="get" action="/books/qr-print" id="qr-print-form">
        {isStaffUser(currentUser) ? (
          <div className="mb-3 d-flex justify-content-between align-items-center">
            <BooksSelectAllClient formId="qr-print-form" />
            <QrPrintSubmitButton formId="qr-print-form" className="btn btn-outline-dark btn-sm" />
          </div>
        ) : null}

        <div className="book-grid">
          {(books ?? []).length === 0 ? (
            <div className="alert alert-warning text-center w-100" role="alert">
              <i className="bi bi-search d-block fs-1 mb-2"></i>
              <p className="mb-0 fw-bold">No books found</p>
              <p className="mb-0"><small>Try adjusting your filters or search terms.</small></p>
            </div>
          ) : (
            resolvedBooks.map((book) => {
              const available = Number(book.available_copies ?? 0);
              const total = Number(book.total_copies ?? 0);
              const inStock = available > 0;
              const bookImage = typeof book.resolved_cover_url === "string" && book.resolved_cover_url.length > 0
                ? book.resolved_cover_url
                : "/images/book-placeholder.svg";

              return (
                <div className="card book-card" key={book.id}>
                  {isStaffUser(currentUser) ? (
                    <label className="book-select-box" title="Select for QR PDF">
                      <input type="checkbox" name="ids" value={book.id} />
                    </label>
                  ) : null}
                  <Link href={`/books/${book.id}`} className="text-decoration-none" title={book.title}>
                    <div className="book-cover">
                      <Image
                        src={bookImage}
                        alt={book.title}
                        fill
                        sizes="(max-width: 576px) 140px, 160px"
                        style={{ objectFit: bookImage.endsWith(".svg") ? "scale-down" : "cover", padding: bookImage.endsWith(".svg") ? "1rem" : "0" }}
                      />
                      {!book.cover_image_url && (
                        <div className="book-cover-placeholder">
                          <i className="bi bi-book"></i>
                        </div>
                      )}
                    </div>
                  </Link>
                  <div className="book-info">
                    <Link href={`/books/${book.id}`} className="text-decoration-none">
                      <h6 className="book-title">{book.title || "Untitled"}</h6>
                    </Link>
                    <p className="book-author">{book.author || "Unknown Author"}</p>

                    {book.category ? (
                      <div className="book-meta">
                        <i className="bi bi-tag"></i> {book.category}
                      </div>
                    ) : null}

                    <div className="book-status">
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          <span className="fw-bold">{available}/{total}</span>
                          <span className="text-muted"> copies</span>
                        </div>
                        <div>
                          {inStock ? (
                            <span className="badge bg-success-subtle text-success-emphasis rounded-pill">Available</span>
                          ) : (
                            <span className="badge bg-danger-subtle text-danger-emphasis rounded-pill">Unavailable</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </form>

      <nav className="mt-4" aria-label="Catalog pagination">
        <ul className="pagination justify-content-center">
          <li className={`page-item ${page <= 1 ? "disabled" : ""}`}>
            <Link
              className="page-link"
              href={`/books?page=${Math.max(1, page - 1)}&q=${encodeURIComponent(query)}&category=${encodeURIComponent(category)}&status=${encodeURIComponent(status)}`}
            >
              Previous
            </Link>
          </li>
          <li className="page-item active"><span className="page-link">{page}</span></li>
          <li className={`page-item ${page >= totalPages ? "disabled" : ""}`}>
            <Link
              className="page-link"
              href={`/books?page=${Math.min(totalPages, page + 1)}&q=${encodeURIComponent(query)}&category=${encodeURIComponent(category)}&status=${encodeURIComponent(status)}`}
            >
              Next
            </Link>
          </li>
        </ul>
      </nav>

      <style>{`
        .book-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
          gap: 1.5rem;
          margin-top: 1.5rem;
        }

        .book-card {
          border: none;
          background-color: #fff;
          border-radius: 8px;
          overflow: hidden;
          transition: all 0.3s ease;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
          display: flex;
          flex-direction: column;
        }

        .book-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 6px 12px rgba(0, 0, 0, 0.15);
        }

        .book-cover {
          width: 100%;
          padding-top: 140%;
          position: relative;
          background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
          overflow: hidden;
        }

        .book-info {
          padding: 0.75rem;
          flex-grow: 1;
          display: flex;
          flex-direction: column;
          text-align: left;
        }

        .book-title {
          font-weight: 600;
          font-size: 0.9rem;
          line-height: 1.3;
          margin: 0 0 0.25rem 0;
          color: #212529;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .book-author {
          font-size: 0.8rem;
          color: #6c757d;
          margin: 0 0 0.5rem 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .book-meta {
          font-size: 0.75rem;
          color: #888;
          margin-bottom: 0.5rem;
        }

        .book-status {
          font-size: 0.8rem;
          margin-top: auto;
          padding-top: 0.5rem;
          border-top: 1px solid #f0f0f0;
        }

        @media (max-width: 576px) {
          .book-grid {
            grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
            gap: 1rem;
          }

          .book-info {
            padding: 0.5rem;
          }

          .book-title {
            font-size: 0.85rem;
          }

          .book-author {
            font-size: 0.75rem;
          }
        }
      `}</style>
    </section>
  );
}
