"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "@/components/ui/Toast";
import { supabase } from "@/lib/supabase/client";

type BookOption = {
  id: string;
  title: string;
  author: string | null;
  available_copies: number;
};

type StudentOption = {
  id: string;
  name: string;
  branch: string | null;
  current_semester: string | null;
  role: string | null;
  roll_number: string | null;
  student_id: string | null;
};

export default function IssueBookForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Data States
  const [books, setBooks] = useState<BookOption[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<StudentOption | null>(null);
  
  // Form States
  const [bookId, setBookId] = useState("");
  const [userId, setUserId] = useState("");
  
  // Filters
  const [filterYear, setFilterYear] = useState("");
  const [filterBranch, setFilterBranch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  
  const [days, setDays] = useState("14");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [resultsDismissed, setResultsDismissed] = useState(true);

  const hasFilters = useMemo(
    () => Boolean(filterYear || filterBranch || searchQuery.trim() !== ""),
    [filterYear, filterBranch, searchQuery]
  );

  const showResults = hasFilters && !resultsDismissed;

  const fetchBooks = useCallback(async () => {
    const response = await fetch("/api/books?status=available");
    if (!response.ok) return;
    const payload = (await response.json()) as { books?: BookOption[] };
    setBooks(payload.books ?? []);
  }, []);

  const fetchStudents = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      setStudents([]);
      return;
    }

    const params = new URLSearchParams();
    if (filterBranch) params.set("branch", filterBranch);
    if (filterYear) params.set("year", filterYear);
    const safeQuery = searchQuery.trim();
    if (safeQuery) params.set("q", safeQuery);

    const response = await fetch(`/api/transactions/students/search?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (!response.ok) {
      setStudents([]);
      return;
    }

    const payload = (await response.json()) as { students?: StudentOption[] };
    const nextStudents = payload.students ?? [];
    setStudents(nextStudents);
    
    // Auto-select if exact match or reset if changed
    if (nextStudents.length === 1 && searchQuery.trim() !== "") {
      setUserId(nextStudents[0].id);
      setSelectedStudent(nextStudents[0]);
      setResultsDismissed(true);
    } else if (searchQuery.trim() !== "" && nextStudents.length > 1) {
       // Just list them for user selection, wait for click
    }
  }, [filterBranch, filterYear, searchQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchBooks();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [fetchBooks]);

  useEffect(() => {
    const preselectedBook = searchParams.get("book_id")?.trim() ?? "";
    if (!preselectedBook) return;

    const timer = window.setTimeout(() => {
      setBookId(preselectedBook);
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [searchParams]);

  useEffect(() => {
    const preselectedUserId = searchParams.get("user_id")?.trim() ?? "";
    const scannedStudentKey = searchParams.get("student_key")?.trim() ?? "";
    const studentHint = preselectedUserId || scannedStudentKey;
    if (!studentHint) return;

    const timer = window.setTimeout(() => {
      setSearchQuery(studentHint);
      setResultsDismissed(false);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [searchParams]);

  useEffect(() => {
    if (!hasFilters) {
      const timer = window.setTimeout(() => {
        setStudents([]);
      }, 0);
      return () => window.clearTimeout(timer);
    }

    const delayDebounceId = window.setTimeout(() => {
      void fetchStudents();
    }, 300);

    return () => window.clearTimeout(delayDebounceId);
  }, [hasFilters, fetchStudents]);

  useEffect(() => {
    const preselectedUserId = searchParams.get("user_id")?.trim() ?? "";
    const scannedStudentKey = searchParams.get("student_key")?.trim() ?? "";
    const studentHint = preselectedUserId || scannedStudentKey;
    if (!studentHint || students.length === 0) return;

    const normalizedHint = studentHint.toLowerCase();
    const matched = students.find((student) => {
      return (
        student.id.toLowerCase() === normalizedHint
        || (student.student_id ?? "").toLowerCase() === normalizedHint
        || (student.roll_number ?? "").toLowerCase() === normalizedHint
      );
    });

    if (!matched) return;

    const timer = window.setTimeout(() => {
      setUserId(matched.id);
      setSelectedStudent(matched);
      setResultsDismissed(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [searchParams, students]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!userId || !bookId) {
      toast.warning("Please select both a student and a book.");
      return;
    }

    const issueDate = new Date();

    setIsSubmitting(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Session expired. Please login again.");
      }

      const response = await fetch("/api/transactions/borrow", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          user_id: userId,
          book_id: bookId,
          duration_days: Number(days || "14"),
          borrow_date: issueDate.toISOString(),
        }),
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error || "Issue operation failed.");
      }

      toast.success("Book issued successfully.");
      router.push("/transactions");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Issue operation failed.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedStudentLabel = selectedStudent?.name ?? "";

  return (
    <form onSubmit={handleSubmit} id="issueForm">
      {/* Step 1: Select Book */}
      <div className="mb-4">
        <h6 className="fw-bold" style={{ color: "#1a365d" }}><i className="bi bi-1-circle-fill me-2"></i>Select Book</h6>
        <select className="form-select" id="book_id" value={bookId} onChange={(e) => setBookId(e.target.value)} required>
          <option value="">-- Select a Book --</option>
          {books.map(book => (
            <option key={book.id} value={book.id}>
              {book.title} by {book.author || 'Unknown'} ({book.available_copies} available)
            </option>
          ))}
        </select>
      </div>

      <hr />

      {/* Step 2: Find Borrower */}
      <div className="mb-4">
        <h6 className="fw-bold" style={{ color: "#1a365d" }}><i className="bi bi-2-circle-fill me-2"></i>Find Borrower</h6>
        
        <div className="row mb-3">
          <div className="col-md-3 mb-2">
            <label className="form-label">Year</label>
            <select
              className="form-select"
              value={filterYear}
              onChange={(e) => {
                setFilterYear(e.target.value);
                setResultsDismissed(false);
                setSelectedStudent(null);
                setUserId("");
              }}
            >
              <option value="">All Years</option>
              <option value="1">1st Year</option>
              <option value="2">2nd Year</option>
              <option value="3">3rd Year</option>
              <option value="4">4th Year</option>
            </select>
          </div>
          <div className="col-md-4 mb-2">
            <label className="form-label">Branch</label>
            <select
              className="form-select"
              value={filterBranch}
              onChange={(e) => {
                setFilterBranch(e.target.value);
                setResultsDismissed(false);
                setSelectedStudent(null);
                setUserId("");
              }}
            >
              <option value="">All Branches</option>
              <option value="CSE">CSE</option>
              <option value="IT">IT</option>
              <option value="ECE">ECE</option>
              <option value="MECH">MECH</option>
              <option value="CIVIL">CIVIL</option>
              <option value="EE">EE</option>
            </select>
          </div>
          <div className="col-md-5 mb-2">
            <label className="form-label">Search by ID, Roll No., or Name</label>
            <input 
              type="text" 
              className="form-control" 
              placeholder="Enter user ID, roll number, student ID, or name..." 
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setResultsDismissed(false);
                setSelectedStudent(null);
                setUserId("");
              }}
            />
          </div>
        </div>

        {/* Borrower Search Results */}
        {showResults ? (
          <div className="border rounded p-2 mb-3" style={{ maxHeight: "200px", overflowY: "auto" }}>
            {students.length === 0 ? (
              <div className="text-muted text-center p-3">No users found...</div>
            ) : (
              <div className="list-group list-group-flush">
                {students.map(student => (
                  <button 
                    key={student.id} 
                    type="button" 
                    className={`list-group-item list-group-item-action ${userId === student.id ? 'active' : ''}`}
                    onClick={() => {
                      setUserId(student.id);
                      setSelectedStudent(student);
                      setResultsDismissed(true); // Hide results after selection
                    }}
                  >
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <strong className={userId === student.id ? '' : 'text-primary'}>{student.name}</strong>
                        <div className="small text-muted">
                          {student.roll_number || student.student_id || "N/A"} | {student.branch || "Staff"} | Sem {student.current_semester || "N/A"}
                        </div>
                      </div>
                      <i className="bi bi-chevron-right" aria-hidden="true"></i>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </div>

      <hr />

      {/* Step 3: Confirm Borrower & Loan Period */}
      <div className="mb-4">
        <h6 className="fw-bold" style={{ color: "#1a365d" }}><i className="bi bi-3-circle-fill me-2"></i>Selected Borrower</h6>
        {selectedStudent ? (
          <div className="alert alert-info py-2 px-3">
            <i className="bi bi-person-check-fill me-2"></i>
            <strong>{selectedStudentLabel}</strong> ({selectedStudent.branch || "Staff"}) is selected for issuing.
          </div>
        ) : (
          <div className="alert alert-light py-2 px-3">
            <i className="bi bi-person-x-fill me-2 text-muted"></i>
            <span className="text-muted">No borrower selected yet.</span>
          </div>
        )}
      </div>

      <div className="mb-4">
        <label htmlFor="loan_days" className="form-label">Loan Period (Days)</label>
        <div>
          <input 
            type="number" 
            className="form-control d-inline-block" 
            id="loan_days" 
            value={days} 
            onChange={(e) => setDays(e.target.value)} 
            min="1" 
            max="60" 
            style={{ maxWidth: "150px" }} 
          />
        </div>
        <small className="text-muted">Default is 14 days</small>
      </div>

      <div className="d-grid gap-2 d-md-flex justify-content-md-end mt-4">
        <Link href="/transactions" className="btn btn-secondary">
          <i className="bi bi-x"></i> Cancel
        </Link>
        <button type="submit" className="btn btn-success" style={{ backgroundColor: "#198754", borderColor: "#198754" }} disabled={isSubmitting || !userId || !bookId}>
          <i className="bi bi-box-arrow-right me-2"></i> {isSubmitting ? "Issuing..." : "Issue Book"}
        </button>
      </div>
    </form>
  );
}