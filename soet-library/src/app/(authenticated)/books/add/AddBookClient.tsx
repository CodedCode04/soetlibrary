"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  description: string;
  shelf_location: string;
};

const STORAGE_KEY = "soet.books.add.form";
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

type SuggestionState = {
  authors: string[];
  publishers: string[];
  subjects: string[];
};

export default function AddBookClient() {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [coverPreview, setCoverPreview] = useState<string>("");
  const [backCoverPreview, setBackCoverPreview] = useState<string>("");
  const [indexPreviews, setIndexPreviews] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestionState>({
    authors: [],
    publishers: [],
    subjects: [],
  });
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [indexFiles, setIndexFiles] = useState<File[]>([]);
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
    description: "",
    shelf_location: "",
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    try {
      const saved = JSON.parse(raw) as Partial<FormState>;
      const timer = window.setTimeout(() => {
        setForm((prev) => ({
          ...prev,
          ...saved,
        }));
      }, 0);

      return () => window.clearTimeout(timer);
    } catch {
      // Ignore invalid stored data.
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const payload: FormState = {
      title: form.title,
      author: form.author,
      isbn: form.isbn,
      category: form.category,
      publisher: form.publisher,
      publication_year: form.publication_year,
      total_copies: form.total_copies,
      description: form.description,
      shelf_location: form.shelf_location,
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [form]);

  useEffect(() => {
    const loadSuggestions = async () => {
      const { data } = await supabase
        .from("books")
        .select("author,publisher,category")
        .limit(500);

      if (!data) return;

      const authors = new Set<string>();
      const publishers = new Set<string>();
      const subjects = new Set<string>();

      data.forEach((row) => {
        if (row.author) authors.add(String(row.author));
        if (row.publisher) publishers.add(String(row.publisher));
        if (row.category) subjects.add(String(row.category));
      });

      setSuggestions({
        authors: Array.from(authors).sort(),
        publishers: Array.from(publishers).sort(),
        subjects: Array.from(subjects).sort(),
      });
    };

    void loadSuggestions();
  }, []);

  const canSubmit = useMemo(() => form.title.trim() && form.author.trim(), [form.title, form.author]);

  const readPreview = useCallback((file: File, setter: (value: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => setter(String(reader.result || ""));
    reader.readAsDataURL(file);
  }, []);

  const isFileTooLarge = useCallback((file: File) => file.size > MAX_IMAGE_SIZE, []);

  const handleFrontChange = useCallback(
    (file: File | null) => {
      if (!file) {
        setFrontFile(null);
        setCoverPreview("");
        return;
      }
      if (isFileTooLarge(file)) {
        toast.warning("Front cover image is too large. Max 10MB.");
        return;
      }
      setFrontFile(file);
      readPreview(file, setCoverPreview);
    },
    [isFileTooLarge, readPreview],
  );

  const handleBackChange = useCallback(
    (file: File | null) => {
      if (!file) {
        setBackFile(null);
        setBackCoverPreview("");
        return;
      }
      if (isFileTooLarge(file)) {
        toast.warning("Back cover image is too large. Max 10MB.");
        return;
      }
      setBackFile(file);
      readPreview(file, setBackCoverPreview);
    },
    [isFileTooLarge, readPreview],
  );

  const handleIndexChange = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) {
        return;
      }
      const list = Array.from(files).slice(0, 20);
      const valid = list.filter((file) => !isFileTooLarge(file));
      const rejected = list.length - valid.length;
      if (rejected > 0) {
        toast.warning(`${rejected} image(s) exceeded 10MB and were skipped.`);
      }
      if (valid.length === 0) return;
      setIndexFiles((prev) => [...prev, ...valid]);
      valid.forEach((file) => {
        readPreview(file, (preview) => setIndexPreviews((prev) => [...prev, preview]));
      });
    },
    [isFileTooLarge, readPreview],
  );

  const uploadImage = useCallback(
    async (bookId: string, file: File, type: "cover-front" | "cover-back" | "index", indexNumber?: number) => {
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
        const contentType = response.headers.get("content-type") ?? "";
        if (contentType.includes("application/json")) {
          const payload = (await response.json()) as { error?: string };
          throw new Error(payload.error || "Image upload failed");
        }
        const text = await response.text();
        throw new Error(`Image upload failed: ${text.slice(0, 120)}`);
      }
    },
    [],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canSubmit) {
      toast.warning("Title and author are required.");
      return;
    }

    if (!frontFile) {
      toast.warning("Please upload the front cover image.");
      return;
    }

    setIsSaving(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Session expired. Please login again.");
      }

      const payload = {
        title: form.title,
        author: form.author,
        isbn: form.isbn || null,
        category: form.category || null,
        publisher: form.publisher || null,
        publication_year: form.publication_year ? Number(form.publication_year) : null,
        total_copies: Number(form.total_copies || "1"),
        available_copies: Number(form.total_copies || "1"),
        description: form.description || null,
        shelf_location: form.shelf_location || null,
      };

      const response = await fetch("/api/books", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const contentType = response.headers.get("content-type") ?? "";
        if (contentType.includes("application/json")) {
          const errorPayload = (await response.json()) as { error?: string };
          throw new Error(errorPayload.error || "Failed to add book.");
        }
        const text = await response.text();
        throw new Error(`Failed to add book: ${text.slice(0, 120)}`);
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("application/json")) {
        const text = await response.text();
        throw new Error(`Unexpected response: ${text.slice(0, 120)}`);
      }

      const result = (await response.json()) as { book?: { id?: string } };
      const bookId = result.book?.id;

      if (!bookId) {
        throw new Error("Book created but missing ID.");
      }

      await uploadImage(bookId, frontFile, "cover-front");

      if (backFile) {
        await uploadImage(bookId, backFile, "cover-back");
      }

      if (indexFiles.length > 0) {
        for (let i = 0; i < indexFiles.length; i += 1) {
          await uploadImage(bookId, indexFiles[i], "index", i + 1);
        }
      }

      toast.success("Book added successfully.");
      router.push(`/books/${bookId}`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to add book.";
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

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
          <li className="breadcrumb-item active">Add Book</li>
        </ol>
      </nav>

      <div className="container-fluid py-4">
        <div className="row mb-4">
          <div className="col-md-10 mx-auto">
            <h1 className="display-6 mb-1">
              <i className="bi bi-book-half"></i> Add New Book
            </h1>
            <p className="text-muted">Upload book details with cover images and index pages</p>
          </div>
        </div>

        <div className="row">
          <div className="col-md-10 mx-auto">
            <form onSubmit={handleSubmit} className="needs-validation" noValidate>
              <div className="form-section">
                <h5><i className="bi bi-info-circle"></i> Book Details</h5>

                <div className="row">
                  <div className="col-md-8 mb-3">
                    <label className="form-label">Title *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Quantity *</label>
                    <input
                      type="number"
                      className="form-control"
                      min={1}
                      value={form.total_copies}
                      onChange={(e) => setForm({ ...form, total_copies: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label">Author *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.author}
                      onChange={(e) => setForm({ ...form, author: e.target.value })}
                      list="author-suggestions"
                      required
                    />
                    <datalist id="author-suggestions">
                      {suggestions.authors.map((author) => (
                        <option key={author} value={author} />
                      ))}
                    </datalist>
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label">ISBN</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.isbn}
                      onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                    />
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label">Publisher</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.publisher}
                      onChange={(e) => setForm({ ...form, publisher: e.target.value })}
                      list="publisher-suggestions"
                    />
                    <datalist id="publisher-suggestions">
                      {suggestions.publishers.map((publisher) => (
                        <option key={publisher} value={publisher} />
                      ))}
                    </datalist>
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label">Publication Year</label>
                    <input
                      type="number"
                      className="form-control"
                      min={1800}
                      max={2030}
                      value={form.publication_year}
                      onChange={(e) => setForm({ ...form, publication_year: e.target.value })}
                    />
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label">Category</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g., Computer Science, Fiction"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      list="subject-suggestions"
                    />
                    <datalist id="subject-suggestions">
                      {suggestions.subjects.map((subject) => (
                        <option key={subject} value={subject} />
                      ))}
                    </datalist>
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label">Section</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.shelf_location}
                      onChange={(e) => setForm({ ...form, shelf_location: e.target.value })}
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Brief description of the book..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-section">
                <h5><i className="bi bi-image"></i> Front Cover (Recommended)</h5>
                <div className="d-flex flex-wrap gap-2 mb-3">
                  <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => frontInputRef.current?.click()}>
                    <i className="bi bi-upload me-1" />Upload
                  </button>
                  <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => frontCameraRef.current?.click()}>
                    <i className="bi bi-camera me-1" />Use Camera
                  </button>
                </div>

                <div
                  className="image-upload-box"
                  role="button"
                  tabIndex={0}
                  onClick={() => frontInputRef.current?.click()}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      frontInputRef.current?.click();
                    }
                  }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    handleFrontChange(event.dataTransfer.files?.[0] ?? null);
                  }}
                >
                  <i className="bi bi-cloud-upload"></i>
                  <p className="mb-1" style={{ color: "#667eea", fontWeight: 500 }}>
                    Click to upload or drag & drop
                  </p>
                  <small style={{ color: "#6c757d" }}>JPG, PNG or WebP (max 10MB)</small>
                </div>

                <input
                  ref={frontInputRef}
                  type="file"
                  className="d-none"
                  accept="image/*"
                  onChange={(event) => handleFrontChange(event.target.files?.[0] ?? null)}
                />
                <input
                  ref={frontCameraRef}
                  type="file"
                  className="d-none"
                  accept="image/*"
                  capture="environment"
                  onChange={(event) => handleFrontChange(event.target.files?.[0] ?? null)}
                />

                {coverPreview ? (
                  <div className="preview-container">
                    <Image
                      src={coverPreview}
                      alt="Front cover preview"
                      width={150}
                      height={200}
                      className="preview-image"
                      style={{ objectFit: "cover" }}
                    />
                  </div>
                ) : null}
              </div>

              <div className="form-section">
                <h5><i className="bi bi-image"></i> Back Cover (Optional)</h5>
                <div className="d-flex flex-wrap gap-2 mb-3">
                  <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => backInputRef.current?.click()}>
                    <i className="bi bi-upload me-1" />Upload
                  </button>
                  <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => backCameraRef.current?.click()}>
                    <i className="bi bi-camera me-1" />Use Camera
                  </button>
                </div>

                <div
                  className="image-upload-box"
                  role="button"
                  tabIndex={0}
                  onClick={() => backInputRef.current?.click()}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      backInputRef.current?.click();
                    }
                  }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    handleBackChange(event.dataTransfer.files?.[0] ?? null);
                  }}
                >
                  <i className="bi bi-cloud-upload"></i>
                  <p className="mb-1" style={{ color: "#667eea", fontWeight: 500 }}>
                    Click to upload or drag & drop
                  </p>
                  <small style={{ color: "#6c757d" }}>JPG, PNG or WebP (max 10MB)</small>
                </div>

                <input
                  ref={backInputRef}
                  type="file"
                  className="d-none"
                  accept="image/*"
                  onChange={(event) => handleBackChange(event.target.files?.[0] ?? null)}
                />
                <input
                  ref={backCameraRef}
                  type="file"
                  className="d-none"
                  accept="image/*"
                  capture="environment"
                  onChange={(event) => handleBackChange(event.target.files?.[0] ?? null)}
                />

                {backCoverPreview ? (
                  <div className="preview-container">
                    <Image
                      src={backCoverPreview}
                      alt="Back cover preview"
                      width={150}
                      height={200}
                      className="preview-image"
                      style={{ objectFit: "cover" }}
                    />
                  </div>
                ) : null}
              </div>

              <div className="form-section">
                <h5><i className="bi bi-file-earmark-image"></i> Index/Preview Pages (Optional)</h5>
                <p className="text-muted small">Upload multiple pages from the book preview</p>

                <div className="d-flex flex-wrap gap-2 mb-3">
                  <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => indexInputRef.current?.click()}>
                    <i className="bi bi-images me-1" />Add from Album
                  </button>
                  <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => indexCameraRef.current?.click()}>
                    <i className="bi bi-camera me-1" />Use Camera
                  </button>
                  <span className="small text-muted align-self-center">Up to 20 pages per upload</span>
                </div>

                <div
                  className="image-upload-box"
                  role="button"
                  tabIndex={0}
                  onClick={() => indexInputRef.current?.click()}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      indexInputRef.current?.click();
                    }
                  }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    handleIndexChange(event.dataTransfer.files);
                  }}
                >
                  <i className="bi bi-files"></i>
                  <p className="mb-1" style={{ color: "#667eea", fontWeight: 500 }}>
                    Click to upload multiple images
                  </p>
                  <small style={{ color: "#6c757d" }}>JPG, PNG or WebP (max 10MB each)</small>
                </div>

                <input
                  ref={indexInputRef}
                  type="file"
                  className="d-none"
                  accept="image/*"
                  multiple
                  onChange={(event) => handleIndexChange(event.target.files)}
                />
                <input
                  ref={indexCameraRef}
                  type="file"
                  className="d-none"
                  accept="image/*"
                  capture="environment"
                  onChange={(event) => handleIndexChange(event.target.files)}
                />

                {indexPreviews.length > 0 ? (
                  <div className="row mt-3">
                    {indexPreviews.map((preview, index) => (
                      <div className="col-6 col-md-3 mb-3" key={`${preview}-${index}`}>
                        <div className="position-relative">
                          <Image
                            src={preview}
                            alt={`Index preview ${index + 1}`}
                            width={150}
                            height={200}
                            className="preview-image w-100"
                            style={{ objectFit: "cover" }}
                          />
                          <button
                            type="button"
                            className="btn btn-sm btn-danger position-absolute top-0 end-0 m-2"
                            onClick={() => {
                              setIndexFiles((prev) => prev.filter((_, i) => i !== index));
                              setIndexPreviews((prev) => prev.filter((_, i) => i !== index));
                            }}
                            title="Remove page"
                          >
                            <i className="bi bi-x"></i>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="d-flex gap-2 mt-4">
                <button
                  type="submit"
                  className="btn btn-primary btn-lg flex-grow-1"
                  style={{ backgroundColor: "#1a365d", borderColor: "#1a365d" }}
                  disabled={isSaving}
                >
                  <i className="bi bi-check-circle"></i> {isSaving ? "Saving..." : "Add Book to Library"}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-lg"
                  style={{ color: "#1a365d", borderColor: "#1a365d" }}
                  onClick={() => router.push("/books")}
                >
                  <i className="bi bi-x-circle"></i> Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
