import Link from "next/link";
import { requireStaffUser } from "@/lib/auth/require-staff";

const reportCards = [
  { title: "Issued Books Report", href: "/reports/issued", icon: "bi-book", description: "View all currently issued books", btnClass: "btn-primary" },
  { title: "Overdue Books Report", href: "/reports/overdue", icon: "bi-exclamation-triangle", description: "Track overdue books and fines", btnClass: "btn-danger" },
  { title: "Inventory Report", href: "/reports/inventory", icon: "bi-boxes", description: "Complete book inventory status", btnClass: "btn-success" },
  { title: "User Activity Report", href: "/reports/user-activity", icon: "bi-people", description: "User borrowing statistics", btnClass: "btn-info" },
  { title: "Transaction History", href: "/reports/history", icon: "bi-clock-history", description: "Complete transaction records", btnClass: "btn-warning" },
  { title: "Activity Logs", href: "/reports/activity-logs", icon: "bi-journal-text", description: "System activity audit trail", btnClass: "btn-secondary" },
];

export default async function ReportsDashboardPage() {
  await requireStaffUser();

  return (
    <section>
      <h1 className="h3 mb-3"><i className="bi bi-file-earmark-text me-2" aria-hidden="true" />Reports Dashboard</h1>
      <div className="row g-3">
        {reportCards.map((report) => (
          <div className="col-sm-6 col-lg-4" key={report.href}>
            <Link href={report.href} className="text-decoration-none">
              <div className="card shadow h-100 stat-card">
                <div className="card-body text-center">
                  <i className={`bi ${report.icon} display-5 text-primary`} aria-hidden="true" />
                  <h5 className="mt-3 mb-2 text-dark">{report.title}</h5>
                  <p className="text-muted mb-3">{report.description}</p>
                  <div className={`btn ${report.btnClass} btn-sm`}>
                    <i className="bi bi-eye me-1" /> View Report
                  </div>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      <hr className="my-4" />

      <h4><i className="bi bi-download me-2" />Export Reports</h4>
      <div className="row mt-3">
        <div className="col-md-4 mb-2">
          <Link href="/reports/issued" className="btn btn-outline-primary w-100"><i className="bi bi-file-earmark-excel me-2" />Export Issued Books</Link>
        </div>
        <div className="col-md-4 mb-2">
          <Link href="/reports/overdue" className="btn btn-outline-danger w-100"><i className="bi bi-file-earmark-excel me-2" />Export Overdue Books</Link>
        </div>
        <div className="col-md-4 mb-2">
          <Link href="/reports/inventory" className="btn btn-outline-success w-100"><i className="bi bi-file-earmark-excel me-2" />Export Inventory</Link>
        </div>
      </div>
    </section>
  );
}
