import ExportButtons from "../issued/ExportButtons";
import { requireStaffUser } from "@/lib/auth/require-staff";
import { supabaseAdmin } from "@/lib/supabase/admin";

type InventoryRow = {
  id: string;
  title: string | null;
  author: string | null;
  category: string | null;
  total_copies: number | null;
  available_copies: number | null;
  shelf_location?: string | null;
  is_active?: boolean | null;
};

export default async function InventoryReportPage() {
  await requireStaffUser();

  const selectWithShelf = "id,title,author,category,total_copies,available_copies,shelf_location,is_active";
  const selectWithoutShelf = "id,title,author,category,total_copies,available_copies,is_active";

  let { data: books, error } = await supabaseAdmin
    .from("books")
    .select(selectWithShelf)
    .order("title", { ascending: true });

  if (error) {
    const message = error.message || "";
    const missingShelfLocation = message.includes("shelf_location")
      || message.includes("shelf location")
      || message.includes("schema cache") && message.includes("shelf");
    if (missingShelfLocation) {
      const retry = await supabaseAdmin
        .from("books")
        .select(selectWithoutShelf)
        .order("title", { ascending: true });
      books = (retry.data ?? []).map((row) => ({ ...row, shelf_location: null }));
      error = retry.error;
    }
  }

  const rows: InventoryRow[] = error ? [] : ((books ?? []) as InventoryRow[]);
  const totalBooks = rows.reduce((sum, row) => sum + Number(row.total_copies ?? 0), 0);
  const totalAvailable = rows.reduce((sum, row) => sum + Number(row.available_copies ?? 0), 0);
  const totalIssued = Math.max(0, totalBooks - totalAvailable);

  const subjects = rows.reduce<Record<string, { count: number; available: number }>>((acc, row) => {
    const key = (row.category && row.category.trim()) || "Uncategorized";
    if (!acc[key]) acc[key] = { count: 0, available: 0 };
    acc[key].count += Number(row.total_copies ?? 0);
    acc[key].available += Number(row.available_copies ?? 0);
    return acc;
  }, {});

  const csvRows: Array<Array<string | number>> = [
    ["ID", "Title", "Author", "Category", "Total", "Available", "Shelf"],
    ...rows.map((row) => [
      row.id,
      row.title ?? "",
      row.author ?? "",
      row.category ?? "",
      String(row.total_copies ?? 0),
      String(row.available_copies ?? 0),
      row.shelf_location ?? "",
    ]),
  ];
  const csvContent = csvRows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const csvHref = `data:text/csv;charset=utf-8,${encodeURIComponent(csvContent)}`;

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="h3 mb-0"><i className="bi bi-boxes me-2" />Inventory Report</h2>
        <ExportButtons csvHref={csvHref} rows={csvRows} title="Inventory Report" />
      </div>

      <div className="row mb-4">
        <div className="col-md-4"><div className="card bg-primary text-white"><div className="card-body text-center"><h3>{totalBooks}</h3><p className="mb-0">Total Books</p></div></div></div>
        <div className="col-md-4"><div className="card bg-success text-white"><div className="card-body text-center"><h3>{totalAvailable}</h3><p className="mb-0">Available</p></div></div></div>
        <div className="col-md-4"><div className="card bg-warning"><div className="card-body text-center"><h3>{totalIssued}</h3><p className="mb-0">Issued</p></div></div></div>
      </div>

      <div className="card shadow mb-4">
        <div className="card-header"><h5 className="mb-0"><i className="bi bi-pie-chart me-2" />Books by Subject</h5></div>
        <div className="card-body">
          <div className="row">
            {Object.entries(subjects).map(([subject, data]) => (
              <div className="col-md-4 mb-3" key={subject}>
                <div className="d-flex justify-content-between align-items-center p-2 border rounded">
                  <span>{subject}</span>
                  <span><span className="badge bg-success">{data.available}</span> / <span className="badge bg-primary">{data.count}</span></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-header"><h5 className="mb-0"><i className="bi bi-list me-2" />Complete Inventory</h5></div>
        <div className="table-responsive">
          <table className="table mb-0">
            <thead className="table-light"><tr><th>Title</th><th>Author</th><th>Category</th><th>Total</th><th>Available</th><th>Status</th></tr></thead>
            <tbody>
              {rows.length === 0 ? <tr><td colSpan={6} className="text-center py-4 text-muted">No inventory data found.</td></tr> : rows.map((row) => (
                <tr key={row.id}><td>{(row.title ?? "").length > 40 ? `${row.title?.slice(0, 40)}...` : row.title}</td><td>{row.author ?? "-"}</td><td>{row.category ?? "-"}</td><td>{row.total_copies ?? 0}</td><td>{row.available_copies ?? 0}</td><td><span className={`badge ${(row.available_copies ?? 0) > 0 ? "bg-success" : "bg-warning text-dark"}`}>{(row.available_copies ?? 0) > 0 ? "Available" : "All Issued"}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
