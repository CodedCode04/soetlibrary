import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, isStaffRole } from "@/lib/auth/current-user";
import { supabaseAdmin } from "@/lib/supabase/admin";

type TransactionRow = {
  id: string;
  book_id: string;
  user_id: string;
  borrow_date?: string;
  created_at?: string;
  status: "borrowed" | "returned" | "overdue";
};

type MyBookRow = {
  id: string;
  book_id: string;
  borrow_date?: string;
  due_date?: string;
  status: "borrowed" | "returned" | "overdue";
};

type AvailableBookRow = {
  id: string;
  title: string;
  author?: string;
  available_copies?: number;
};

type WeeklyIssuedDay = {
  label: "M" | "T" | "W" | "F" | "S";
  count: number;
};

function toRoleLabel(role: string) {
  if (role === "librarian") return "Librarian";
  if (role === "faculty") return "Faculty";
  return "Admin";
}

function AdminDashboard({
  data,
  role,
}: {
  data: Awaited<ReturnType<typeof getDashboardData>>;
  role: string;
}) {
  const roleLabel = toRoleLabel(role);

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>
          <i className="bi bi-speedometer2"></i> {roleLabel} Dashboard
        </h2>
        <div className="d-none d-md-block" style={{ width: "350px" }}>
          <form action="/books" method="GET">
            <div className="input-group">
              <input
                type="text"
                className="form-control"
                name="q"
                placeholder="Search books, users, or transactions..."
              />
              <button className="btn btn-outline-primary" type="submit"><i className="bi bi-search"></i></button>
            </div>
          </form>
        </div>
      </div>

      <div className="row mb-4 g-3">
        <div className="col-6 col-md-3">
          <div className="card bg-primary text-white h-100">
            <div className="card-body py-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="card-subtitle mb-1 opacity-75">Books</h6>
                  <h2 className="mb-0 fw-bold">{data.booksCount}</h2>
                </div>
                <i className="bi bi-book display-4 opacity-50"></i>
              </div>
            </div>
            <Link href="/books" className="card-footer bg-primary border-0 text-white text-decoration-none py-2">
              View Catalog <i className="bi bi-arrow-right"></i>
            </Link>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card bg-warning h-100">
            <div className="card-body py-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="card-subtitle mb-1">Issued</h6>
                  <h2 className="mb-0 fw-bold">{data.issuedCount}</h2>
                </div>
                <i className="bi bi-box-arrow-right display-4 opacity-50"></i>
              </div>
            </div>
            <Link href="/reports/issued" className="card-footer bg-warning border-0 text-dark text-decoration-none py-2">
              View Report <i className="bi bi-arrow-right"></i>
            </Link>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card bg-info text-white h-100">
            <div className="card-body py-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="card-subtitle mb-1 opacity-75">Returned</h6>
                  <h2 className="mb-0 fw-bold">{data.returnedCount}</h2>
                </div>
                <i className="bi bi-box-arrow-in-left display-4 opacity-50"></i>
              </div>
            </div>
            <Link href="/transactions" className="card-footer bg-info border-0 text-white text-decoration-none py-2">
              View Returns <i className="bi bi-arrow-right"></i>
            </Link>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card bg-danger text-white h-100">
            <div className="card-body py-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="card-subtitle mb-1 opacity-75">Overdue</h6>
                  <h2 className="mb-0 fw-bold">{data.overdueCount}</h2>
                </div>
                <i className="bi bi-exclamation-triangle display-4 opacity-50"></i>
              </div>
            </div>
            <Link href="/transactions/overdue" className="card-footer bg-danger border-0 text-white text-decoration-none py-2">
              View Overdue <i className="bi bi-arrow-right"></i>
            </Link>
          </div>
        </div>
      </div>

      <div className="row mb-4 g-3">
        <div className="col-6 col-md">
          <Link href="/books" className="text-decoration-none">
            <div className="card h-100 stat-card border-success">
              <div className="card-body text-center py-3">
                <i className="bi bi-check-circle display-5 text-success"></i>
                <h3 className="mt-2 mb-0 text-dark">{data.availableCopies}</h3>
                <p className="text-muted mb-0 small">Available</p>
              </div>
            </div>
          </Link>
        </div>
        <div className="col-6 col-md">
          <Link href="/books" className="text-decoration-none">
            <div className="card h-100 stat-card">
              <div className="card-body text-center py-3">
                <i className="bi bi-journals display-5 text-primary"></i>
                <h3 className="mt-2 mb-0 text-dark">{data.totalCopies}</h3>
                <p className="text-muted mb-0 small">Total Copies</p>
              </div>
            </div>
          </Link>
        </div>
        <div className="col-6 col-md">
          <Link href="/users" className="text-decoration-none">
            <div className="card h-100 stat-card">
              <div className="card-body text-center py-3">
                <i className="bi bi-people display-5 text-info"></i>
                <h3 className="mt-2 mb-0 text-dark">{data.usersCount}</h3>
                <p className="text-muted mb-0 small">Registered Users</p>
              </div>
            </div>
          </Link>
        </div>
        <div className="col-6 col-md">
          <Link href="/settings/branches" className="text-decoration-none">
            <div className="card h-100 stat-card">
              <div className="card-body text-center py-3">
                <i className="bi bi-building display-5 text-warning"></i>
                <h3 className="mt-2 mb-0 text-dark">12</h3>
                <p className="text-muted mb-0 small">Departments</p>
              </div>
            </div>
          </Link>
        </div>
        <div className="col-6 col-md">
          <Link href="/terms" className="text-decoration-none">
            <div className="card h-100 stat-card">
              <div className="card-body text-center py-3">
                <i className="bi bi-mortarboard display-5 text-danger"></i>
                <h3 className="mt-2 mb-0 text-dark">2</h3>
                <p className="text-muted mb-0 small">Courses</p>
              </div>
            </div>
          </Link>
        </div>
      </div>

      <div className="row mb-4">
        <div className="col-12">
          <div className="card shadow-sm">
            <div className="card-body d-flex flex-column flex-md-row align-items-center justify-content-between py-3">
              <div className="d-flex align-items-center mb-3 mb-md-0">
                <i className="bi bi-graph-up display-5 text-primary me-3"></i>
                <div>
                  <h5 className="mb-0">Reports Dashboard</h5>
                  <small className="text-muted">View detailed reports, analytics and activity logs</small>
                </div>
              </div>

              <div className="d-flex align-items-center me-3">
                <div className="me-3 text-end d-none d-lg-block">
                  <small className="text-muted d-block">Books Issued This Week</small>
                </div>
                <div className="d-flex align-items-end" style={{ height: "50px", gap: "4px" }}>
                  {data.weeklyIssued.map((day, index) => (
                    <div className="d-flex flex-column align-items-center" key={`${day.label}-${index}`}>
                      <div
                        className="bg-primary rounded-top"
                        style={{
                          width: "20px",
                          height: `${Math.max(day.count * 8, 5)}px`,
                          minHeight: "5px",
                        }}
                        title={`${day.label}: ${day.count} books`}
                      />
                      <small className="text-muted" style={{ fontSize: "10px" }}>{day.label}</small>
                    </div>
                  ))}
                </div>
              </div>

              <Link href="/reports" className="btn btn-primary rounded-pill mt-3 mt-md-0">
                View Reports <i className="bi bi-arrow-right ms-1"></i>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="row">
        <div className="col-md-8">
          <div className="card shadow">
            <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
              <h5 className="mb-0"><i className="bi bi-clock-history"></i> Recent Transactions</h5>
              <Link href="/transactions" className="btn btn-sm btn-outline-primary rounded-pill">View All</Link>
            </div>
            <div className="card-body">
              <div className="table-responsive">
                <table className="table table-hover">
                  <thead>
                    <tr>
                      <th>Book</th>
                      <th>User</th>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center text-muted">No recent transactions</td>
                      </tr>
                    ) : (
                      data.recentTransactions.map((trans) => {
                        const bookTitle = data.bookNameMap.get(trans.book_id) ?? "Unknown Book";
                        const displayTitle = bookTitle.length > 30 ? `${bookTitle.slice(0, 30)}...` : bookTitle;
                        const userName = data.userNameMap.get(trans.user_id) ?? "Unknown User";
                        const dateValue = trans.borrow_date ?? trans.created_at;
                        const statusClass = trans.status === "overdue"
                          ? "bg-warning text-dark"
                          : trans.status === "returned"
                            ? "bg-success"
                            : "bg-primary";

                        return (
                          <tr key={trans.id}>
                            <td>{displayTitle}</td>
                            <td>{userName}</td>
                            <td>{dateValue ? new Date(dateValue).toISOString().slice(0, 10) : "-"}</td>
                            <td><span className={`badge ${statusClass}`}>{trans.status === "overdue" ? "Overdue" : trans.status}</span></td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card shadow mt-4 mt-md-0">
            <div className="card-header">
              <h5 className="mb-0"><i className="bi bi-lightning"></i> Quick Actions</h5>
            </div>
            <div className="card-body">
              <div className="d-grid gap-2">
                <Link href="/books/add" className="btn btn-outline-primary rounded-pill"><i className="bi bi-plus-circle me-1"></i> Add New Book</Link>
                <Link href="/transactions/issue" className="btn btn-outline-success rounded-pill"><i className="bi bi-box-arrow-right me-1"></i> Issue Book</Link>
                <Link href="/transactions/return" className="btn btn-outline-warning rounded-pill"><i className="bi bi-box-arrow-in-left me-1"></i> Return Book</Link>
                <Link href="/transactions/scan" className="btn btn-outline-info rounded-pill"><i className="bi bi-qr-code-scan me-1"></i> Scan QR Code</Link>
                <Link href="/users/add" className="btn btn-outline-secondary rounded-pill"><i className="bi bi-person-plus me-1"></i> Add User</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

async function getDashboardData(userId: string) {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const [
    booksCountResult,
    issuedCountResult,
    returnedCountResult,
    overdueCountResult,
    booksSumResult,
    usersCountResult,
    recentTransactionsResult,
    myTransactionsResult,
    userHistoryResult,
    availableBooksResult,
    weeklyIssuedResult,
  ] = await Promise.all([
    supabaseAdmin.from("books").select("id", { head: true, count: "exact" }),
    supabaseAdmin.from("transactions").select("id", { head: true, count: "exact" }).eq("status", "borrowed"),
    supabaseAdmin.from("transactions").select("id", { head: true, count: "exact" }).eq("status", "returned"),
    supabaseAdmin.from("transactions").select("id", { head: true, count: "exact" }).eq("status", "overdue"),
    supabaseAdmin.from("books").select("available_copies,total_copies"),
    supabaseAdmin.from("users").select("id", { head: true, count: "exact" }),
    supabaseAdmin
      .from("transactions")
      .select("id,book_id,user_id,borrow_date,status,created_at")
      .order("created_at", { ascending: false })
      .limit(8),
    supabaseAdmin
      .from("transactions")
      .select("id,book_id,borrow_date,due_date,status")
      .eq("user_id", userId)
      .in("status", ["borrowed", "overdue"])
      .order("borrow_date", { ascending: false })
      .limit(8),
    supabaseAdmin
      .from("transactions")
      .select("id,book_id,borrow_date,due_date,status")
      .eq("user_id", userId)
      .in("status", ["borrowed", "overdue", "returned"])
      .order("borrow_date", { ascending: false })
      .limit(5),
    supabaseAdmin
      .from("books")
      .select("id,title,author,available_copies")
      .gt("available_copies", 0)
      .order("title", { ascending: true })
      .limit(6),
    supabaseAdmin
      .from("transactions")
      .select("borrow_date")
      .gte("borrow_date", sevenDaysAgo.toISOString()),
  ]);

  const booksRows = booksSumResult.data ?? [];
  const availableCopies = booksRows.reduce((sum, row) => sum + Number(row.available_copies ?? 0), 0);
  const totalCopies = booksRows.reduce((sum, row) => sum + Number(row.total_copies ?? 0), 0);

  const recentTransactions = (recentTransactionsResult.data ?? []) as TransactionRow[];
  const myBooks = (myTransactionsResult.data ?? []) as MyBookRow[];
  const history = (userHistoryResult.data ?? []) as MyBookRow[];
  const availableBooks = (availableBooksResult.data ?? []) as AvailableBookRow[];

  const allBookIds = Array.from(
    new Set([
      ...recentTransactions.map((item) => item.book_id),
      ...myBooks.map((item) => item.book_id),
      ...history.map((item) => item.book_id),
    ].filter(Boolean)),
  );

  const bookIds = allBookIds;
  const userIds = Array.from(new Set(recentTransactions.map((item) => item.user_id).filter(Boolean)));

  const [bookNamesResult, userNamesResult] = await Promise.all([
    bookIds.length
      ? supabaseAdmin.from("books").select("id,title").in("id", bookIds)
      : Promise.resolve({ data: [] as Array<{ id: string; title: string }> }),
    userIds.length
      ? supabaseAdmin.from("users").select("id,name,email").in("id", userIds)
      : Promise.resolve({ data: [] as Array<{ id: string; name?: string; email?: string }> }),
  ]);

  const bookNameMap = new Map((bookNamesResult.data ?? []).map((book) => [book.id, book.title]));
  const userNameMap = new Map(
    (userNamesResult.data ?? []).map((entry) => [entry.id, entry.name ?? entry.email ?? "Unknown User"]),
  );

  const weeklyCountsByDay = new Map<number, number>([
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
    [4, 0],
    [5, 0],
    [6, 0],
  ]);

  for (const row of weeklyIssuedResult.data ?? []) {
    if (!row.borrow_date) continue;
    const day = new Date(row.borrow_date).getDay();
    weeklyCountsByDay.set(day, (weeklyCountsByDay.get(day) ?? 0) + 1);
  }

  const weeklyIssued: WeeklyIssuedDay[] = [
    { label: "M", count: weeklyCountsByDay.get(1) ?? 0 },
    { label: "T", count: weeklyCountsByDay.get(2) ?? 0 },
    { label: "W", count: weeklyCountsByDay.get(3) ?? 0 },
    { label: "T", count: weeklyCountsByDay.get(4) ?? 0 },
    { label: "F", count: weeklyCountsByDay.get(5) ?? 0 },
    { label: "S", count: weeklyCountsByDay.get(6) ?? 0 },
    { label: "S", count: weeklyCountsByDay.get(0) ?? 0 },
  ];

  return {
    booksCount: booksCountResult.count ?? 0,
    issuedCount: issuedCountResult.count ?? 0,
    returnedCount: returnedCountResult.count ?? 0,
    overdueCount: overdueCountResult.count ?? 0,
    availableCopies,
    totalCopies,
    usersCount: usersCountResult.count ?? 0,
    recentTransactions,
    myBooks,
    history,
    availableBooks,
    weeklyIssued,
    bookNameMap,
    userNameMap,
  };
}

export default async function DashboardPage() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/auth/login");
  }

  const data = await getDashboardData(currentUser.id);
  const staff = isStaffRole(currentUser.role, currentUser.faculty_privileges_enabled ?? true);

  if (staff) {
    return <AdminDashboard data={data} role={currentUser.role} />;
  }

  const overdueCount = data.myBooks.filter((item) => item.status === "overdue").length;
  const remainingSlots = Math.max(0, 2 - data.myBooks.length);

  return (
    <section>
      <div className="alert alert-success alert-dismissible fade show" role="alert">
        Welcome back, {currentUser.name}!
        <button type="button" className="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
      </div>

      <h2 className="mb-4"><i className="bi bi-house"></i> Welcome, {currentUser.name}!</h2>

      <div className="row mb-4 g-3">
        <div className="col-md-4">
          <div className="card bg-primary text-white h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="card-subtitle mb-1">Books Borrowed</h6>
                  <h2 className="mb-0">{data.myBooks.length}</h2>
                </div>
                <i className="bi bi-journal-bookmark display-4 opacity-50"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className={`card ${overdueCount > 0 ? "bg-danger" : "bg-success"} text-white h-100`}>
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="card-subtitle mb-1">Overdue Books</h6>
                  <h2 className="mb-0">{overdueCount}</h2>
                </div>
                <i className="bi bi-exclamation-triangle display-4 opacity-50"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card bg-info text-white h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="card-subtitle mb-1">Remaining Slots</h6>
                  <h2 className="mb-0">{remainingSlots}</h2>
                </div>
                <i className="bi bi-plus-circle display-4 opacity-50"></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="row">
        <div className="col-md-8">
          <div className="card shadow">
            <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
              <h5 className="mb-0"><i className="bi bi-book"></i> Currently Borrowed Books</h5>
              <Link href="/my-books" className="btn btn-sm btn-outline-primary rounded-pill">View All</Link>
            </div>
            <div className="card-body">
              {data.myBooks.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead>
                      <tr>
                        <th>Book Title</th>
                        <th>Issue Date</th>
                        <th>Due Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.myBooks.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <Link href={`/books/${item.book_id}`}>
                              {data.bookNameMap.get(item.book_id) ?? "Unknown Book"}
                            </Link>
                          </td>
                          <td>{item.borrow_date ? item.borrow_date.slice(0, 10) : "-"}</td>
                          <td>{item.due_date ? item.due_date.slice(0, 10) : "-"}</td>
                          <td>
                            <span className={`badge ${item.status === "borrowed" ? "bg-success" : "bg-secondary"}`}>
                              {item.status === "borrowed" ? "Active" : item.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-4">
                  <i className="bi bi-book display-1 text-muted"></i>
                  <p className="text-muted mt-2">You haven&apos;t borrowed any books yet.</p>
                  <Link href="/books" className="btn btn-primary rounded-pill">
                    <i className="bi bi-search me-1"></i> Browse Catalog
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card shadow mt-4 mt-md-0">
            <div className="card-header">
              <h5 className="mb-0"><i className="bi bi-lightning"></i> Quick Links</h5>
            </div>
            <div className="card-body">
              <div className="d-grid gap-2">
                <Link href="/books" className="btn btn-outline-primary rounded-pill"><i className="bi bi-search me-1"></i> Search Books</Link>
                <Link href="/my-books" className="btn btn-outline-success rounded-pill"><i className="bi bi-journal-bookmark me-1"></i> My Books</Link>
                <Link href="/auth/profile" className="btn btn-outline-secondary rounded-pill"><i className="bi bi-person me-1"></i> My Profile</Link>
              </div>
            </div>
          </div>

          <div className="card shadow mt-4">
            <div className="card-header">
              <h5 className="mb-0"><i className="bi bi-clock-history"></i> Recent History</h5>
            </div>
            <div className="card-body">
              {data.history.length > 0 ? (
                <ul className="list-group list-group-flush">
                  {data.history.map((item) => {
                    const title = data.bookNameMap.get(item.book_id) ?? "Unknown Book";
                    const shortTitle = title.length > 20 ? `${title.slice(0, 20)}...` : title;
                    return (
                      <li className="list-group-item" key={item.id}>
                        <div className="d-flex justify-content-between align-items-center">
                          <small>{shortTitle}</small>
                          <span className={`badge ${item.status === "returned" ? "bg-success" : "bg-primary"}`}>
                            {item.status}
                          </span>
                        </div>
                        <small className="text-muted">{item.borrow_date ? item.borrow_date.slice(0, 10) : "-"}</small>
                      </li>
                    );
                  })}
                </ul>
                ) : (
                <p className="text-muted text-center mb-0">No borrowing history</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="row mt-4">
        <div className="col-12">
          <div className="card shadow">
            <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
              <h5 className="mb-0"><i className="bi bi-collection"></i> Available Books</h5>
              <Link href="/books" className="btn btn-sm btn-outline-primary rounded-pill">
                View All <i className="bi bi-arrow-right ms-1"></i>
              </Link>
            </div>
            <div className="card-body">
              {data.availableBooks.length > 0 ? (
                <div className="row g-3">
                  {data.availableBooks.map((book) => {
                    const shortTitle = book.title.length > 30 ? `${book.title.slice(0, 30)}...` : book.title;
                    const authorName = (book.author ?? "").length > 20 ? `${(book.author ?? "").slice(0, 20)}...` : (book.author ?? "");

                    return (
                      <div className="col-md-4 col-lg-2" key={book.id}>
                        <div className="card h-100 book-card">
                          <div className="card-body text-center p-2">
                            <div className="book-icon mb-2">
                              <i className="bi bi-book display-6 text-primary"></i>
                            </div>
                            <h6 className="card-title mb-1" style={{ fontSize: "0.85rem", lineHeight: "1.2" }}>
                              {shortTitle}
                            </h6>
                            <p className="card-text text-muted mb-1" style={{ fontSize: "0.75rem" }}>
                              {authorName}
                            </p>
                            <span className="badge bg-success">
                              {book.available_copies ?? 0} available
                            </span>
                            <Link href={`/books/${book.id}`} className="stretched-link" aria-label={`View ${book.title}`} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-4">
                  <i className="bi bi-inbox display-1 text-muted"></i>
                  <p className="text-muted mt-2">No books available at the moment.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .book-card {
          transition: transform 0.2s, box-shadow 0.2s;
          cursor: pointer;
        }

        .book-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15) !important;
        }
      `}</style>
    </section>
  );
}
