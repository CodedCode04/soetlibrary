import Link from "next/link";
import { requireStaffUser } from "@/lib/auth/require-staff";
import { supabaseAdmin } from "@/lib/supabase/admin";
import ExportButtons from "./ExportButtons";

type PageProps = {
  searchParams: Promise<{ from?: string; to?: string; branch?: string; year?: string; status?: string }>;
};

type ReportBook = {
  id: string;
  title: string | null;
  author: string | null;
  isbn: string | null;
};

type ReportUser = {
  id: string;
  name: string | null;
  branch: string | null;
  current_semester: string | number | null;
  role: string | null;
};

type TransactionRow = {
  id: string;
  created_at: string | null;
  borrow_date: string | null;
  due_date: string | null;
  status: string | null;
  book_id: string | null;
  user_id: string | null;
  books: ReportBook[] | null;
  users: ReportUser[] | null;
};

type ComputedRow = TransactionRow & {
  daysRemaining: number;
  isOverdue: boolean;
};

function getFirstBook(row: TransactionRow) {
  return row.books?.[0] ?? null;
}

function getFirstUser(row: TransactionRow) {
  return row.users?.[0] ?? null;
}

function parseSemester(value: string | number | null | undefined) {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

export default async function IssuedReportPage(props: PageProps) {
  await requireStaffUser();
  const searchParams = await props.searchParams;
  
  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(today.getDate() - 30);

  const defaultFromDate = thirtyDaysAgo.toISOString().split("T")[0];
  const defaultToDate = today.toISOString().split("T")[0];

  const from = searchParams.from || defaultFromDate;
  const to = searchParams.to || defaultToDate;
  const branch = searchParams.branch || "";
  const year = searchParams.year || "";
  const statusFilter = searchParams.status || "";

  const { data: branchesRows } = await supabaseAdmin
    .from("branches")
    .select("code,name")
    .eq("is_active", true)
    .order("code", { ascending: true });

  const branches = (branchesRows ?? []) as Array<{ code: string | null; name: string | null }>;

  let query = supabaseAdmin
    .from("transactions")
    .select(`
      id,
      created_at,
      borrow_date,
      due_date,
      status,
      book_id,
      user_id,
      books ( id, title, author, isbn ),
      users ( id, name, branch, current_semester, role )
    `)
    .eq("status", "borrowed")
    .order("created_at", { ascending: false });

  if (from) query = query.gte("created_at", `${from}T00:00:00`);
  if (to) query = query.lte("created_at", `${to}T23:59:59`);

  const { data: rows } = await query;
  // Apply additional filters in memory since they are on relation rows
  let data: TransactionRow[] = (rows ?? []) as TransactionRow[];
  
  if (branch) {
    data = data.filter((row) => getFirstUser(row)?.branch === branch);
  }
  if (year) {
    data = data.filter((row) => {
      const sem = parseSemester(getFirstUser(row)?.current_semester);
      if (!sem) return false;
      const computedYear = Math.floor((sem + 1) / 2);
      return computedYear.toString() === year;
    });
  }
  
  const now = new Date().getTime();
  let computedData: ComputedRow[] = data.map((row) => {
    let daysRemaining = 0;
    let isOverdue = false;
    if (row.due_date) {
      const due = new Date(row.due_date).getTime();
      const diff = due - now;
      daysRemaining = Math.max(0, Math.ceil(diff / (1000 * 3600 * 24)));
      if (diff < 0) {
        isOverdue = true;
        daysRemaining = Math.floor(Math.abs(diff) / (1000 * 3600 * 24));
      }
    }
    return { ...row, daysRemaining, isOverdue };
  });

  if (statusFilter === "overdue") {
    computedData = computedData.filter((row) => row.isOverdue);
  } else if (statusFilter === "due_soon") {
    computedData = computedData.filter((row) => !row.isOverdue && row.daysRemaining <= 3);
  }

  const totalIssued = computedData.length;
  const totalOverdue = computedData.filter((row) => row.isOverdue).length;
  const totalDueSoon = computedData.filter((row) => !row.isOverdue && row.daysRemaining <= 3).length;

  const csvRows = [
    ["Transaction ID", "Book Title", "Author", "Borrower", "Branch", "Issue Date", "Due Date", "Days Left/Overdue", "Status"],
    ...computedData.map((row) => [
      row.id, 
      getFirstBook(row)?.title || "", 
      getFirstBook(row)?.author || "", 
      getFirstUser(row)?.name || "", 
      getFirstUser(row)?.branch || "", 
      row.created_at?.split("T")[0] || row.borrow_date?.split("T")[0] || "", 
      row.due_date?.split("T")[0] || "", 
      row.isOverdue ? `-${row.daysRemaining}` : String(row.daysRemaining), 
      row.isOverdue ? "Overdue" : "Borrowed"
    ]),
  ];
  const csvContent = csvRows.map((row) => row.map(v => `"${v}"`).join(",")).join("\n");
  const href = `data:text/csv;charset=utf-8,${encodeURIComponent(csvContent)}`;

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <h2 className="h3 mb-0"><i className="bi bi-book me-2"></i> Issued Books Report</h2>
        <ExportButtons csvHref={href} rows={csvRows} title="Issued Books Report" />
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <form method="get" className="row g-3">
            <div className="col-md-4">
              <label className="form-label text-muted small fw-bold">Branch</label>
              <select className="form-select" name="branch" defaultValue={branch}>
                <option value="">All Branches</option>
                {branches
                  .filter((item) => item.code)
                  .map((item) => (
                    <option key={item.code!} value={item.code!}>
                      {item.code}{item.name ? ` - ${item.name}` : ""}
                    </option>
                  ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label text-muted small fw-bold">Year</label>
              <select className="form-select" name="year" defaultValue={year}>
                <option value="">All Years</option>
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label text-muted small fw-bold">Status</label>
              <select className="form-select" name="status" defaultValue={statusFilter}>
                <option value="">All</option>
                <option value="overdue">Overdue Only</option>
                <option value="due_soon">Due Soon (≤ 3 days)</option>
              </select>
            </div>
            <div className="col-md-5">
              <label className="form-label text-muted small fw-bold">From Date</label>
              <input name="from" type="date" className="form-control" defaultValue={from} />
            </div>
            <div className="col-md-5">
              <label className="form-label text-muted small fw-bold">To Date</label>
              <input name="to" type="date" className="form-control" defaultValue={to} />
            </div>
            <div className="col-md-2 mt-auto">
              <button type="submit" className="btn btn-primary w-100" style={{ backgroundColor: "#1a365d", borderColor: "#1a365d" }}>
                <i className="bi bi-filter me-2"></i> Filter
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover mb-0 align-middle">
              <thead className="table-light">
                <tr>
                  <th className="px-3 border-0">Book Title</th>
                  <th className="border-0">Author</th>
                  <th className="border-0">Borrower Details</th>
                  <th className="border-0">Issue Date</th>
                  <th className="border-0">Due Date</th>
                  <th className="px-3 border-0">Days Left</th>
                  <th className="px-3 border-0">Details</th>
                </tr>
              </thead>
              <tbody>
                {computedData.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-5 text-muted">No issued books found matching filters.</td></tr>
                ) : (
                  computedData.map((row) => (
                    <tr key={row.id} className={row.isOverdue ? "table-danger" : !row.isOverdue && row.daysRemaining <= 3 ? "table-warning" : ""}>
                      <td className="px-3 py-3">
                        <strong>{getFirstBook(row)?.title || "N/A"}</strong>
                        <br />
                        <small className="text-muted">ISBN: {getFirstBook(row)?.isbn || "N/A"}</small>
                      </td>
                      <td>{getFirstBook(row)?.author || "N/A"}</td>
                      <td>
                        <strong>{getFirstUser(row)?.name || "N/A"}</strong>
                        <br />
                        <small className="text-muted">
                          {(() => {
                            const sem = parseSemester(getFirstUser(row)?.current_semester);
                            const b = getFirstUser(row)?.branch;
                            if (!sem && !b) return "Staff / Other";
                            const y = sem ? Math.floor((sem + 1) / 2) : 0;
                            const suffix = y === 1 ? "st" : y === 2 ? "nd" : y === 3 ? "rd" : "th";
                            return y ? `${y}${suffix} Year, Sem ${sem} | ${b}` : (b || "Staff / Other");
                          })()}
                        </small>
                      </td>
                      <td>{(row.created_at ?? row.borrow_date)?.split("T")[0] ?? "-"}</td>
                      <td>{row.due_date ? row.due_date.split("T")[0] : "-"}</td>
                      <td className="px-3">
                        {row.isOverdue ? (
                          <span className="badge bg-danger">{row.daysRemaining} days overdue</span>
                        ) : row.daysRemaining <= 3 ? (
                          <span className="badge bg-warning text-dark">{row.daysRemaining} days left</span>
                        ) : (
                          <span className="badge bg-success">{row.daysRemaining} days left</span>
                        )}
                      </td>
                      <td className="px-3">
                        <Link href={`/transactions/${row.id}`} className="btn btn-sm btn-outline-primary">
                          View
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="row mt-4">
        <div className="col-md-4">
          <div className="alert alert-info mb-0">
            <strong>Total Issued:</strong> {totalIssued} book(s)
          </div>
        </div>
        <div className="col-md-4">
          <div className="alert alert-danger mb-0">
            <strong>Overdue:</strong> {totalOverdue} book(s)
          </div>
        </div>
        <div className="col-md-4">
          <div className="alert alert-warning mb-0">
            <strong>Due Soon:</strong> {totalDueSoon} book(s)
          </div>
        </div>
      </div>
    </section>
  );
}
