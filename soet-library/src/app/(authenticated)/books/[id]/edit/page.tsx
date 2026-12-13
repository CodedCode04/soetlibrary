"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "@/components/ui/Toast";
import { supabase } from "@/lib/supabase/client";

type FormState = {
  title: string;
  author: string;
  isbn: string;
  category: string;
  publisher: string;
  publication_year: string;
  total_copies: string;
  available_copies: string;
  description: string;
  shelf_location: string;
};

export default function EditBookPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const bookId = params.id;

  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [frontCoverPreview, setFrontCoverPreview] = useState("");
  const [backCoverPreview, setBackCoverPreview] = useState("");
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [indexFiles, setIndexFiles] = useState<File[]>([]);
  const [indexPreviews, setIndexPreviews] = useState<string[]>([]);
  const [existingIndexImages, setExistingIndexImages] = useState<Array<{ id: string; image_url: string; page_number: number | null }>>([]);
  const frontInputRef = useRef<HTMLInputElement | null>(null);
  const backInputRef = useRef<HTMLInputElement | null>(null);
  const indexInputRef = useRef<HTMLInputElement | null>(null);
  const frontCameraRef = useRef<HTMLInputElement | null>(null);
  const backCameraRef = useRef<HTMLInputElement | null>(null);
  const indexCameraRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState<FormState>({
    title: "",
    author: "",
    isbn: "",
    category: "",
    publisher: "",
    publication_year: "",
    total_copies: "1",
    available_copies: "1",
    description: "",
    shelf_location: "",
  });

  const canSubmit = useMemo(() => form.title.trim() && form.author.trim(), [form.title, form.author]);

  const readPreview = useCallback((file: File, setter: (value: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => setter(String(reader.result || ""));
    reader.readAsDataURL(file);
  }, []);

  const uploadImage = useCallback(
    async (file: File, type: "cover-front" | "cover-back" | "index", indexNumber?: number) => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Session expired. Please login again.");
      }

      const formData = new FormData();
      formData.append("image", file);
      formData.append("type", type);
      if (typeof indexNumber === "number") {
        formData.append("index_number", String(indexNumber));
      }

      const response = await fetch(`/api/books/${bookId}/upload-image`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error || "Image upload failed");
      }
    },
    [bookId],
  );

  const handleFrontChange = useCallback(
    (file: File | null) => {
      if (!file) {
        setFrontFile(null);
        return;
      }
      setFrontFile(file);
      readPreview(file, setFrontCoverPreview);
    },
    [readPreview],
  );

  const handleBackChange = useCallback(
    (file: File | null) => {
      if (!file) {
        setBackFile(null);
        return;
      }
      setBackFile(file);
      readPreview(file, setBackCoverPreview);
    },
    [readPreview],
  );

  const handleIndexChange = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) {
      return;
    }

    const incoming = Array.from(files).slice(0, 20);
    setIndexFiles((prev) => [...prev, ...incoming]);
    incoming.forEach((file) => {
      readPreview(file, (preview) => setIndexPreviews((prev) => [...prev, preview]));
    });
  }, [readPreview]);

  const removeQueuedIndex = useCallback((index: number) => {
    const nextFiles = indexFiles.filter((_, i) => i !== index);
    const nextPreviews = indexPreviews.filter((_, i) => i !== index);
    setIndexFiles(nextFiles);
    setIndexPreviews(nextPreviews);
  }, [indexFiles, indexPreviews]);

  const deleteExistingIndexImage = useCallback(async (imageId: string) => {
    if (!confirm("Delete this index image?")) return;

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Session expired. Please login again.");
      }

      const response = await fetch(`/api/books/index-image/${imageId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const payload = (await response.json()) as { error?: string; success?: boolean };
      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "Failed to delete index image.");
      }

      setExistingIndexImages((prev) => prev.filter((item) => item.id !== imageId));
      toast.success("Index image deleted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete index image.");
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setAllowed(false);
        router.replace("/auth/login");
        return;
      }

      const { data: userRow } = await supabase
        .from("users")
        .select("role,faculty_privileges_enabled")
        .eq("id", user.id)
        .maybeSingle();

      const role = typeof userRow?.role === "string"
        ? userRow.role.toLowerCase()
        : (user.user_metadata?.role as string | undefined);
      const facultyEnabled = typeof userRow?.faculty_privileges_enabled === "boolean"
        ? userRow.faculty_privileges_enabled
        : true;
      const isStaff = role === "admin" || role === "librarian" || (role === "faculty" && facultyEnabled);

      setAllowed(isStaff);

      if (!isStaff) {
        router.replace("/dashboard");
        return;
      }

      const { data: book, error } = await supabase.from("books").select("*").eq("id", bookId).maybeSingle();

      if (error || !book) {
        toast.error("Book not found.");
        router.replace("/books");
        return;
      }

      setForm({
        title: book.title ?? "",
        author: book.author ?? "",
        isbn: book.isbn ?? "",
        category: book.category ?? "",
        publisher: book.publisher ?? "",
        publication_year: book.publication_year ? String(book.publication_year) : "",
        total_copies: String(book.total_copies ?? 1),
        available_copies: String(book.available_copies ?? 1),
        description: book.description ?? "",
        shelf_location: book.shelf_location ?? "",
      });

      setFrontCoverPreview(typeof book.cover_image_url === "string" ? book.cover_image_url : "");

      // Prefer DB field; fall back to legacy 'book-covers' bucket (old Python backend)
      let resolvedBackUrl: string = typeof book.cover_image_back_url === "string" ? book.cover_image_back_url : "";
      if (!resolvedBackUrl) {
        try {
          const { data: legacyFiles } = await supabase.storage.from("book-covers").list(bookId);
          const backFile = (legacyFiles ?? []).find(
            (f: { name: string }) => typeof f.name === "string" && f.name.toLowerCase().startsWith("back"),
          );
          if (backFile) {
            const { data: urlData } = supabase.storage
              .from("book-covers")
              .getPublicUrl(`${bookId}/${backFile.name}`);
            resolvedBackUrl = urlData.publicUrl ?? "";
          }
        } catch {
          // ignore storage errors silently
        }
      }
      setBackCoverPreview(resolvedBackUrl);

      const { data: indexImages } = await supabase
        .from("book_index_images")
        .select("id,image_url,page_number")
        .eq("book_id", bookId)
        .order("page_number", { ascending: true });

      let resolvedIndexImages = (indexImages ?? []).filter(
        (item) => typeof item.image_url === "string" && item.image_url.length > 0,
      );

      // Also scan 'book-covers' bucket for legacy index files if no DB rows found
      if (resolvedIndexImages.length === 0) {
        try {
          const { data: bucketFiles } = await supabase.storage.from("book-covers").list(bookId);
          const indexBucketItems = (bucketFiles ?? [])
            .filter((f: { name: string }) => typeof f.name === "string" && f.name.toLowerCase().startsWith("index"))
            .sort((a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name))
            .map((f: { name: string }, i: number) => {
              const { data: urlData } = supabase.storage
                .from("book-covers")
                .getPublicUrl(`${bookId}/${f.name}`);
              return { id: f.name, image_url: urlData.publicUrl, page_number: i + 1 };
            });
          resolvedIndexImages = indexBucketItems;
        } catch {
          // ignore
        }
      }

      if (resolvedIndexImages.length > 0) {
        setExistingIndexImages(
          resolvedIndexImages.map((item) => ({
            id: String(item.id),
            image_url: String(item.image_url),
            page_number: typeof item.page_number === "number" ? item.page_number : null,
          })),
        );
      }

      setReady(true);
    };

    void init();
  }, [bookId, router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canSubmit) {
      toast.warning("Title and author are required.");
      return;
    }

    setIsSaving(true);

    const payload = {
      title: form.title,
      author: form.author,
      isbn: form.isbn || null,
      category: form.category || null,
      publisher: form.publisher || null,
      publication_year: form.publication_year ? Number(form.publication_year) : null,
      total_copies: Number(form.total_copies || "1"),
      available_copies: Number(form.available_copies || "0"),
      description: form.description || null,
      shelf_location: form.shelf_location || null,
      updated_at: new Date().toISOString(),
    };

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Session expired. Please login again.");
      }

      const response = await fetch(`/api/books/${bookId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error || "Failed to update book.");
      }

      if (frontFile) {
        await uploadImage(frontFile, "cover-front");
      }

      if (backFile) {
        await uploadImage(backFile, "cover-back");
      }

      if (indexFiles.length > 0) {
        const startPage = existingIndexImages.length + 1;
        for (let i = 0; i < indexFiles.length; i += 1) {
          await uploadImage(indexFiles[i], "index", startPage + i);
        }
      }

      toast.success("Book updated successfully.");
      router.push(`/books/${bookId}`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to update book.";
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  if (!ready || !allowed) {
    return <div className="text-center py-5">Loading book data...</div>;
  }

  return (
    <section>
      <style dangerouslySetInnerHTML={{ __html: `
        .card-header-gradient {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
        }
        .form-section {
            margin-bottom: 2rem;
            border: 1px solid #e9ecef;
            border-radius: 8px;
            padding: 1.5rem;
            background-color: #f8f9fa;
        }
        .form-section h5 {
            color: #495057;
            margin-bottom: 1.5rem;
            padding-bottom: 0.75rem;
            border-bottom: 2px solid #667eea;
        }
        .image-upload-box {
            border: 2px dashed #667eea;
            border-radius: 8px;
            padding: 1.5rem;
            text-align: center;
            cursor: pointer;
            transition: all 0.3s ease;
            background-color: #f8f9fa;
        }
        .image-upload-box:hover {
            background-color: #e7f0ff;
            border-color: #764ba2;
        }
        .image-upload-box i {
            font-size: 2rem;
            color: #667eea;
            margin-bottom: 0.5rem;
        }
        .image-upload-stage {
          border: 2px dashed #667eea;
          border-radius: 8px;
          background-color: #f8f9fa;
          padding: 0.75rem;
          min-height: 220px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.3s ease;
          overflow: hidden;
        }
        .image-upload-stage:hover {
          background-color: #e7f0ff;
          border-color: #764ba2;
        }
        .image-preview-container {
          width: 100%;
          height: 220px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .image-preview {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 6px;
        }
        .image-upload-placeholder {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.35rem;
          color: #667eea;
        }
        .image-upload-placeholder small {
          color: #6c757d;
        }
        .preview-container {
            margin-top: 1rem;
        }
        .preview-image {
            max-width: 150px;
            max-height: 200px;
            border-radius: 4px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            margin-top: 0.5rem;
        }
        .form-control:focus {
            border-color: #667eea;
            box-shadow: 0 0 0 0.2rem rgba(102, 126, 234, 0.25);
        }
        .breadcrumb {
          background: none;
          padding: 0;
        }
        .breadcrumb-item a {
          color: #1e3a5f;
          text-decoration: none;
        }
        .breadcrumb-item a:hover {
          color: #152a45;
        }
      `}} />
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link href="/books">Catalog</Link></li>
          <li className="breadcrumb-item"><Link href={`/books/${bookId}`}>{form.title || "Book"}</Link></li>
          <li className="breadcrumb-item active" aria-current="page">Edit</li>
        </ol>
      </nav>

      <div className="container-fluid py-4">
        <div className="row mb-4">
          <div className="col-md-10 mx-auto">
            <h1 className="display-6 mb-1">
              <i className="bi bi-pencil"></i> Edit Book
            </h1>
            <p className="text-muted">Update book details, covers, and index pages.</p>
          </div>
        </div>

        <div className="row">
          <div className="col-md-10 mx-auto">
            <form onSubmit={handleSubmit} className="needs-validation" noValidate>
              <div className="form-section">
                <h5><i className="bi bi-info-circle"></i> Book Details</h5>

                <div className="row">
                  <div className="col-md-8 mb-3">
                    <label className="form-label">Book Title *</label>
                    <input className="form-control" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                  </div>
                  <div className="col-md-4 mb-3">
                    <label className="form-label">ISBN</label>
                    <input className="form-control" value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} />
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label">Author *</label>
                    <input className="form-control" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} required />
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label">Publisher</label>
                    <input className="form-control" value={form.publisher} onChange={(e) => setForm({ ...form, publisher: e.target.value })} />
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Subject / Category</label>
                    <input className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                  </div>
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Shelf Location</label>
                    <input className="form-control" value={form.shelf_location} onChange={(e) => setForm({ ...form, shelf_location: e.target.value })} />
                  </div>
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Publication Year</label>
                    <input type="number" className="form-control" value={form.publication_year} onChange={(e) => setForm({ ...form, publication_year: e.target.value })} />
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Total Copies *</label>
                    <input type="number" min={1} className="form-control" value={form.total_copies} onChange={(e) => setForm({ ...form, total_copies: e.target.value })} required placeholder="Delete and enter any quantity" />
                    <small className="text-muted"><strong>Available:</strong> {form.available_copies || "0"} | <strong>Total:</strong> {form.total_copies || "0"} <i className="bi bi-info-circle ms-1"></i> Fully changeable - select all and type 2, 5, 10, 15, 20, etc.</small>
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label">Description</label>
                  <textarea className="form-control" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
              </div>

              <div className="form-section">
                <h5><i className="bi bi-image"></i> Book Cover Images</h5>
                {(frontCoverPreview || backCoverPreview) && (
                  <div className="mb-4">
                    <label className="form-label d-block mb-3"><strong><i className="bi bi-eye me-1"></i>Current Covers Preview:</strong></label>
                    <div className="row">
                      {frontCoverPreview && (
                        <div className="col-md-3 col-sm-4 col-6 mb-3">
                          <div className="card border-light shadow-sm">
                            <Image src={frontCoverPreview} alt="Front Cover" width={300} height={200} className="card-img-top" style={{ height: 150, objectFit: "cover" }} />
                            <div className="card-body text-center p-2"><small className="text-muted"><i className="bi bi-bookmark me-1"></i>Front Cover</small></div>
                          </div>
                        </div>
                      )}
                      {backCoverPreview && (
                        <div className="col-md-3 col-sm-4 col-6 mb-3">
                          <div className="card border-light shadow-sm">
                            <Image src={backCoverPreview} alt="Back Cover" width={300} height={200} className="card-img-top" style={{ height: 150, objectFit: "cover" }} />
                            <div className="card-body text-center p-2"><small className="text-muted"><i className="bi bi-bookmark me-1"></i>Back Cover</small></div>
                          </div>
                        </div>
                      )}
                    </div>
                    <hr />
                  </div>
                )}

                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label"><i className="bi bi-image me-1"></i>Front Cover</label>
                    <div className="d-flex flex-wrap gap-2 mb-2">
                      <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => frontInputRef.current?.click()}>
                        <i className="bi bi-upload me-1" />Upload
                      </button>
                      <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => frontCameraRef.current?.click()}>
                        <i className="bi bi-camera me-1" />Use Camera
                      </button>
                    </div>
                    <div className="image-upload-stage" onClick={() => frontInputRef.current?.click()} onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add("drag-over"); }} onDragLeave={(e) => { e.preventDefault(); e.currentTarget.classList.remove("drag-over"); }} onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove("drag-over"); if (e.dataTransfer.files?.[0]) handleFrontChange(e.dataTransfer.files[0]); }}>
                      <input
                        ref={frontInputRef}
                        type="file"
                        style={{ display: "none" }}
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleFrontChange(e.target.files?.[0] ?? null)}
                      />
                      <input
                        ref={frontCameraRef}
                        type="file"
                        style={{ display: "none" }}
                        accept="image/jpeg,image/png,image/webp"
                        capture="environment"
                        onChange={(e) => handleFrontChange(e.target.files?.[0] ?? null)}
                      />
                      <div className="image-upload-label">
                        <div className="image-preview-container">
                          {frontCoverPreview ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={frontCoverPreview} alt="Front Cover Preview" className="image-preview" />
                          ) : (
                            <div className="image-upload-placeholder">
                              <i className="bi bi-cloud-arrow-up"></i>
                              <span>Click to select or drag & drop</span>
                              <small>JPG, PNG, WebP (Max 10MB)</small>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label"><i className="bi bi-image me-1"></i>Back Cover</label>
                    <div className="d-flex flex-wrap gap-2 mb-2">
                      <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => backInputRef.current?.click()}>
                        <i className="bi bi-upload me-1" />Upload
                      </button>
                      <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => backCameraRef.current?.click()}>
                        <i className="bi bi-camera me-1" />Use Camera
                      </button>
                    </div>
                    <div className="image-upload-stage" onClick={() => backInputRef.current?.click()} onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add("drag-over"); }} onDragLeave={(e) => { e.preventDefault(); e.currentTarget.classList.remove("drag-over"); }} onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove("drag-over"); if (e.dataTransfer.files?.[0]) handleBackChange(e.dataTransfer.files[0]); }}>
                      <input
                        ref={backInputRef}
                        type="file"
                        style={{ display: "none" }}
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleBackChange(e.target.files?.[0] ?? null)}
                      />
                      <input
                        ref={backCameraRef}
                        type="file"
                        style={{ display: "none" }}
                        accept="image/jpeg,image/png,image/webp"
                        capture="environment"
                        onChange={(e) => handleBackChange(e.target.files?.[0] ?? null)}
                      />
                      <div className="image-upload-label">
                        <div className="image-preview-container">
                          {backCoverPreview ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={backCoverPreview} alt="Back Cover Preview" className="image-preview" />
                          ) : (
                            <div className="image-upload-placeholder">
                              <i className="bi bi-cloud-arrow-up"></i>
                              <span>Click to select or drag & drop</span>
                              <small>JPG, PNG, WebP (Max 10MB)</small>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="form-section">
                <h5><i className="bi bi-file-earmark-image"></i> Index Page Images</h5>
                {existingIndexImages.length > 0 ? (
                  <div className="mb-4">
                    <label className="form-label"><strong><i className="bi bi-images me-1"></i>Current Index Images ({existingIndexImages.length}):</strong></label>
                    <div className="row">
                      {existingIndexImages.map((item, idx) => (
                        <div className="col-md-3 col-sm-4 col-6 mb-3" key={item.id}>
                          <div className="card border-light shadow-sm position-relative" style={{ overflow: "hidden" }}>
                            <Image src={item.image_url} alt={`Index Page ${idx + 1}`} width={300} height={200} className="card-img-top" style={{ height: 150, objectFit: "cover" }} />
                            <div className="card-body text-center p-2">
                              <small className="text-muted d-block">Page {item.page_number ?? idx + 1}</small>
                            </div>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger position-absolute top-0 end-0 m-2"
                              onClick={() => void deleteExistingIndexImage(item.id)}
                              title="Delete this page"
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <hr />
                  </div>
                ) : (
                  <p className="text-muted small mb-3"><i className="bi bi-info-circle me-1"></i>No index images yet. Upload images of the book index pages below.</p>
                )}

                <div className="mb-3">
                  <label className="form-label d-flex align-items-center gap-2">
                    <i className="bi bi-cloud-arrow-up"></i>
                    <span>
                      Add Index Images
                      <span className="badge bg-info ms-2">Multiple files</span>
                      <span className="badge bg-success ms-2">One by one</span>
                    </span>
                  </label>
                  <div className="d-flex flex-wrap gap-2 mb-2">
                    <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => indexInputRef.current?.click()}>
                      <i className="bi bi-images me-1" />Add from Album
                    </button>
                    <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => indexCameraRef.current?.click()}>
                      <i className="bi bi-camera me-1" />Use Camera
                    </button>
                    <span className="small text-muted align-self-center">Up to 20 pages per upload</span>
                  </div>
                  <input
                    ref={indexInputRef}
                    type="file"
                    className="form-control"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) => handleIndexChange(e.target.files)}
                  />
                  <input
                    ref={indexCameraRef}
                    type="file"
                    className="d-none"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    onChange={(e) => handleIndexChange(e.target.files)}
                  />
                  <small className="text-muted d-block mt-2">
                    <i className="bi bi-lightbulb me-1"></i>Select multiple images at once OR add them one by one. (JPG, PNG, or WebP - max 10MB each)
                  </small>
                </div>

                {indexPreviews.length > 0 && (
                  <div className="row mt-3">
                    {indexPreviews.map((preview, idx) => (
                      <div className="col-md-3 col-sm-4 col-6 mb-3" key={`${preview}-${idx}`}>
                        <div className="card border-light shadow-sm position-relative">
                          <Image src={preview} alt={`New index ${idx + 1}`} width={300} height={200} className="card-img-top" style={{ height: 150, objectFit: "cover" }} />
                          <div className="card-body text-center p-2">
                            <small className="text-muted d-block">New Page {idx + 1}</small>
                            <small className="text-muted">{(indexFiles[idx]?.size ? (indexFiles[idx].size / 1024).toFixed(1) : "0")} KB</small>
                          </div>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger position-absolute top-0 end-0 m-2"
                            onClick={() => removeQueuedIndex(idx)}
                            title="Remove this page"
                          >
                            <i className="bi bi-x-lg"></i>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="d-flex gap-2 mt-4">
                <button
                  type="submit"
                  className="btn btn-primary btn-lg flex-grow-1"
                  style={{ backgroundColor: "#1a365d", borderColor: "#1a365d" }}
                  disabled={isSaving || !canSubmit}
                >
                  <i className="bi bi-check-circle"></i> {isSaving ? "Saving..." : "Save Changes"}
                </button>
                <Link href={`/books/${bookId}`} className="btn btn-outline-secondary btn-lg" style={{ color: "#1a365d", borderColor: "#1a365d" }}>
                  <i className="bi bi-x-circle"></i> Cancel
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
