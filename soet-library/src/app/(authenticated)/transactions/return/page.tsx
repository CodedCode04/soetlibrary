import Link from "next/link";
import ReturnBookForm from "./ReturnBookForm";

type ReturnBookPageProps = {
  searchParams: Promise<{ transaction_id?: string; q?: string; student_key?: string }>;
};

export default async function ReturnBookPage({ searchParams }: ReturnBookPageProps) {
  const params = await searchParams;
  const preselectedTransactionId = (params.transaction_id ?? "").trim();
  const studentKey = (params.student_key ?? "").trim();
  const initialSearch = (params.q ?? "").trim() || studentKey;

  return (
    <section>
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link href="/transactions" className="text-decoration-none">Transactions</Link></li>
          <li className="breadcrumb-item active">Return Book</li>
        </ol>
      </nav>

      <div className="row justify-content-center">
        <div className="col-md-10">
          <div className="card shadow">
            <div className="card-header bg-warning d-flex justify-content-between align-items-center">
              <h5 className="mb-0"><i className="bi bi-box-arrow-in-left me-2"></i>Return Book</h5>
              <Link href="/transactions/scan" className="btn btn-outline-dark btn-sm">
                <i className="bi bi-qr-code-scan me-1"></i>Scan Return QR
              </Link>
            </div>
            <div className="card-body">
              <ReturnBookForm
                preselectedTransactionId={preselectedTransactionId}
                initialSearch={initialSearch}
                studentKey={studentKey}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

