import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser, isStaffUser } from "@/lib/auth/current-user";
import BookDetailActions from "@/components/books/BookDetailActions";
import BookQrActions from "@/components/books/BookQrActions";
import { supabaseAdmin } from "@/lib/supabase/admin";
import QRCode from "qrcode";
import { buildBookQrPayload, buildIssueQrPayload } from "@/lib/qr/payload";
import { buildBookSlug, isUuid } from "@/lib/slug";
import "./view.css";

const appendCacheBust = (url: string | null, version?: number | null) => {
  if (!url || !version) return url;
  if (!url.startsWith("http")) return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}v=${version}`;
};

type BookDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ show?: string }>;
};

export default async function BookDetailPage({ params, searchParams }: BookDetailPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/auth/login");
  }

  let bookId = id;

  if (!isUuid(id)) {
    const { data: slugCandidates } = await supabaseAdmin
      .from("books")
      .select("id,title,author,publisher")
      .eq("is_active", true);

    const match = (slugCandidates ?? []).find((item: { id: string; title: string | null; author: string | null; publisher: string | null }) => {
      const slug = buildBookSlug(item.title ?? undefined, item.author ?? undefined, item.publisher ?? undefined);
      return slug === id;
    });

    if (!match) {
      notFound();
    }

    bookId = match.id;
  }

  const { data: book } = await supabaseAdmin
    .from("books")
    .select("*")
    .eq("id", bookId)
    .maybeSingle();

  if (!book) {
    notFound();
  }

  const rawCoverVersion = typeof book.updated_at === "string" ? Date.parse(book.updated_at) : NaN;
  const coverVersion = Number.isFinite(rawCoverVersion) ? rawCoverVersion : null;

  const available = Number(book.available_copies ?? 0);
  const total = Math.max(1, Number(book.total_copies ?? 1));

  // ── Legacy fallback: covers stored in old 'book-covers' bucket ─────────────
  // The old Python backend did not save cover URLs to the DB.
  // It discovered covers at runtime by listing the storage bucket.
  // We replicate that here so old books also show the covers in React.
  let frontCoverUrl: string | null = typeof book.cover_image_url === "string" ? book.cover_image_url : null;
  let backCoverUrl: string | null = typeof book.cover_image_back_url === "string" ? book.cover_image_back_url : null;

  if (!frontCoverUrl) {
    try {
      const { data: legacyFiles } = await supabaseAdmin.storage
        .from("book-covers")
        .list(bookId);
      const frontCandidates = (legacyFiles ?? [])
        .filter((f) => typeof f.name === "string" && f.name.toLowerCase().startsWith("front"))
        .sort((a, b) => b.name.localeCompare(a.name));
      const frontFile = frontCandidates[0];
      if (frontFile) {
        const { data: urlData } = supabaseAdmin.storage
          .from("book-covers")
          .getPublicUrl(`${bookId}/${frontFile.name}`);
        frontCoverUrl = urlData.publicUrl ?? null;
      }
    } catch {
      // storage lookup failed – ignore silently, same as old Python code
    }
  }

  if (!backCoverUrl) {
    try {
      const { data: legacyFiles } = await supabaseAdmin.storage
        .from("book-covers")
        .list(bookId);
      const backCandidates = (legacyFiles ?? [])
        .filter((f) => typeof f.name === "string" && f.name.toLowerCase().startsWith("back"))
        .sort((a, b) => b.name.localeCompare(a.name));
      const backFile = backCandidates[0];
      if (backFile) {
        const { data: urlData } = supabaseAdmin.storage
          .from("book-covers")
          .getPublicUrl(`${bookId}/${backFile.name}`);
        backCoverUrl = urlData.publicUrl ?? null;
      }
    } catch {
      // storage lookup failed – ignore silently, same as old Python code
    }
  }

  // ── Index images from DB table (new uploads via React app) ──────────────────
  const { data: indexRows } = await supabaseAdmin
    .from("book_index_images")
    .select("id,image_url,page_number")
    .eq("book_id", book.id)
    .order("page_number", { ascending: true });

  // ── Index image sources (priority order) ─────────────────────────────────────
  // 1. book_index_images DB table  → new React uploads (most reliable)
  // 2. book.index_images JSON field → very old legacy format
  // 3. book-index-images bucket    → if new bucket was used but no DB row yet
  // 4. book-covers bucket          → original Python-era storage layout
  const tableGallery = (indexRows ?? [])
    .map((item) => item.image_url)
    .filter((item): item is string => Boolean(item));

  const legacyGallery = Array.isArray(book.index_images)
    ? book.index_images.filter((item: unknown): item is string => typeof item === "string" && item.length > 0)
    : [];

  // Scan buckets only when DB + JSON are both empty (avoid extra storage calls)
  let bucketIndexGallery: string[] = [];
  if (tableGallery.length === 0 && legacyGallery.length === 0) {
    const buildGalleryFromBucket = async (bucket: string) => {
      try {
        const { data: files } = await supabaseAdmin.storage.from(bucket).list(bookId);
        return (files ?? [])
          .filter((f) => typeof f.name === "string" && f.name.toLowerCase().startsWith("index"))
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((f) => {
            const { data: urlData } = supabaseAdmin.storage
              .from(bucket)
              .getPublicUrl(`${bookId}/${f.name}`);
            return urlData.publicUrl;
          });
      } catch {
        return [];
      }
    };

    // Try new dedicated index bucket first, then fall back to legacy book-covers
    bucketIndexGallery = await buildGalleryFromBucket("book-index-images");
    if (bucketIndexGallery.length === 0) {
      bucketIndexGallery = await buildGalleryFromBucket("book-covers");
    }
  }

  const gallery: string[] =
    tableGallery.length   > 0 ? tableGallery :
    legacyGallery.length  > 0 ? legacyGallery :
    bucketIndexGallery;

  const showAllIndexPages = query.show === "all";
  const previewGallery = showAllIndexPages ? gallery : gallery.slice(0, 2);
  const hasMoreIndexPages = gallery.length > 2;
  const bookSlug = buildBookSlug(book.title ?? undefined, book.author ?? undefined, book.publisher ?? undefined) || book.id;
  const frontCoverSrc = appendCacheBust(frontCoverUrl, coverVersion);
  const backCoverSrc = appendCacheBust(backCoverUrl, coverVersion);

  if (isUuid(id) && bookSlug && bookSlug !== id) {
    const { data: slugCandidates } = await supabaseAdmin
      .from("books")
      .select("id,title,author,publisher")
      .eq("is_active", true);

    const matches = (slugCandidates ?? []).filter((item: { id: string; title: string | null; author: string | null; publisher: string | null }) => {
      const slug = buildBookSlug(item.title ?? undefined, item.author ?? undefined, item.publisher ?? undefined);
      return slug === bookSlug;
    });

    if (matches.length === 1) {
      redirect(`/books/${bookSlug}`);
    }
  }
  
  const studentKey = currentUser.student_id || currentUser.roll_number || currentUser.id;
  const qrPayload = !isStaffUser(currentUser)
    ? buildIssueQrPayload({
      bookId: book.id,
      studentKey,
      bookTitle: book.title ?? undefined,
      studentName: currentUser.name ?? undefined,
      studentRoll: currentUser.roll_number ?? currentUser.student_id ?? undefined,
    })
    : buildBookQrPayload(book.id, book.title ?? undefined);

  // Generate QR code image
  let qrSrc = "/images/logo.png";
  try {
    qrSrc = await QRCode.toDataURL(qrPayload, {
      width: 200,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#FFFFFF"
      }
    });
  } catch (error) {
    console.error("Failed to generate QR code:", error);
  }

  return (
    <section>
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link href="/dashboard">Dashboard</Link></li>
          <li className="breadcrumb-item"><Link href="/books">Catalog</Link></li>
          <li className="breadcrumb-item active" aria-current="page">{book.title}</li>
        </ol>
      </nav>

      <div className="row g-4">
        <div className="col-md-8">
          <div className="card shadow-sm">
            <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center flex-wrap gap-2">
              <h5 className="mb-0"><i className="bi bi-book me-2"></i>Book Details</h5>
              {isStaffUser(currentUser) ? (
                <BookDetailActions bookId={book.id} />
              ) : null}
            </div>
            <div className="card-body">
              <div className="row">
                <div className="col-12 mb-4">
                  <h6 className="mb-3"><i className="bi bi-image-fill me-2"></i>Book Covers</h6>
                  <div className="row g-3">
                    {frontCoverSrc && (
                      <div className="col-lg-3 col-md-4 col-sm-6">
                        <div className="book-cover-display position-relative">
                          <Image
                            src={frontCoverSrc}
                            alt={`${book.title} Front Cover`}
                            width={150}
                            height={225}
                            className="rounded img-fluid"
                          />
                          <div className="cover-label"><i className="bi bi-image me-1"></i>Front Cover</div>
                        </div>
                      </div>
                    )}
                    {backCoverSrc && (
                      <div className="col-lg-3 col-md-4 col-sm-6">
                        <div className="book-cover-display position-relative">
                          <Image
                            src={backCoverSrc}
                            alt={`${book.title} Back Cover`}
                            width={150}
                            height={225}
                            className="rounded img-fluid"
                          />
                          <div className="cover-label"><i className="bi bi-image me-1"></i>Back Cover</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="col-md-6">
                  <table className="table table-borderless">
                    <tbody>
                      <tr><th>Book ID:</th><td><code>{book.id.slice(0, 8)}...</code></td></tr>
                      <tr><th>Title:</th><td>{book.title || "Untitled"}</td></tr>
                      <tr><th>Author:</th><td>{book.author || "Unknown"}</td></tr>
                      <tr><th>ISBN:</th><td>{book.isbn || "N/A"}</td></tr>
                      <tr><th>Category:</th><td>{book.category || "N/A"}</td></tr>
                    </tbody>
                  </table>
                </div>
                <div className="col-md-6">
                  <table className="table table-borderless">
                    <tbody>
                      <tr><th>Publisher:</th><td>{book.publisher || "N/A"}</td></tr>
                      <tr><th>Year:</th><td>{book.publication_year || "N/A"}</td></tr>
                      <tr><th>Shelf Location:</th><td>{book.shelf_location || "N/A"}</td></tr>
                      <tr><th>Total Copies:</th><td>{total}</td></tr>
                      <tr><th>Available:</th><td><span className={`badge ${available > 0 ? "bg-success" : "bg-danger"}`}>{available}</span></td></tr>
                      <tr><th>Status:</th><td><span className={`badge ${available > 0 ? "bg-success" : "bg-warning"}`}>{available > 0 ? "Available" : "All Issued"}</span></td></tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {book.description && (
                <>
                  <hr />
                  <h6>Description</h6>
                  <p>{book.description}</p>
                </>
              )}

              {gallery.length > 0 && (
                <>
                  <hr />
                  <h6><i className="bi bi-list-ul me-2"></i>Index Pages ({gallery.length})</h6>
                  <div className="index-images-gallery">
                    {previewGallery.map((item, index) => (
                      <div className="index-image-card" key={`${item}-${index}`}>
                        <Image
                          src={item || "/images/logo.png"}
                          alt={`Index ${index + 1}`}
                          width={150}
                          height={200}
                          className="index-image-thumb"
                        />
                      </div>
                    ))}
                  </div>
                  {hasMoreIndexPages && (
                    <div className="mt-3">
                      <Link
                        href={showAllIndexPages ? `/books/${bookSlug}` : `/books/${bookSlug}?show=all`}
                        className="btn btn-outline-primary btn-sm"
                      >
                        {showAllIndexPages ? "Show Less" : `See All Index Pages (${gallery.length})`}
                      </Link>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card shadow-sm mb-4">
            <div className="card-header"><h5 className="mb-0"><i className="bi bi-qr-code me-2"></i>QR Code</h5></div>
            <div className="card-body text-center">
              <div className="qr-code-container mb-3">
                <Image src={qrSrc} alt="Book QR" width={200} height={200} />
              </div>
              <BookQrActions
                qrSrc={qrSrc}
                qrPayload={qrPayload}
                downloadName={`qr_book_${book.id}.png`}
                bookPath={`/books/${bookSlug}`}
                bookTitle={book.title ?? "SOET Library Book"}
              />
            </div>
          </div>

          {isStaffUser(currentUser) && (
            <div className="card shadow-sm mb-4">
              <div className="card-header"><h5 className="mb-0"><i className="bi bi-lightning me-2"></i>Quick Actions</h5></div>
              <div className="card-body">
                <div className="d-grid gap-2">
                  {available > 0 ? (
                    <Link href={`/transactions/issue?book_id=${book.id}`} className="btn btn-success">
                      <i className="bi bi-box-arrow-right me-2"></i>Issue This Book
                    </Link>
                  ) : (
                    <button className="btn btn-secondary" disabled>
                      <i className="bi bi-x-circle me-2"></i>Not Available
                    </button>
                  )}
                  <Link href={`/books/${book.id}/edit`} className="btn btn-outline-primary">
                    <i className="bi bi-pencil me-2"></i>Edit Details
                  </Link>
                </div>
              </div>
            </div>
          )}

          <div className="card shadow-sm">
            <div className="card-header"><h5 className="mb-0"><i className="bi bi-info-circle me-2"></i>Info</h5></div>
            <div className="card-body">
              <small className="text-muted">
                <p className="mb-1"><strong>Added:</strong> {book.created_at ? new Date(book.created_at).toLocaleDateString() : "N/A"}</p>
                <p className="mb-0"><strong>Updated:</strong> {book.updated_at ? new Date(book.updated_at).toLocaleDateString() : "N/A"}</p>
              </small>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
