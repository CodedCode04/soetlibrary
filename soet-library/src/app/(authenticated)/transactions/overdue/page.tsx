import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase/admin";

export default async function OverdueTransactionsPage() {
  const { data: overdueRows } = await supabaseAdmin
    .from("transactions")
    .select("id,book_id,user_id,borrow_date,due_date,status")
    .eq("status", "overdue")
    .order("due_date", { ascending: true });

  const rows = overdueRows ?? [];
  const bookIds = Array.from(new Set(rows.map((item) => item.book_id).filter(Boolean)));
  const userIds = Array.from(new Set(rows.map((item) => item.user_id).filter(Boolean)));

  const [booksResult, usersResult] = await Promise.all([
    bookIds.length
      ? supabaseAdmin.from("books").select("id,title").in("id", bookIds)
      : Promise.resolve({ data: [] as Array<{ id: string; title: string }> }),
    userIds.length
      ? supabaseAdmin.from("users").select("id,name,email").in("id", userIds)
      : Promise.resolve({ data: [] as Array<{ id: string; name?: string; email?: string }> }),
  ]);

  const bookMap = new Map((booksResult.data ?? []).map((item) => [item.id, item.title]));
  const userMap = new Map((usersResult.data ?? []).map((item) => [item.id, item.name ?? item.email ?? "Unknown"]));

  return (
    <section>
      <h1 className="h3 mb-3"><i className="bi bi-exclamation-triangle me-2" aria-hidden="true" />Overdue Books</h1>
      <div className="card shadow-sm">
        <div className="table-responsive">
          <table className="table mb-0">
            <thead>
              <tr>
                <th>Book</th>
                <th>User</th>
                <th>Issue Date</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-4 text-muted">No overdue transactions.</td></tr>
              ) : (
                rows.map((item) => (
                  <tr key={item.id}>
                    <td>{bookMap.get(item.book_id) ?? "Unknown Book"}</td>
                    <td>{userMap.get(item.user_id) ?? "Unknown User"}</td>
                    <td>{item.borrow_date ? new Date(item.borrow_date).toLocaleDateString() : "-"}</td>
                    <td>{item.due_date ? new Date(item.due_date).toLocaleDateString() : "-"}</td>
                    <td><span className="badge bg-danger">overdue</span></td>
                    <td><Link className="btn btn-sm btn-outline-primary" href={`/transactions/${item.id}`}>View</Link></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
