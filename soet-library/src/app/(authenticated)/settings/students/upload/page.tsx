"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";

// ─── Branch options matching old Python backend ───────────────────────────────
// Branch definitions are now fetched from the API

function formatBatchLabel(batchYear: string, course: string) {
  if (!batchYear || !course) return batchYear;
  const parts = batchYear.split("-");
  if (parts.length === 2) {
    const start = parseInt(parts[0], 10);
    if (!isNaN(start)) {
      if (course === "MTech") return `${start}-${start + 2}`;
      if (course === "BTech") return `${start}-${start + 4}`;
    }
  }
  return batchYear;
}

// ─── Semester calculation (mirrors Python backend logic) ──────────────────────
function calcSemester(batchYear: string, course: "BTech" | "MTech") {
  if (!batchYear) return null;
  const startYear = parseInt(batchYear.split("-")[0], 10);
  if (isNaN(startYear)) return null;
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1-based
  const yearsElapsed = currentYear - startYear;
  const maxYears = course === "BTech" ? 4 : 2;
  const maxSem = course === "BTech" ? 8 : 4;
  if (yearsElapsed > maxYears) return { sem: maxSem, year: maxYears, graduated: true };
  const year = Math.max(1, yearsElapsed + 1);
  // Odd sem = Jul–Dec, Even sem = Jan–Jun
  const sem = currentMonth >= 7
    ? (yearsElapsed * 2) + 1
    : Math.max(1, yearsElapsed * 2);
  return { sem: Math.min(sem, maxSem), year, graduated: false };
}

type BatchRow = { id: string; batch_year: string; start_year: number };
type ManualRow = { roll_no: string; name: string; email: string; phone: string };
type UploadResult = {
  processed: number; inserted: number; updated: number; skipped: number;
  warnings?: number; semester?: number; year?: number;
  batch?: string; branch?: string; course?: string;
};

function newRow(): ManualRow { return { roll_no: "", name: "", email: "", phone: "" }; }

const MAX_ROWS = 20;

export default function UploadStudentsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"file" | "manual">("file");

  // ── Form state ──────────────────────────────────────────────────────────────
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [course, setCourse] = useState<"BTech" | "MTech" | "">("");
  const [batchYear, setBatchYear] = useState("");
  const [branch, setBranch] = useState("");
  const [branchOptions, setBranchOptions] = useState<{ code: string, name: string }[]>([]);
  const [updateExisting, setUpdateExisting] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [manualRows, setManualRows] = useState<ManualRow[]>([newRow()]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [countdown, setCountdown] = useState(20);
  const [redirectCancelled, setRedirectCancelled] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Auth guard ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const guard = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/auth/login"); return; }
      const { data: profile } = await supabase.from("users")
        .select("role,faculty_privileges_enabled").eq("id", user.id).maybeSingle();
      const role = String(profile?.role ?? user.user_metadata?.role ?? "").toLowerCase();
      const fac = profile?.faculty_privileges_enabled ?? user.user_metadata?.faculty_privileges_enabled ?? true;
      const staff = role === "admin" || role === "librarian" || (role === "faculty" && fac);
      if (!staff) router.replace("/dashboard");
    };
    void guard();
  }, [router]);

  // ── Load batches from API ───────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch("/api/settings/batches?active=1", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (res.ok) {
        const body = (await res.json()) as { batches: BatchRow[] };
        setBatches(body.batches ?? []);
      }
    };
    void load();
  }, []);

  // ── Load branches from API based on selected course ──────────────────────────
  useEffect(() => {
    const loadBranches = async () => {
      if (!course) {
        setBranchOptions([]);
        return;
      }
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch("/api/settings/branches?active=1", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (res.ok) {
        const body = (await res.json()) as { branches: { code: string, name: string }[] };
        const filtered = body.branches?.filter(b => b.code.toUpperCase().includes(course.toUpperCase())) ?? [];
        setBranchOptions(filtered);
      }
    };
    void loadBranches();
  }, [course]);

  // ── Countdown after successful upload ───────────────────────────────────────
  useEffect(() => {
    if (!result || redirectCancelled) return;
    if (countdown <= 0) { router.push("/settings/students"); return; }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [result, countdown, redirectCancelled, router]);

  // ── Derived state ───────────────────────────────────────────────────────────
  const semInfo = useMemo(
    () => (course && batchYear ? calcSemester(batchYear, course as "BTech" | "MTech") : null),
    [course, batchYear],
  );
  const validManualRows = useMemo(
    () => manualRows.filter((r) => r.roll_no.trim() && r.name.trim()),
    [manualRows],
  );

  // ── When course changes reset branch ───────────────────────────────────────
  const handleCourseChange = (c: string) => {
    setCourse(c as "BTech" | "MTech" | "");
    setBranch("");
  };

  // ── Token helper ───────────────────────────────────────────────────────────
  const getToken = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  }, []);

  // ── File upload submit ─────────────────────────────────────────────────────
  const handleProcessFile = async () => {
    if (!file)      return toast.warning("Please select a file first.");
    if (!course)    return toast.warning("Please select a course.");
    if (!batchYear) return toast.warning("Please select a batch year.");
    if (!branch)    return toast.warning("Please select a branch.");

    const token = await getToken();
    if (!token) return toast.error("Session expired. Please sign in again.");

    const fd = new FormData();
    fd.append("student_file", file);
    fd.append("batch", batchYear);
    fd.append("branch", branch);
    fd.append("course", course);
    fd.append("update_existing", updateExisting ? "1" : "0");

    setSubmitting(true);
    try {
      const res = await fetch("/api/settings/students/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });

      let payload: UploadResult & { error?: string };
      const contentType = res.headers.get("content-type") ?? "";
      if (contentType.includes("application/json")) {
        payload = (await res.json()) as UploadResult & { error?: string };
      } else {
        // Non-JSON response means a server/network error (e.g. Cloudflare 524)
        const text = await res.text();
        throw new Error(`Server error (${res.status}): ${text.slice(0, 120)}`);
      }

      if (!res.ok) throw new Error(payload.error || "Upload failed.");
      setResult({ ...payload, batch: batchYear, branch, course });
      setCountdown(20);
      setRedirectCancelled(false);
      toast.success("File processed successfully.");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Upload failed.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Manual entry submit ────────────────────────────────────────────────────
  const handleProcessManual = async () => {
    if (!course)    return toast.warning("Please select a course.");
    if (!batchYear) return toast.warning("Please select a batch year.");
    if (!branch)    return toast.warning("Please select a branch.");
    if (validManualRows.length === 0) return toast.warning("Add at least one valid student row.");

    const token = await getToken();
    if (!token) return toast.error("Session expired. Please sign in again.");

    setSubmitting(true);
    try {
      const res = await fetch("/api/settings/students", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ batch: batchYear, branch, course, update_existing: updateExisting, students: validManualRows }),
      });
      const payload = (await res.json()) as UploadResult & { error?: string };
      if (!res.ok) throw new Error(payload.error || "Upload failed.");
      setResult({ ...payload, batch: batchYear, branch, course });
      setCountdown(20);
      setRedirectCancelled(false);
      toast.success("Students saved successfully.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Manual row helpers ─────────────────────────────────────────────────────
  const updateRow = (idx: number, field: keyof ManualRow, val: string) =>
    setManualRows((rows) => rows.map((r, i) => i === idx ? { ...r, [field]: val } : r));

  const addRow = () =>
    setManualRows((rows) => rows.length < MAX_ROWS ? [...rows, newRow()] : rows);

  const removeRow = (idx: number) =>
    setManualRows((rows) => rows.length > 1 ? rows.filter((_, i) => i !== idx) : rows);

  // Auto-add row when typing in last row
  const handleRowInput = (idx: number, field: keyof ManualRow, val: string) => {
    updateRow(idx, field, val);
    if (idx === manualRows.length - 1 && manualRows.length < MAX_ROWS && val.trim()) {
      setManualRows((rows) => [...rows, newRow()]);
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <section>
      {/* Breadcrumb */}
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link href="/settings">Settings</Link></li>
          <li className="breadcrumb-item"><Link href="/settings/students">Student Master Data</Link></li>
          <li className="breadcrumb-item active">Upload</li>
        </ol>
      </nav>

      {/* ── Upload Result Banner ── */}
      {result && (
        <div className={`card shadow-lg mb-4 ${redirectCancelled ? "border-primary" : "border-success"}`}>
          <div className="card-header bg-success text-white d-flex justify-content-between align-items-center">
            <h5 className="mb-0"><i className="bi bi-check-circle-fill me-2"></i>Upload Successful!</h5>
            {redirectCancelled ? (
              <span className="badge bg-secondary text-white fs-6">
                <i className="bi bi-check me-1"></i>Staying on page
              </span>
            ) : (
              <span className={`badge fs-6 ${countdown <= 5 ? "bg-warning text-dark" : "bg-light text-success"}`}>
                Redirecting in {countdown}s
              </span>
            )}
          </div>
          <div className="card-body">
            {/* Stats */}
            <div className="row text-center mb-4">
              {[
                { label: "Total Processed", value: result.processed, bg: "bg-primary" },
                { label: "New Students",    value: result.inserted,  bg: "bg-success" },
                { label: "Updated",         value: result.updated,   bg: "bg-info" },
                { label: "Skipped",         value: result.skipped,   bg: "bg-warning text-dark" },
              ].map((s) => (
                <div className="col-md-3 mb-2" key={s.label}>
                  <div className={`p-3 ${s.bg} rounded text-white`}>
                    <h2 className="mb-0">{s.value ?? 0}</h2>
                    <small>{s.label}</small>
                  </div>
                </div>
              ))}
            </div>

            {/* Details */}
            <div className="alert alert-info mb-3">
              <h6 className="mb-2"><i className="bi bi-info-circle me-1"></i>Upload Details:</h6>
              <ul className="mb-0">
                {result.batch   && <li><strong>Batch:</strong> {result.batch}</li>}
                {result.branch  && <li><strong>Branch:</strong> {result.branch}</li>}
                {result.course  && <li><strong>Course:</strong> {result.course}</li>}
                {result.semester && <li><strong>Auto-calculated Semester:</strong> {result.semester} (Year {result.year})</li>}
                {(result.warnings ?? 0) > 0 && (
                  <li className="text-warning"><strong>Warnings:</strong> {result.warnings} rows had issues</li>
                )}
              </ul>
            </div>

            {/* Progress bar */}
            <div className="progress mb-3" style={{ height: 8 }}>
              <div
                className={`progress-bar ${redirectCancelled ? "bg-secondary" : "bg-success progress-bar-striped progress-bar-animated"}`}
                style={{ width: redirectCancelled ? "100%" : `${((20 - countdown) / 20) * 100}%` }}
              />
            </div>

            <div className="d-flex justify-content-between">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setRedirectCancelled(true)}
                disabled={redirectCancelled}
              >
                <i className="bi bi-x-circle me-1"></i>Stay Here (Upload More)
              </button>
              <Link href="/settings/students" className="btn btn-success">
                <i className="bi bi-arrow-right me-1"></i>Go to Student List Now
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="row">
        {/* ── Main form card (col-8) ── */}
        <div className="col-md-8">
          <div className="card shadow">
            <div className="card-header bg-primary text-white">
              <h5 className="mb-0"><i className="bi bi-upload me-2"></i>Add Student Data</h5>
            </div>
            <div className="card-body">
              {/* Tab navigation */}
              <ul className="nav nav-tabs mb-4" role="tablist">
                <li className="nav-item" role="presentation">
                  <button
                    className={`nav-link ${tab === "file" ? "active" : ""}`}
                    onClick={() => setTab("file")}
                  >
                    <i className="bi bi-file-earmark-arrow-up me-1"></i>File Upload
                  </button>
                </li>
                <li className="nav-item" role="presentation">
                  <button
                    className={`nav-link ${tab === "manual" ? "active" : ""}`}
                    onClick={() => setTab("manual")}
                  >
                    <i className="bi bi-pencil-square me-1"></i>Manual Entry (up to {MAX_ROWS})
                  </button>
                </li>
              </ul>

              {/* ─── FILE UPLOAD TAB ─── */}
              {tab === "file" && (
                <div>
                  <div className="alert alert-info">
                    <i className="bi bi-info-circle me-1"></i>
                    <strong>Step 1:</strong> Select batch year and branch. Semester will be auto-calculated!
                  </div>

                  {/* Course / Batch / Branch row */}
                  <div className="row mb-4">
                    <div className="col-md-4 mb-3">
                      <label htmlFor="file-course" className="form-label">Course *</label>
                      <select
                        id="file-course"
                        className="form-select"
                        value={course}
                        onChange={(e) => handleCourseChange(e.target.value)}
                        required
                      >
                        <option value="">-- Select Course --</option>
                        <option value="BTech">B.Tech (4 Years)</option>
                        <option value="MTech">M.Tech (2 Years)</option>
                      </select>
                    </div>
                    <div className="col-md-4 mb-3">
                      <label htmlFor="file-batch" className="form-label">Batch Year *</label>
                      <select
                        id="file-batch"
                        className="form-select"
                        value={batchYear}
                        onChange={(e) => setBatchYear(e.target.value)}
                        required
                      >
                        <option value="">-- Select Batch --</option>
                        {batches.map((b) => (
                          <option key={b.id} value={b.batch_year}>{formatBatchLabel(b.batch_year, course)}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-4 mb-3">
                      <label htmlFor="file-branch" className="form-label">Branch *</label>
                      <select
                        id="file-branch"
                        className="form-select"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        disabled={!course}
                        required
                      >
                        <option value="">{course ? "-- Select Branch --" : "-- Select Course First --"}</option>
                        {branchOptions.map((b) => (
                          <option key={b.code} value={b.code}>{b.code} - {b.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Semester preview */}
                  {semInfo && (
                    <div className={`alert ${semInfo.graduated ? "alert-warning" : "alert-success"} mb-4`}>
                      <i className="bi bi-calendar-check me-1"></i>
                      <strong>Auto-calculated:</strong>{" "}
                      {semInfo.graduated
                        ? <><strong>Batch Graduated</strong> – {course} {batchYear} batch has already graduated</>
                        : <>
                            <strong>Semester {semInfo.sem}</strong> (Year {semInfo.year}) for {course} {batchYear} batch
                            {semInfo.sem >= (course === "BTech" ? 8 : 4) && (
                              <span className="badge bg-warning ms-2">Graduating Batch</span>
                            )}
                          </>
                      }
                    </div>
                  )}

                  <div className="alert alert-info">
                    <i className="bi bi-file-earmark-pdf me-1"></i>
                    <strong>Step 2:</strong> Upload PDF file with student list (roll numbers and names)
                  </div>

                  {/* File input */}
                  <div className="mb-4">
                    <label htmlFor="student-file" className="form-label">PDF, Excel or CSV File *</label>
                    <input
                      ref={fileInputRef}
                      id="student-file"
                      type="file"
                      className="form-control"
                      accept=".pdf,.xlsx,.xls,.csv"
                      onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    />
                    <small className="text-muted">
                      Supported formats: <strong>.pdf (recommended)</strong>, .xlsx, .xls, .csv
                    </small>
                  </div>

                  {/* Update existing */}
                  <div className="mb-4">
                    <div className="form-check">
                      <input
                        id="file-update-existing"
                        type="checkbox"
                        className="form-check-input"
                        checked={updateExisting}
                        onChange={(e) => setUpdateExisting(e.target.checked)}
                      />
                      <label className="form-check-label" htmlFor="file-update-existing">
                        Update existing students (if roll number already exists)
                      </label>
                    </div>
                  </div>

                  <div className="d-grid">
                    <button
                      type="button"
                      className="btn btn-primary btn-lg"
                      onClick={handleProcessFile}
                      disabled={submitting}
                    >
                      {submitting
                        ? <><span className="spinner-border spinner-border-sm me-2" role="status" />Processing...</>
                        : <><i className="bi bi-upload me-2"></i>Upload Students</>
                      }
                    </button>
                  </div>
                </div>
              )}

              {/* ─── MANUAL ENTRY TAB ─── */}
              {tab === "manual" && (
                <div>
                  <div className="alert alert-info">
                    <i className="bi bi-info-circle me-1"></i>
                    <strong>Step 1:</strong> Select batch year and branch. Semester will be auto-calculated!
                  </div>

                  <div className="row mb-4">
                    <div className="col-md-4 mb-3">
                      <label htmlFor="manual-course" className="form-label">Course *</label>
                      <select
                        id="manual-course"
                        className="form-select"
                        value={course}
                        onChange={(e) => handleCourseChange(e.target.value)}
                        required
                      >
                        <option value="">-- Select Course --</option>
                        <option value="BTech">B.Tech (4 Years)</option>
                        <option value="MTech">M.Tech (2 Years)</option>
                      </select>
                    </div>
                    <div className="col-md-4 mb-3">
                      <label htmlFor="manual-batch" className="form-label">Batch Year *</label>
                      <select
                        id="manual-batch"
                        className="form-select"
                        value={batchYear}
                        onChange={(e) => setBatchYear(e.target.value)}
                        required
                      >
                        <option value="">-- Select Batch --</option>
                        {batches.map((b) => (
                          <option key={b.id} value={b.batch_year}>{formatBatchLabel(b.batch_year, course)}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-4 mb-3">
                      <label htmlFor="manual-branch" className="form-label">Branch *</label>
                      <select
                        id="manual-branch"
                        className="form-select"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        disabled={!course}
                        required
                      >
                        <option value="">{course ? "-- Select Branch --" : "-- Select Course First --"}</option>
                        {branchOptions.map((b) => (
                          <option key={b.code} value={b.code}>{b.code} - {b.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Semester preview */}
                  {semInfo && (
                    <div className={`alert ${semInfo.graduated ? "alert-warning" : "alert-success"} mb-4`}>
                      <i className="bi bi-calendar-check me-1"></i>
                      <strong>Auto-calculated:</strong>{" "}
                      {semInfo.graduated
                        ? <><strong>Batch Graduated</strong> – {course} {batchYear} batch has already graduated</>
                        : <>
                            <strong>Semester {semInfo.sem}</strong> (Year {semInfo.year}) for {course} {batchYear} batch
                            {semInfo.sem >= (course === "BTech" ? 8 : 4) && (
                              <span className="badge bg-warning ms-2">Graduating Batch</span>
                            )}
                          </>
                      }
                    </div>
                  )}

                  <div className="alert alert-info">
                    <i className="bi bi-pencil-square me-1"></i>
                    <strong>Step 2:</strong> Enter up to {MAX_ROWS} students manually
                  </div>

                  {/* Student table */}
                  <div className="table-responsive mb-3">
                    <table className="table table-bordered" id="manualStudentsTable">
                      <thead className="table-light">
                        <tr>
                          <th style={{ width: 40 }}>#</th>
                          <th style={{ width: 180 }}>Roll No *</th>
                          <th>Name *</th>
                          <th style={{ width: 200 }}>Email</th>
                          <th style={{ width: 150 }}>Phone</th>
                          <th style={{ width: 50 }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {manualRows.map((row, idx) => (
                          <tr key={idx}>
                            <td className="text-center align-middle">{idx + 1}</td>
                            <td>
                              <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="e.g. 2024BITE001"
                                value={row.roll_no}
                                onChange={(e) => handleRowInput(idx, "roll_no", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Student Name"
                                value={row.name}
                                onChange={(e) => handleRowInput(idx, "name", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="email"
                                className="form-control form-control-sm"
                                placeholder="email@example.com"
                                value={row.email}
                                onChange={(e) => updateRow(idx, "email", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="tel"
                                className="form-control form-control-sm"
                                placeholder="9876543210"
                                value={row.phone}
                                onChange={(e) => updateRow(idx, "phone", e.target.value)}
                              />
                            </td>
                            <td className="text-center align-middle">
                              {manualRows.length > 1 && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => removeRow(idx)}
                                >
                                  <i className="bi bi-x"></i>
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <div>
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={addRow}
                        disabled={manualRows.length >= MAX_ROWS}
                      >
                        {manualRows.length >= MAX_ROWS
                          ? <><i className="bi bi-x-circle me-1"></i>Max Reached</>
                          : <><i className="bi bi-plus-circle me-1"></i>Add Row</>
                        }
                      </button>
                      <span className="text-muted ms-2">{manualRows.length} / {MAX_ROWS} rows</span>
                    </div>
                    <div className="form-check">
                      <input
                        id="manual-update-existing"
                        type="checkbox"
                        className="form-check-input"
                        checked={updateExisting}
                        onChange={(e) => setUpdateExisting(e.target.checked)}
                      />
                      <label className="form-check-label" htmlFor="manual-update-existing">
                        Update existing students
                      </label>
                    </div>
                  </div>

                  <div className="d-grid">
                    <button
                      type="button"
                      className="btn btn-success btn-lg"
                      onClick={handleProcessManual}
                      disabled={submitting}
                    >
                      {submitting
                        ? <><span className="spinner-border spinner-border-sm me-2" role="status" />Saving...</>
                        : <><i className="bi bi-check-circle me-2"></i>Save Students</>
                      }
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Sidebar (col-4) ── */}
        <div className="col-md-4">
          {/* Semester Reference */}
          <div className="card shadow mb-3">
            <div className="card-header bg-info text-white">
              <h6 className="mb-0"><i className="bi bi-calendar3 me-1"></i>Current Semester Reference</h6>
            </div>
            <div className="card-body p-0">
              <table className="table table-sm mb-0">
                <thead className="table-light">
                  <tr><th>Batch</th><th>B.Tech</th><th>M.Tech</th></tr>
                </thead>
                <tbody>
                  {batches.length === 0 && (
                    <tr><td colSpan={3} className="text-center text-muted py-3">No batches configured</td></tr>
                  )}
                  {batches.map((b) => {
                    const bt = calcSemester(b.batch_year, "BTech");
                    const mt = calcSemester(b.batch_year, "MTech");
                    const isSelected = b.batch_year === batchYear;
                    return (
                      <tr
                        key={b.id}
                        style={{ fontWeight: isSelected ? "bold" : undefined, opacity: batchYear && !isSelected ? 0.4 : 1 }}
                        className={isSelected ? "table-primary" : ""}
                      >
                        <td><strong>{b.batch_year}</strong></td>
                        <td>
                          {bt?.graduated
                            ? <span className="text-muted">Graduated</span>
                            : <>Sem {bt?.sem} <small className="text-muted">(Yr {bt?.year})</small></>
                          }
                        </td>
                        <td>
                          {mt?.graduated
                            ? <span className="text-muted">Graduated</span>
                            : <>Sem {mt?.sem} <small className="text-muted">(Yr {mt?.year})</small></>
                          }
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* File Format Guide */}
          <div className="card shadow">
            <div className="card-header bg-secondary text-white">
              <h6 className="mb-0"><i className="bi bi-file-earmark-pdf me-1"></i>Supported Formats</h6>
            </div>
            <div className="card-body">
              <p className="small mb-2"><strong>PDF (Recommended):</strong></p>
              <ul className="small mb-2">
                <li>Tabular format with Roll No and Name columns</li>
                <li>Auto-detects column headers</li>
                <li>Extracts from multiple pages</li>
              </ul>
              <p className="small mb-2"><strong>Excel/CSV Required columns:</strong></p>
              <ul className="small mb-2">
                <li><code>roll_no</code> – Student Roll Number</li>
                <li><code>name</code> – Full Name</li>
              </ul>
              <p className="small mb-2"><strong>Optional columns:</strong></p>
              <ul className="small mb-0">
                <li><code>email</code> – Email Address</li>
                <li><code>phone</code> – Phone Number</li>
              </ul>
              <hr />
              <p className="small text-muted mb-0">
                <i className="bi bi-lightbulb me-1"></i>
                Semester, batch, and branch are auto-filled from your selection above!
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
