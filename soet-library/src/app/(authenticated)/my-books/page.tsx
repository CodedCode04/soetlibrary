import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { supabaseAdmin } from "@/lib/supabase/admin";

const RENDER_TIME_MS = Date.now();

export default async function MyBooksPage() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/auth/login");
  }

  const { data: transactions } = await supabaseAdmin
    .from("transactions")
    .select("id,book_id,borrow_date,due_date,created_at,status")
    .eq("user_id", currentUser.id)
    .in("status", ["borrowed", "overdue"])
    .order("borrow_date", { ascending: false });

  const rows = transactions ?? [];
  const bookIds = Array.from(new Set(rows.map((item) => item.book_id).filter(Boolean)));
  const { data: books } = bookIds.length
    ? await supabaseAdmin.from("books").select("id,title,author").in("id", bookIds)
    : { data: [] as Array<{ id: string; title: string; author: string }> };

  const bookMap = new Map((books ?? []).map((item) => [item.id, item]));

  const now = RENDER_TIME_MS;

  return (
    <section>
      <h2 className="mb-4"><i className="bi bi-journal-bookmark"></i> My Borrowed Books</h2>

      {rows.length > 0 ? (
        <div className="row">
          {rows.map((item) => {
            const book = bookMap.get(item.book_id);
            const dueAt = item.due_date ? new Date(item.due_date).getTime() : now;
            const isOverdue = dueAt < now || item.status === "overdue";
            const daysRemaining = Math.max(0, Math.ceil((dueAt - now) / (24 * 60 * 60 * 1000)));

            return (
              <div className="col-md-6 mb-4" key={item.id}>
                <div className={`card shadow h-100 ${isOverdue ? "border-danger" : ""}`}>
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start">
                      <div>
                        <h5 className="card-title">
                          <Link href={`/books/${item.book_id}`} className="text-decoration-none">
                            {book?.title ?? "Unknown Book"}
                          </Link>
                        </h5>
                        <p className="card-text text-muted">by {book?.author ?? "Unknown"}</p>
                      </div>
                      {isOverdue ? (
                        <span className="badge bg-danger">Overdue</span>
                      ) : daysRemaining <= 3 ? (
                        <span className="badge bg-warning">Due Soon</span>
                      ) : (
                        <span className="badge bg-success">Active</span>
                      )}
                    </div>

                    <hr />

                    <div className="row">
                      <div className="col-6">
                        <small className="text-muted">Issued:</small><br />
                        {item.borrow_date ? item.borrow_date.slice(0, 10) : "-"}
                      </div>
                      <div className="col-6">
                        <small className="text-muted">Due:</small><br />
                        {item.due_date ? item.due_date.slice(0, 10) : "-"}
                      </div>
                    </div>

                    <div className="mt-3">
                      {isOverdue ? (
                        <div className="alert alert-danger py-2 mb-0">
                          <small><i className="bi bi-exclamation-triangle"></i> Please return this book immediately!</small>
                        </div>
                      ) : daysRemaining <= 3 ? (
                        <div className="alert alert-warning py-2 mb-0">
                          <small><i className="bi bi-clock"></i> {daysRemaining} days remaining</small>
                        </div>
                      ) : (
                        <small className="text-success">
                          <i className="bi bi-check-circle"></i> {daysRemaining} days remaining
                        </small>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card shadow">
          <div className="card-body text-center py-5">
            <i className="bi bi-book display-1 text-muted"></i>
            <h4 className="mt-3">No Books Borrowed</h4>
            <p className="text-muted">You haven&apos;t borrowed any books yet.</p>
            <Link href="/books" className="btn btn-primary">
              <i className="bi bi-search"></i> Browse Catalog
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
