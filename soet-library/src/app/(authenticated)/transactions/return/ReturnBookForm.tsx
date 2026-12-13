"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "@/components/ui/Toast";
import { supabase } from "@/lib/supabase/client";
import { Transaction } from "@/types";

type ReturnBookFormProps = {
  preselectedTransactionId?: string;
  initialSearch?: string;
  studentKey?: string;
};

export default function ReturnBookForm({ preselectedTransactionId = "", initialSearch = "", studentKey = "" }: ReturnBookFormProps) {
  const router = useRouter();
  
  // Data
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  // Form State
  const [selectedTxId, setSelectedTxId] = useState(preselectedTransactionId);
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filters
  const [searchFilter, setSearchFilter] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState("");
  const [sortFilter, setSortFilter] = useState("due_date");

  const fetchTransactions = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      toast.error("Session expired. Please login again.");
      return;
    }

    const params = new URLSearchParams();
    if (searchFilter.trim()) params.set("q", searchFilter.trim());
    if (statusFilter) params.set("status", statusFilter);
    if (studentKey) params.set("student_key", studentKey);

    const response = await fetch(`/api/transactions/active?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (!response.ok) {
      toast.error("Failed to fetch transactions.");
      return;
    }

    const payload = (await response.json()) as { transactions?: Transaction[] };
    setTransactions(payload.transactions ?? []);
  }, [searchFilter, statusFilter, studentKey]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchTransactions();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [fetchTransactions]);

  const filteredAndSortedTransactions = useMemo(() => {
    let items = [...transactions];

    // Filter by search term
    if (searchFilter) {
      const lowerCaseFilter = searchFilter.toLowerCase();
      items = items.filter(tx => 
        tx.book?.title?.toLowerCase().includes(lowerCaseFilter) ||
        tx.user?.name?.toLowerCase().includes(lowerCaseFilter) ||
        tx.user?.roll_number?.toLowerCase().includes(lowerCaseFilter)
      );
    }

    // Filter by status
    if (statusFilter === "overdue") {
      items = items.filter(tx => new Date(tx.due_date) < new Date());
    } else if (statusFilter === "due_soon") {
      const threeDaysFromNow = new Date();
      threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
      items = items.filter(tx => new Date(tx.due_date) <= threeDaysFromNow && new Date(tx.due_date) >= new Date());
    }

    // Sort
    items.sort((a, b) => {
      if (sortFilter === 'due_date') {
        return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
      }
      if (sortFilter === 'book') {
        return (a.book?.title || '').localeCompare(b.book?.title || '');
      }
      if (sortFilter === 'user') {
        return (a.user?.name || '').localeCompare(b.user?.name || '');
      }
      return 0;
    });

    return items;
  }, [transactions, searchFilter, statusFilter, sortFilter]);

  const returnAllForStudent = useCallback(async () => {
    if (!studentKey) return;

    const targetTransactions = filteredAndSortedTransactions.filter((tx) => {
      const key = studentKey.toLowerCase();
      return (tx.user?.id ?? "").toLowerCase() === key
        || (tx.user?.student_id ?? "").toLowerCase() === key
        || (tx.user?.roll_number ?? "").toLowerCase() === key;
    });

    if (targetTransactions.length === 0) {
      toast.warning("No active books found for this student.");
      return;
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      toast.error("Session expired. Please login again.");
      return;
    }

    setIsSubmitting(true);

    let successCount = 0;
    for (const tx of targetTransactions) {
      const response = await fetch("/api/transactions/return", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ transaction_id: tx.id, remarks }),
      });

      if (response.ok) {
        successCount += 1;
      }
    }

    setIsSubmitting(false);

    if (successCount === targetTransactions.length) {
      toast.success(`Returned all ${successCount} books for the student.`);
      router.push("/transactions");
      return;
    }

    toast.warning(`Returned ${successCount}/${targetTransactions.length} books. Please retry remaining.`);
    void fetchTransactions();
  }, [fetchTransactions, filteredAndSortedTransactions, remarks, router, studentKey]);

  const handleReturn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedTxId) {
      toast.warning("Please select a transaction to return.");
      return;
    }

    setIsSubmitting(true);

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      setIsSubmitting(false);
      toast.error("Session expired. Please login again.");
      return;
    }

    const response = await fetch("/api/transactions/return", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ transaction_id: selectedTxId, remarks }),
    });

    setIsSubmitting(false);

    if (!response.ok) {
      const payload = (await response.json()) as { error?: string };
      toast.error(payload.error || "Return operation failed.");
      return;
    }

    toast.success("Book returned successfully!");
    router.push("/transactions");
  };
  
  const clearFilters = () => {
    setSearchFilter("");
    setStatusFilter("");
    setSortFilter("due_date");
  };

  return (
    <>
      {transactions.length > 0 ? (
        <>
          {/* Search/Filter Section */}
          <div className="row mb-4">
            <div className="col-md-4">
              <label className="form-label">Search by Book/User</label>
              <input type="text" className="form-control" value={searchFilter} onChange={e => setSearchFilter(e.target.value)} placeholder="Type to search..." />
            </div>
            <div className="col-md-3">
              <label className="form-label">Filter by Status</label>
              <select className="form-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="">All</option>
                <option value="overdue">Overdue Only</option>
                <option value="due_soon">Due Soon (3 days)</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label">Sort By</label>
              <select className="form-select" value={sortFilter} onChange={e => setSortFilter(e.target.value)}>
                <option value="due_date">Due Date</option>
                <option value="book">Book Title</option>
                <option value="user">User Name</option>
              </select>
            </div>
            <div className="col-md-2 d-flex align-items-end">
              <button type="button" className="btn btn-outline-secondary w-100" onClick={clearFilters}>
                <i className="bi bi-x-circle"></i> Clear
              </button>
            </div>
          </div>

          <form onSubmit={handleReturn}>
            {studentKey ? (
              <div className="alert alert-info d-flex justify-content-between align-items-center">
                <span>
                  <i className="bi bi-person-badge me-2"></i>
                  Account QR recognized. You can return all books for this account at once.
                </span>
                <button type="button" className="btn btn-sm btn-warning" onClick={() => void returnAllForStudent()} disabled={isSubmitting}>
                  <i className="bi bi-stack me-1"></i> Return All
                </button>
              </div>
            ) : null}

            <div className="mb-3">
              <label htmlFor="transaction_id" className="form-label">Select Transaction *</label>
              <select className="form-select" id="transaction_id" value={selectedTxId} onChange={e => setSelectedTxId(e.target.value)} required>
                <option value="">-- Select a Transaction --</option>
                {filteredAndSortedTransactions.map(tx => {
                  const bookTitle = tx.book?.title || 'Unknown';
                  const userName = tx.user?.name || 'Unknown';
                  const dueDate = tx.due_date ? new Date(tx.due_date).toLocaleDateString() : 'N/A';
                  const isOverdue = new Date(tx.due_date) < new Date();
                  return (
                    <option key={tx.id} value={tx.id}>
                      {`${bookTitle} - ${userName} (Due: ${dueDate})${isOverdue ? ' - OVERDUE' : ''}`}
                    </option>
                  );
                })}
              </select>
            </div>
            
            <div className="mb-3">
              <label htmlFor="remarks" className="form-label">Remarks (Optional)</label>
              <textarea className="form-control" id="remarks" value={remarks} onChange={e => setRemarks(e.target.value)} rows={2} placeholder="Any notes about the return..."></textarea>
            </div>
            
            <div className="d-grid gap-2 d-md-flex justify-content-md-end">
              <Link href="/transactions" className="btn btn-secondary">
                <i className="bi bi-x"></i> Cancel
              </Link>
              <button type="submit" className="btn btn-warning" disabled={isSubmitting}>
                <i className="bi bi-box-arrow-in-left"></i> {isSubmitting ? 'Returning...' : 'Return Book'}
              </button>
            </div>
          </form>
          
          <hr />

          {/* Issued Books Table */}
          <h6>Currently Issued Books <span className="badge bg-primary">{filteredAndSortedTransactions.length}</span></h6>
          <div className="table-responsive">
            <table className="table table-sm table-hover">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Borrower</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedTransactions.map(tx => {
                  const isOverdue = new Date(tx.due_date) < new Date();
                  const threeDaysFromNow = new Date();
                  threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
                  const isDueSoon = new Date(tx.due_date) <= threeDaysFromNow && !isOverdue;

                  return (
                    <tr key={tx.id}>
                      <td><strong>{tx.book?.title || 'Unknown'}</strong></td>
                      <td>
                        {tx.user?.name || 'Unknown'}
                        <br />
                        <small className="text-muted">{tx.user?.roll_number || ''}</small>
                      </td>
                      <td>{tx.created_at ? new Date(tx.created_at).toLocaleDateString() : "-"}</td>
                      <td>{tx.due_date ? new Date(tx.due_date).toLocaleDateString() : "-"}</td>
                      <td>
                        {isOverdue ? <span className="badge bg-danger">Overdue</span> :
                         isDueSoon ? <span className="badge bg-warning text-dark">Due Soon</span> :
                         <span className="badge bg-primary">Borrowed</span>}
                      </td>
                      <td>
                        <button type="button" className="btn btn-sm btn-warning" onClick={() => setSelectedTxId(tx.id)}>
                          <i className="bi bi-box-arrow-in-left"></i> Return
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="text-center py-4">
          <i className="bi bi-check-circle display-1 text-success"></i>
          <p className="mt-2">No books are currently issued.</p>
          <Link href="/transactions/issue" className="btn btn-primary">
            <i className="bi bi-box-arrow-right"></i> Issue a Book
          </Link>
        </div>
      )}
    </>
  );
}
