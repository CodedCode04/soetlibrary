import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { buildBookSlug } from "@/lib/slug";

type TransactionsPageProps = {
  searchParams: Promise<{ status?: string; q?: string; from?: string; to?: string }>;
};

export default async function TransactionsPage({ searchParams }: TransactionsPageProps) {
  const params = await searchParams;
  const status = (params.status ?? "").trim();
  const query = (params.q ?? "").trim();
  const from = (params.from ?? "").trim();
  const to = (params.to ?? "").trim();

  let txQuery = supabaseAdmin
    .from("transactions")
    .select("id,book_id,user_id,created_at,borrow_date,due_date,return_date,status")
    .order("created_at", { ascending: false })
    .limit(100);

  if (status) {
    txQuery = txQuery.eq("status", status);
  }

  const { data: transactions } = await txQuery;
  const transactionRows = transactions ?? [];

  const bookIds = Array.from(new Set(transactionRows.map((item) => item.book_id).filter(Boolean)));
  const userIds = Array.from(new Set(transactionRows.map((item) => item.user_id).filter(Boolean)));

  const [booksResult, usersResult] = await Promise.all([
    bookIds.length
      ? supabaseAdmin.from("books").select("id,title,author,publisher").in("id", bookIds)
      : Promise.resolve({ data: [] as Array<{ id: string; title: string; author?: string; publisher?: string }> }),
    userIds.length
      ? supabaseAdmin.from("users").select("id,name,email").in("id", userIds)
      : Promise.resolve({ data: [] as Array<{ id: string; name?: string; email?: string }> }),
  ]);

  const bookMap = new Map((booksResult.data ?? []).map((item) => [item.id, item]));
  const userMap = new Map((usersResult.data ?? []).map((item) => [item.id, item.name ?? item.email ?? "Unknown"]));

  const fromDate = from ? new Date(`${from}T00:00:00`) : null;
  const toDate = to ? new Date(`${to}T23:59:59`) : null;

  const filteredRows = transactionRows.filter((item) => {
    const book = (bookMap.get(item.book_id)?.title ?? "").toLowerCase();
    const user = (userMap.get(item.user_id) ?? "").toLowerCase();
    const matchesSearch = query
      ? book.includes(query.toLowerCase()) || user.includes(query.toLowerCase()) || item.id.includes(query)
      : true;

    const issueDateValue = item.created_at || item.borrow_date;
    const issueDate = issueDateValue ? new Date(issueDateValue) : null;
    const matchesFrom = fromDate && issueDate ? issueDate >= fromDate : true;
    const matchesTo = toDate && issueDate ? issueDate <= toDate : true;

    return matchesSearch && matchesFrom && matchesTo;
  });

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <h2 className="mb-0 text-dark"><i className="bi bi-arrow-left-right me-2" aria-hidden="true" /> Transactions</h2>
        <div className="d-grid gap-2 d-sm-flex flex-grow-1 flex-sm-grow-0">
          <Link href="/transactions/issue" className="btn btn-success rounded-pill" style={{ backgroundColor: "#198754", borderColor: "#198754" }}>
            <i className="bi bi-box-arrow-right me-1"></i> Issue Book
          </Link>
          <Link href="/transactions/return" className="btn text-white rounded-pill" style={{ backgroundColor: "#3ab0e2", borderColor: "#3ab0e2" }}>
            <i className="bi bi-box-arrow-in-left me-1"></i> Return Book
          </Link>
        </div>
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <form method="get" className="row g-3">
            <div className="col-md-4">
              <input name="q" defaultValue={query} className="form-control" placeholder="Search by user, book, or ID" />
            </div>
            <div className="col-md-4">
              <select name="status" defaultValue={status} className="form-select">
                <option value="">All Status</option>
                <option value="borrowed">Borrowed</option>
                <option value="returned">Returned</option>
                <option value="overdue">Overdue</option>
              </select>
            </div>
            <div className="col-md-2 col-6">
              <input type="date" name="from" defaultValue={from} className="form-control" />
            </div>
            <div className="col-md-2 col-6">
              <input type="date" name="to" defaultValue={to} className="form-control" />
            </div>
            <div className="col-12 mt-3 text-md-end">
              <button type="submit" className="btn btn-primary px-4 rounded-pill w-100 d-md-inline-block w-md-auto" style={{ backgroundColor: "#1a365d", borderColor: "#1a365d", maxWidth: "200px" }}>
                <i className="bi bi-filter me-1"></i> Filter
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover mb-0 align-middle">
            <thead className="table-light">
              <tr>
                <th className="px-3 border-0">ID</th>
                <th className="border-0">Book</th>
                <th className="border-0">User</th>
                <th className="border-0">Issue Date</th>
                <th className="border-0">Due Date</th>
                <th className="border-0">Return Date</th>
                <th className="border-0">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-5 text-muted">No transactions found.</td></tr>
              ) : (
                filteredRows.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-3">
                      <Link href={`/transactions/${item.id}`} className="text-decoration-none" style={{ color: "#bd3140" }}>
                        {item.id.slice(0, 8)}...
                      </Link>
                    </td>
                    <td>
                      <Link href={`/books/${buildBookSlug(bookMap.get(item.book_id)?.title, bookMap.get(item.book_id)?.author, bookMap.get(item.book_id)?.publisher) || item.book_id}`} className="text-decoration-none">
                        {bookMap.get(item.book_id)?.title ?? "Unknown Book"}
                      </Link>
                    </td>
                    <td>{userMap.get(item.user_id) ?? "Unknown User"}</td>
                    <td>{(item.created_at || item.borrow_date) ? new Date(item.created_at || item.borrow_date).toISOString().split("T")[0] : "-"}</td>
                    <td>{item.due_date ? new Date(item.due_date).toISOString().split("T")[0] : "-"}</td>
                    <td>{item.return_date ? new Date(item.return_date).toISOString().split("T")[0] : "-"}</td>
                    <td>
                      <span className={`badge ${item.status === "returned" ? "bg-success" : item.status === "overdue" ? "bg-danger" : "bg-warning text-dark"}`}>
                        {item.status}
                      </span>
                    </td>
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
