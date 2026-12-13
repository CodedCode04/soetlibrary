"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";

type Student = {
  id: string;
  roll_no?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  branch?: string | null;
  batch?: string | null;
  course?: string | null;
  semester?: number | null;
  current_year?: number | null;
  section?: string | null;
  is_registered?: boolean | null;
  is_active?: boolean | null;
};

type StudentsResponse = {
  students: Student[];
  pagination: { page: number; per_page: number; total: number; pages: number };
  filters: {
    active_semesters: number[];
    semester_type: "odd" | "even";
    branches: string[];
    batches: string[];
  };
  stats: {
    total_students: number;
    registered: number;
    unregistered: number;
  };
};

export default function StudentMasterPage() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentRole, setCurrentRole] = useState("");
  const [branch, setBranch] = useState("");
  const [batch, setBatch] = useState("");
  const [semester, setSemester] = useState("active_only");
  const [search, setSearch] = useState("");
  const [registrationStatus, setRegistrationStatus] = useState("all");
  const [activeStatus, setActiveStatus] = useState("active");
  const [, setSemesterPeriod] = useState<"auto" | "odd" | "even">("auto");
  const [activeSemesters, setActiveSemesters] = useState<number[]>([]);
  const [branchOptions, setBranchOptions] = useState<string[]>([]);
  const [batchOptions, setBatchOptions] = useState<string[]>([]);
  const [stats, setStats] = useState({ total_students: 0, registered: 0, unregistered: 0 });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [confirmSwitch, setConfirmSwitch] = useState("");
  const [confirmMark, setConfirmMark] = useState("");
  const [confirmClear, setConfirmClear] = useState("");
  const [editForm, setEditForm] = useState({
    id: "",
    roll_no: "",
    name: "",
    email: "",
    phone: "",
  });

  const getToken = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  }, []);

  const authedFetch = useCallback(
    async (input: RequestInfo, init?: RequestInit) => {
      const token = await getToken();
      if (!token) throw new Error("Session expired. Please sign in again.");

      return fetch(input, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          ...(init?.headers ?? {}),
          Authorization: `Bearer ${token}`,
        },
      });
    },
    [getToken],
  );

  // Keep a ref to the latest filter values so loadStudents can read them
  // without being recreated on every keystroke / state change.
  const filterRef = useRef({ branch, batch, semester, activeStatus, search, registrationStatus, page });
  useEffect(() => {
    filterRef.current = { branch, batch, semester, activeStatus, search, registrationStatus, page };
  });

  const loadStudents = useCallback(async (overridePage?: number) => {
    const f = filterRef.current;
    try {
      const targetPage = overridePage ?? f.page;
      const params = new URLSearchParams({
        page: String(targetPage),
        per_page: "50",
        branch: f.branch,
        batch: f.batch,
        semester: f.semester,
        status: f.activeStatus,
        search: f.search,
      });

      const response = await authedFetch(`/api/settings/students?${params.toString()}`);
      const payload = (await response.json()) as StudentsResponse | { error?: string };

      if (!response.ok || !("students" in payload)) {
        throw new Error((payload as { error?: string }).error || "Failed to load students.");
      }

      const filteredRows = payload.students.filter((item) => {
        if (f.registrationStatus === "registered" && !item.is_registered) return false;
        if (f.registrationStatus === "unregistered" && item.is_registered) return false;
        return true;
      });

      setStudents(filteredRows);
      setTotalPages(payload.pagination.pages || 1);
      setTotalCount(payload.pagination.total || 0);
      setStats(payload.stats);
      setActiveSemesters(payload.filters.active_semesters || []);
      setBranchOptions(payload.filters.branches || []);
      setBatchOptions(payload.filters.batches || []);
      setSemesterPeriod(payload.filters.semester_type);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load students.");
      setStudents([]);
    }

  }, [authedFetch]); // ← stable: only recreated when authedFetch changes (never on filter keystrokes)

  // ── Initial auth guard + first data load ───────────────────────────────────
  // This effect runs ONCE (empty dep array after loadStudents is stable).
  // It must NOT depend on filter state — that would cause full re-init on
  // every keystroke, which is the root cause of the reported page refresh bug.
  useEffect(() => {
    const init = async () => {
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
        return;
      }

      setCurrentRole(role);

      setLoading(true);
      await loadStudents(1);
      setLoading(false);
    };

    void init();
  // loadStudents is stable (only depends on authedFetch which is also stable)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Debounced search: re-fetch table data 400 ms after user stops typing ────
  // Does NOT touch auth state — only refreshes the student list below the filter.
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (loading) return; // don't fire during initial load
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      void loadStudents(1);
    }, 400);
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  // Only re-run when search text changes — not on every filter change
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const pageRows = useMemo(() => students, [students]);

  const handleDelete = async (studentId: string) => {
    if (!confirm("Delete this student record?")) return;
    try {
      const response = await authedFetch(`/api/settings/students/${studentId}`, { method: "DELETE" });
      const payload = (await response.json()) as { success?: boolean; error?: string };
      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "Delete failed.");
      }
      toast.success("Student deleted.");
      await loadStudents(page);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Delete failed.");
    }
  };

  const handleAutoUpdate = async () => {
    if (!confirm("Auto-update semesters for all students?")) return;
    try {
      const response = await authedFetch("/api/settings/students/actions", {
        method: "POST",
        body: JSON.stringify({ action: "update_semesters" }),
      });
      const payload = (await response.json()) as { error?: string; updated?: number; total?: number };
      if (!response.ok) {
        throw new Error(payload.error || "Auto update failed.");
      }
      toast.success(`Semesters updated for ${payload.updated ?? 0} of ${payload.total ?? 0} students.`);
      await loadStudents(page);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Auto update failed.");
    }
  };

  const handleNextSemester = async () => {
    const confirmText = prompt('Type "SWITCH" to confirm semester switch:', "");
    if (confirmText !== "SWITCH") return;

    try {
      const response = await authedFetch("/api/settings/students/actions", {
        method: "POST",
        body: JSON.stringify({ action: "switch_semester", confirm: "SWITCH" }),
      });
      const payload = (await response.json()) as {
        error?: string;
        students_updated?: number;
        users_updated?: number;
        graduated?: number;
      };
      if (!response.ok) {
        throw new Error(payload.error || "Semester switch failed.");
      }
      toast.success(
        `Switch complete: ${payload.students_updated ?? 0} students, ${payload.users_updated ?? 0} users updated, ${payload.graduated ?? 0} at final semester.`,
      );
      await loadStudents(page);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Semester switch failed.");
    }
  };

  const handleMarkPassed = async () => {
    const confirmText = prompt('Type "MARK INACTIVE" to confirm:', "");
    if (confirmText !== "MARK INACTIVE") return;

    try {
      const response = await authedFetch("/api/settings/students/actions", {
        method: "POST",
        body: JSON.stringify({ action: "mark_passed", confirm: "MARK INACTIVE" }),
      });
      const payload = (await response.json()) as { error?: string; total_marked?: number };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to mark passed students.");
      }
      toast.success(`${payload.total_marked ?? 0} students marked inactive.`);
      await loadStudents(page);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to mark passed students.");
    }
  };

  const handleClearStudents = async () => {
    // Pass current filters so API only deletes the filtered subset
    const filterBranch = branch;
    const filterBatch  = batch;

    try {
      const response = await authedFetch("/api/settings/students/actions", {
        method: "POST",
        body: JSON.stringify({
          action: "clear_students",
          confirm: "DELETE ALL",
          branch: filterBranch || undefined,
          batch:  filterBatch  || undefined,
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to clear students.");
      }
      const scope = filterBranch || filterBatch
        ? `${filterBranch ? filterBranch : ""}${filterBranch && filterBatch ? " / " : ""}${filterBatch ? filterBatch : ""} students`
        : "all students";
      toast.success(`Cleared ${scope}.`);
      await loadStudents(page);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to clear students.");
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await authedFetch("/api/settings/students/template?type=csv");
      if (!response.ok) {
        throw new Error("Failed to download template.");
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "students_template.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to download template.");
    }
  };

  const showModal = (modalId: string) => {
    if (typeof window === "undefined") return;
    const modalEl = document.getElementById(modalId);
    const bootstrap = (window as unknown as { bootstrap?: { Modal?: { new(el: Element): { show(): void } } } }).bootstrap;
    if (modalEl && bootstrap?.Modal) {
      new bootstrap.Modal(modalEl).show();
    }
  };

  const hideModal = (modalId: string) => {
    if (typeof window === "undefined") return;
    const modalEl = document.getElementById(modalId);
    const bootstrap = (window as unknown as { bootstrap?: { Modal?: { getInstance(el: Element): { hide(): void } | null } } }).bootstrap;
    const instance = modalEl && bootstrap?.Modal?.getInstance(modalEl);
    instance?.hide();
  };

  const openEditModal = (student: Student) => {
    setEditForm({
      id: student.id,
      roll_no: student.roll_no ?? "",
      name: student.name ?? "",
      email: student.email ?? "",
      phone: student.phone ?? "",
    });
    showModal("editStudentModal");
  };

  const handleEditSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editForm.name.trim()) {
      toast.error("Name is required.");
      return;
    }

    try {
      const response = await authedFetch(`/api/settings/students/${editForm.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editForm.name.trim(),
          email: editForm.email.trim(),
          phone: editForm.phone.trim(),
        }),
      });
      const payload = (await response.json()) as { success?: boolean; error?: string };
      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "Update failed.");
      }
      toast.success("Student updated.");
      hideModal("editStudentModal");
      await loadStudents(page);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Update failed.");
    }
  };

  if (loading) {
    return <div className="text-center py-5">Loading students...</div>;
  }

  const handleApplyFilters = async () => {
    setPage(1);
    setLoading(true);
    await loadStudents(1);
    setLoading(false);
  };

  const handleClearFilters = async () => {
    setBranch("");
    setBatch("");
    setSemester("active_only");
    setSearch("");
    setRegistrationStatus("all");
    setActiveStatus("active");
    setPage(1);
    setLoading(true);
    await loadStudents(1);
    setLoading(false);
  };

  const handlePageChange = async (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPage(nextPage);
    setLoading(true);
    await loadStudents(nextPage);
    setLoading(false);
  };

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (num) => num >= page - 2 && num <= page + 2,
  );

  return (
    <section>
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link href="/settings">Settings</Link></li>
          <li className="breadcrumb-item active" aria-current="page">Student Master Data</li>
        </ol>
      </nav>

      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h2 className="mb-0"><i className="bi bi-people" aria-hidden="true" /> Student Master Data</h2>
        <div className="d-flex gap-2 flex-wrap">
          <button type="button" className="btn btn-outline-warning" onClick={handleAutoUpdate} title="Auto-calculate semesters based on current date">
            <i className="bi bi-calendar-check" aria-hidden="true" /> Auto Update
          </button>
          <button type="button" className="btn btn-warning" onClick={() => showModal("switchSemesterModal")}>
            <i className="bi bi-arrow-right-circle" aria-hidden="true" /> Switch Semester
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => showModal("markPassedModal")}>
            <i className="bi bi-mortarboard" aria-hidden="true" /> Mark Passed
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={handleDownloadTemplate}
          >
            <i className="bi bi-download" aria-hidden="true" /> Template
          </button>
          <Link href="/settings/students/upload" className="btn btn-primary">
            <i className="bi bi-upload" aria-hidden="true" /> Upload
          </Link>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-md-3">
          <div className="card bg-primary text-white hover-shadow">
            <div className="card-body text-center">
              <h3 className="mb-1">{stats.total_students}</h3>
              <small>Total Students</small>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card bg-success text-white hover-shadow">
            <div className="card-body text-center">
              <h3 className="mb-1">{stats.registered}</h3>
              <small>Registered</small>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card bg-warning hover-shadow">
            <div className="card-body text-center">
              <h3 className="mb-1">{stats.unregistered}</h3>
              <small>Not Registered</small>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card bg-info text-white">
            <div className="card-body text-center">
              <h3 className="mb-1">{branchOptions.length}</h3>
              <small>Branches</small>
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-3">
              <input
                type="text"
                className="form-control"
                placeholder="Search Roll No or Name"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <select className="form-select" value={branch} onChange={(e) => setBranch(e.target.value)}>
                <option value="">All Branches</option>
                {branchOptions.map((item) => (
                  <option value={item} key={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <select className="form-select" value={batch} onChange={(e) => setBatch(e.target.value)}>
                <option value="">All Batches</option>
                {batchOptions.map((item) => (
                  <option value={item} key={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <select className="form-select" value={semester} onChange={(e) => setSemester(e.target.value)}>
                <option value="active_only">Active Semesters</option>
                {activeSemesters.length
                  ? activeSemesters.map((s) => <option value={String(s)} key={s}>Sem {s}</option>)
                  : Array.from({ length: 8 }, (_, i) => i + 1).map((s) => <option value={String(s)} key={s}>Sem {s}</option>)}
                <option value="all">All Semesters</option>
              </select>
            </div>
            <div className="col-md-2">
              <select className="form-select" value={registrationStatus} onChange={(e) => setRegistrationStatus(e.target.value)}>
                <option value="all">All Status</option>
                <option value="registered">Registered</option>
                <option value="unregistered">Not Registered</option>
              </select>
            </div>
            <div className="col-md-1">
              <button type="button" className="btn btn-primary w-100" onClick={() => void handleApplyFilters()}>
                <i className="bi bi-search" aria-hidden="true" />
              </button>
            </div>
            <div className="col-md-1">
              <button type="button" className="btn btn-outline-secondary w-100" onClick={() => void handleClearFilters()}>
                <i className="bi bi-x" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow">
        <div className="card-header d-flex justify-content-between align-items-center">
          <span>Showing {pageRows.length} of {totalCount} students</span>
          {currentRole === "admin" ? (
            <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => showModal("clearModal")}> 
              <i className="bi bi-trash" aria-hidden="true" /> Clear All
            </button>
          ) : null}
        </div>
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead className="table-light">
                <tr>
                  <th>Roll No</th>
                  <th>Name</th>
                  <th>Branch</th>
                  <th>Semester</th>
                  <th>Batch</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-muted py-4">
                      No students found. <Link href="/settings/students/upload">Upload Excel</Link> to add students.
                    </td>
                  </tr>
                ) : (
                  pageRows.map((item) => (
                    <tr key={item.id}>
                      <td><code>{item.roll_no ?? "-"}</code></td>
                      <td>{item.name ?? "-"}</td>
                      <td><span className="badge bg-secondary">{item.branch ?? "-"}</span></td>
                      <td>{item.semester ?? "-"}</td>
                      <td>{item.batch ?? "-"}</td>
                      <td>
                        {item.is_registered ? (
                          <span className="badge bg-success"><i className="bi bi-check" aria-hidden="true" /> Registered</span>
                        ) : (
                          <span className="badge bg-warning">Not Registered</span>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary me-1"
                          title="Edit Student"
                          onClick={() => openEditModal(item)}
                        >
                          <i className="bi bi-pencil" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title="Delete"
                          onClick={() => void handleDelete(item.id)}
                        >
                          <i className="bi bi-trash" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {totalPages > 1 ? (
          <div className="card-footer">
            <nav>
              <ul className="pagination justify-content-center mb-0">
                <li className={`page-item ${page <= 1 ? "disabled" : ""}`}>
                  <button className="page-link" onClick={() => void handlePageChange(page - 1)}>Previous</button>
                </li>
                {pageNumbers.map((num) => (
                  <li key={num} className={`page-item ${num === page ? "active" : ""}`}>
                    <button className="page-link" onClick={() => void handlePageChange(num)}>{num}</button>
                  </li>
                ))}
                <li className={`page-item ${page >= totalPages ? "disabled" : ""}`}>
                  <button className="page-link" onClick={() => void handlePageChange(page + 1)}>Next</button>
                </li>
              </ul>
            </nav>
          </div>
        ) : null}
      </div>

      <div className="modal fade" id="switchSemesterModal" tabIndex={-1} aria-hidden="true">
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header bg-warning">
              <h5 className="modal-title"><i className="bi bi-arrow-right-circle" aria-hidden="true" /> Switch to Next Semester</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close" />
            </div>
            <form
              onSubmit={async (event) => {
                event.preventDefault();
                if (confirmSwitch !== "SWITCH") {
                  toast.error("Type SWITCH to confirm.");
                  return;
                }
                await handleNextSemester();
                setConfirmSwitch("");
                hideModal("switchSemesterModal");
              }}
            >
              <div className="modal-body">
                <div className="alert alert-warning">
                  <i className="bi bi-exclamation-triangle" aria-hidden="true" />
                  <strong> Warning:</strong> This will increment semesters for all students.
                </div>
                <p><strong>What will happen:</strong></p>
                <ul>
                  <li>All students move to next semester</li>
                  <li>Academic year updates automatically</li>
                  <li>Final semester students are not changed</li>
                  <li>Registered users are updated too</li>
                </ul>
                <hr />
                <div className="mb-3">
                  <label htmlFor="confirmSwitch" className="form-label">Type <strong>SWITCH</strong> to confirm:</label>
                  <input
                    type="text"
                    className="form-control"
                    id="confirmSwitch"
                    value={confirmSwitch}
                    onChange={(e) => setConfirmSwitch(e.target.value)}
                    placeholder="Type SWITCH"
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" className="btn btn-warning"><i className="bi bi-arrow-right-circle" aria-hidden="true" /> Switch All</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="modal fade" id="markPassedModal" tabIndex={-1} aria-hidden="true">
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header bg-secondary text-white">
              <h5 className="modal-title"><i className="bi bi-mortarboard" aria-hidden="true" /> Mark Passed/Graduated Students</h5>
              <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close" />
            </div>
            <form
              onSubmit={async (event) => {
                event.preventDefault();
                if (confirmMark !== "MARK INACTIVE") {
                  toast.error("Type MARK INACTIVE to confirm.");
                  return;
                }
                await handleMarkPassed();
                setConfirmMark("");
                hideModal("markPassedModal");
              }}
            >
              <div className="modal-body">
                <div className="alert alert-info">
                  <i className="bi bi-info-circle" aria-hidden="true" />
                  This will mark students as inactive when they have graduated.
                </div>
                <div className="mb-3">
                  <label className="form-label">Select Batch (optional):</label>
                  <select className="form-select" disabled>
                    <option value="">-- Auto-detect passed batches --</option>
                    {batchOptions.map((item) => <option value={item} key={item}>{item}</option>)}
                  </select>
                  <div className="form-text">Batch-specific selection is not available yet.</div>
                </div>
                <hr />
                <div className="mb-3">
                  <label htmlFor="confirmMark" className="form-label">Type <strong>MARK INACTIVE</strong> to confirm:</label>
                  <input
                    type="text"
                    className="form-control"
                    id="confirmMark"
                    value={confirmMark}
                    onChange={(e) => setConfirmMark(e.target.value)}
                    placeholder="Type MARK INACTIVE"
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" className="btn btn-dark"><i className="bi bi-mortarboard" aria-hidden="true" /> Mark as Passed</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="modal fade" id="editStudentModal" tabIndex={-1} aria-hidden="true">
        <div className="modal-dialog modal-lg">
          <div className="modal-content">
            <div className="modal-header bg-primary text-white">
              <h5 className="modal-title"><i className="bi bi-pencil-square" aria-hidden="true" /> Edit Student</h5>
              <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close" />
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="row">
                  <div className="col-md-4 text-center">
                    <div className="mb-3">
                      <div
                        className="rounded-circle bg-secondary d-flex align-items-center justify-content-center mx-auto"
                        style={{ width: 150, height: 150 }}
                      >
                        <i className="bi bi-person text-white" style={{ fontSize: "4rem" }} />
                      </div>
                      <div className="mt-3">
                        <button type="button" className="btn btn-sm btn-outline-primary" disabled title="Photo upload not available yet">
                          <i className="bi bi-camera" aria-hidden="true" /> Change Photo
                        </button>
                        <p className="small text-muted mt-2">Photo upload not available yet.</p>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-8">
                    <div className="row mb-3">
                      <div className="col-md-6">
                        <label className="form-label">Roll Number</label>
                        <input type="text" className="form-control" value={editForm.roll_no} readOnly />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Name *</label>
                        <input type="text" className="form-control" value={editForm.name} onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))} required />
                      </div>
                    </div>
                    <div className="row mb-3">
                      <div className="col-md-6">
                        <label className="form-label">Email</label>
                        <input type="email" className="form-control" value={editForm.email} onChange={(e) => setEditForm((prev) => ({ ...prev, email: e.target.value }))} />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Phone</label>
                        <input type="tel" className="form-control" value={editForm.phone} onChange={(e) => setEditForm((prev) => ({ ...prev, phone: e.target.value }))} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" className="btn btn-primary"><i className="bi bi-check-lg" aria-hidden="true" /> Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="modal fade" id="clearModal" tabIndex={-1} aria-hidden="true">
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header bg-danger text-white">
              <h5 className="modal-title">
                <i className="bi bi-exclamation-triangle" aria-hidden="true" />{" "}
                {branch || batch ? "Clear Filtered Data" : "Clear All Data"}
              </h5>
              <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close" />
            </div>
            <form
              onSubmit={async (event) => {
                event.preventDefault();
                if (confirmClear !== "DELETE ALL") {
                  toast.error("Type DELETE ALL to confirm.");
                  return;
                }
                await handleClearStudents();
                setConfirmClear("");
                hideModal("clearModal");
              }}
            >
              <div className="modal-body">
                <p className="text-danger">
                  <strong>Warning:</strong> This will delete{" "}
                  {branch || batch ? (
                    <>
                      <strong>filtered student master data</strong> (
                      {branch && `Branch: ${branch}`}
                      {branch && batch && ", "}
                      {batch && `Batch: ${batch}`}
                      ).
                    </>
                  ) : (
                    <strong>all student master data</strong>
                  )}
                  .
                </p>
                <p>Type <strong>DELETE ALL</strong> to confirm:</p>
                <input
                  type="text"
                  className="form-control"
                  value={confirmClear}
                  onChange={(e) => setConfirmClear(e.target.value)}
                  placeholder="Type DELETE ALL"
                  required
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" className="btn btn-danger">Delete</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
