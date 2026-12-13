import ExportButtons from "../issued/ExportButtons";
import { requireStaffUser } from "@/lib/auth/require-staff";
import { supabaseAdmin } from "@/lib/supabase/admin";

type PageProps = {
  searchParams: Promise<{ from?: string; to?: string }>;
};

export default async function OverdueReportPage(props: PageProps) {
  await requireStaffUser();
  const searchParams = await props.searchParams;

  const from = searchParams.from || "";
  const to = searchParams.to || "";

  let query = supabaseAdmin
    .from("transactions")
    .select(`
      id,
      created_at,
      borrow_date,
      due_date,
      status,
      books ( id, title, author, isbn ),
      users ( id, name, roll_number, branch, current_semester, email, phone, role )
    `)
    .in("status", ["borrowed", "overdue"])
    .order("due_date", { ascending: true });

  if (from) query = query.gte("due_date", `${from}T00:00:00`);
  if (to) query = query.lte("due_date", `${to}T23:59:59`);

  const { data: rows } = await query;
  const now = new Date().getTime();
  const finePerDay = 1;

  const records = (rows ?? []) as Array<{
    id: string;
    created_at: string | null;
    borrow_date: string | null;
    due_date: string | null;
    status: string | null;
    books: Array<{ title: string | null; author: string | null; isbn: string | null }> | null;
    users: Array<{
      name: string | null;
      roll_number: string | null;
      branch: string | null;
      current_semester: string | number | null;
      email: string | null;
      phone: string | null;
      role: string | null;
    }> | null;
  }>;

  const data = records
    .map((row) => {
      const due = row.due_date ? new Date(row.due_date).getTime() : Number.NaN;
      const daysOverdue = Number.isNaN(due) ? 0 : Math.max(0, Math.floor((now - due) / (24 * 60 * 60 * 1000)));
      return {
        ...row,
        book: row.books?.[0] ?? null,
        user: row.users?.[0] ?? null,
        daysOverdue,
        calculatedFine: daysOverdue * finePerDay,
      };
    })
    .filter((row) => row.daysOverdue > 0);

  const totalFine = data.reduce((sum, row) => sum + row.calculatedFine, 0);

  const csvRows: Array<Array<string | number>> = [
    ["Book Title", "Author", "Borrower", "Roll Number", "Branch", "Issue Date", "Due Date", "Days Overdue", "Fine Amount"],
    ...data.map((row) => [
      row.book?.title || "N/A",
      row.book?.author || "N/A",
      row.user?.name || "N/A",
      row.user?.roll_number || "N/A",
      row.user?.branch || "N/A",
      (row.created_at ?? row.borrow_date ?? "").split("T")[0] || "N/A",
      row.due_date?.split("T")[0] || "N/A",
      row.daysOverdue,
      `Rs.${row.calculatedFine.toFixed(2)}`,
    ]),
  ];
  const csvContent = csvRows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const csvHref = `data:text/csv;charset=utf-8,${encodeURIComponent(csvContent)}`;

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <h2 className="h3 mb-0"><i className="bi bi-exclamation-triangle text-danger me-2" />Overdue Books Report</h2>
        <ExportButtons csvHref={csvHref} rows={csvRows} title="Overdue Books Report" />
      </div>

      <div className="alert alert-danger">
        <strong>{data.length}</strong> book(s) overdue | Fine rate: Rs.{finePerDay.toFixed(2)}/day
      </div>

      <div className="card shadow-sm">
        <div className="table-responsive">
          <table className="table mb-0">
            <thead className="table-light"><tr><th>Book Title</th><th>Borrower Details</th><th>Issue Date</th><th>Due Date</th><th>Days Overdue</th><th>Fine Amount</th></tr></thead>
            <tbody>
              {data.length === 0 ? <tr><td colSpan={6} className="text-center py-4 text-muted">No overdue records found.</td></tr> : data.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.book?.title || "N/A"}</strong>
                    {row.book?.author ? <><br /><small className="text-muted">by {row.book.author}</small></> : null}
                  </td>
                  <td>
                    <strong>{row.user?.name || "N/A"}</strong>
                    <br />
                    <small className="text-muted">{row.user?.branch || "-"} | Sem {row.user?.current_semester || "-"}</small>
                  </td>
                  <td>{(row.created_at ?? row.borrow_date)?.split("T")[0] || "N/A"}</td>
                  <td>{row.due_date?.split("T")[0] || "N/A"}</td>
                  <td><span className="badge bg-danger">{row.daysOverdue} days</span></td>
                  <td className="text-danger fw-bold">Rs.{row.calculatedFine.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            {data.length > 0 ? (
              <tfoot className="table-light">
                <tr>
                  <th colSpan={5} className="text-end">Total Fine:</th>
                  <th className="text-danger">Rs.{totalFine.toFixed(2)}</th>
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      </div>
    </section>
  );
}




