import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";

type TransactionDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function TransactionDetailPage({ params }: TransactionDetailPageProps) {
  const { id } = await params;

  const { data: transaction } = await supabaseAdmin
    .from("transactions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!transaction) {
    notFound();
  }

  const [{ data: book }, { data: user }] = await Promise.all([
    supabaseAdmin.from("books").select("id,title,author").eq("id", transaction.book_id).maybeSingle(),
    supabaseAdmin.from("users").select("id,name,email").eq("id", transaction.user_id).maybeSingle(),
  ]);

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Transaction Details</h1>
        <Link href="/transactions" className="btn btn-outline-primary">Back to Transactions</Link>
      </div>

      <div className="card shadow-sm">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-6"><strong>Transaction ID:</strong><div className="small text-muted">{transaction.id}</div></div>
            <div className="col-md-6"><strong>Status:</strong><div><span className={`badge ${transaction.status === "returned" ? "bg-success" : transaction.status === "overdue" ? "bg-danger" : "bg-warning text-dark"}`}>{transaction.status}</span></div></div>
            <div className="col-md-6"><strong>Book:</strong><div>{book?.title ?? "Unknown Book"}</div></div>
            <div className="col-md-6"><strong>Author:</strong><div>{book?.author ?? "-"}</div></div>
            <div className="col-md-6"><strong>User:</strong><div>{user?.name ?? user?.email ?? "Unknown User"}</div></div>
            <div className="col-md-6"><strong>User Email:</strong><div>{user?.email ?? "-"}</div></div>
            <div className="col-md-4"><strong>Issue Date:</strong><div>{transaction.borrow_date ? new Date(transaction.borrow_date).toLocaleString() : "-"}</div></div>
            <div className="col-md-4"><strong>Due Date:</strong><div>{transaction.due_date ? new Date(transaction.due_date).toLocaleString() : "-"}</div></div>
            <div className="col-md-4"><strong>Return Date:</strong><div>{transaction.return_date ? new Date(transaction.return_date).toLocaleString() : "-"}</div></div>
            <div className="col-md-6"><strong>Fine Amount:</strong><div>{transaction.fine_amount ? `Rs ${transaction.fine_amount}` : "-"}</div></div>
            <div className="col-md-6"><strong>Remarks:</strong><div>{transaction.remarks ?? "-"}</div></div>
          </div>
        </div>
      </div>
    </section>
  );
}
