import Link from "next/link";
import ExportButtons from "../issued/ExportButtons";
import { requireStaffUser } from "@/lib/auth/require-staff";
import { supabaseAdmin } from "@/lib/supabase/admin";

type PageProps = {
  searchParams: Promise<{ from?: string; to?: string; page?: string }>;
};

export default async function TransactionHistoryReportPage({ searchParams }: PageProps) {
  await requireStaffUser();
  const params = await searchParams;
  const from = params.from ?? "";
  const to = params.to ?? "";
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const perPage = 20;

  let query = supabaseAdmin
    .from("transactions")
    .select("id,user_id,book_id,status,created_at,issue_date,due_date,return_date,fine_amount")
    .order("created_at", { ascending: false })
    .limit(5000);

  if (from) query = query.gte("created_at", `${from}T00:00:00`);
  if (to) query = query.lte("created_at", `${to}T23:59:59`);

  const { data: rows } = await query;
  const data = rows ?? [];

  const total = data.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const startIndex = (page - 1) * perPage;
  const paged = data.slice(startIndex, startIndex + perPage);

  const userIds = Array.from(new Set(paged.map((item) => item.user_id).filter(Boolean)));
  const bookIds = Array.from(new Set(paged.map((item) => item.book_id).filter(Boolean)));

  const [usersResult, booksResult] = await Promise.all([
    userIds.length ? supabaseAdmin.from("users").select("id,name,email").in("id", userIds) : Promise.resolve({ data: [] as Array<{ id: string; name?: string; email?: string }> }),
    bookIds.length ? supabaseAdmin.from("books").select("id,title").in("id", bookIds) : Promise.resolve({ data: [] as Array<{ id: string; title: string }> }),
  ]);

  const userMap = new Map((usersResult.data ?? []).map((item) => [item.id, item.name ?? item.email ?? "Unknown"]));
  const bookMap = new Map((booksResult.data ?? []).map((item) => [item.id, item.title]));

  const csvRows: Array<Array<string | number>> = [
    ["Transaction ID", "Book", "Borrower", "Issue Date", "Due Date", "Return Date", "Status", "Fine"],
    ...data.map((row) => [
      row.id,
      bookMap.get(row.book_id) ?? row.book_id ?? "",
      userMap.get(row.user_id) ?? row.user_id ?? "",
      row.created_at?.split("T")[0] ?? row.issue_date?.split("T")[0] ?? "",
      row.due_date?.split("T")[0] ?? "",
      row.return_date?.split("T")[0] ?? "",
      row.status ?? "",
      row.fine_amount ?? 0,
    ]),
  ];
  const csvContent = csvRows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const csvHref = `data:text/csv;charset=utf-8,${encodeURIComponent(csvContent)}`;

  const pageHref = (nextPage: number) => {
    const q = new URLSearchParams();
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    q.set("page", String(nextPage));
    return `/reports/history?${q.toString()}`;
  };

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="h3 mb-0"><i className="bi bi-clock-history me-2" />Transaction History</h2>
        <ExportButtons csvHref={csvHref} rows={csvRows} title="Transaction History Report" />
      </div>

      <div className="card shadow mb-4">
        <div className="card-body">
          <form method="get" className="row g-3">
            <div className="col-md-4">
              <label className="form-label">Start Date</label>
              <input type="date" className="form-control" name="from" defaultValue={from} />
            </div>
            <div className="col-md-4">
              <label className="form-label">End Date</label>
              <input type="date" className="form-control" name="to" defaultValue={to} />
            </div>
            <div className="col-md-4 d-flex align-items-end gap-2">
              <button type="submit" className="btn btn-primary">Filter</button>
              <Link href="/reports/history" className="btn btn-outline-secondary">Clear</Link>
            </div>
          </form>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="table-responsive">
          <table className="table mb-0">
            <thead className="table-light"><tr><th>Book</th><th>Borrower</th><th>Issue Date</th><th>Due Date</th><th>Return Date</th><th>Status</th></tr></thead>
            <tbody>
              {paged.length === 0 ? <tr><td colSpan={6} className="text-center py-4 text-muted">No transaction history found.</td></tr> : paged.map((row) => (
                <tr key={row.id}>
                  <td>{bookMap.get(row.book_id) ?? row.book_id ?? "-"}</td>
                  <td>{userMap.get(row.user_id) ?? row.user_id ?? "-"}</td>
                  <td>{row.created_at ? new Date(row.created_at).toLocaleDateString() : row.issue_date ? new Date(row.issue_date).toLocaleDateString() : "-"}</td>
                  <td>{row.due_date ? new Date(row.due_date).toLocaleDateString() : "-"}</td>
                  <td>{row.return_date ? new Date(row.return_date).toLocaleDateString() : "-"}</td>
                  <td><span className={`badge ${row.status === "returned" ? "bg-success" : "bg-primary"}`}>{row.status ?? "-"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {pages > 1 ? (
        <nav className="mt-3">
          <ul className="pagination justify-content-center">
            <li className={`page-item ${page <= 1 ? "disabled" : ""}`}>
              <Link className="page-link" href={pageHref(Math.max(1, page - 1))}>Previous</Link>
            </li>
            {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
              <li key={p} className={`page-item ${p === page ? "active" : ""}`}>
                <Link className="page-link" href={pageHref(p)}>{p}</Link>
              </li>
            ))}
            <li className={`page-item ${page >= pages ? "disabled" : ""}`}>
              <Link className="page-link" href={pageHref(Math.min(pages, page + 1))}>Next</Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </section>
  );
}
