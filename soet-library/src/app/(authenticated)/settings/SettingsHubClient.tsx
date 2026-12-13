"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";

type SettingsCard = {
  title: string;
  description: string;
  icon: string;
  href?: string;
  gradient: string;
  cta?: string;
  subtitle?: string;
  darkText?: boolean;
};

const studentCards: SettingsCard[] = [
  {
    title: "Student Master Data",
    description: "Upload and manage verified student data for registration.",
    icon: "bi-database-fill",
    href: "/settings/students",
    gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    cta: "Manage",
  },
  {
    title: "Branches / Departments",
    description: "Manage CSE, ECE, MECH, and other branches.",
    icon: "bi-building",
    href: "/settings/branches",
    gradient: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
    cta: "Manage",
  },
  {
    title: "Batches / Years",
    description: "Manage 2023-2027, 2024-2028, etc.",
    icon: "bi-calendar-range",
    href: "/settings/batches",
    gradient: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
    cta: "Manage",
  },
  {
    title: "Quick Upload",
    description: "Upload student data from PDF, Excel, or CSV file.",
    icon: "bi-upload",
    href: "/settings/students/upload",
    gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
    cta: "Upload Student Data",
  },
  {
    title: "Semester Period",
    description: "Even Semester (Feb-July)",
    subtitle: "Active: Sem 2, 4, 6, 8\nEVEN\nAuto uses system date. Manual override affects all semester calculations.",
    icon: "bi-calendar3",
    gradient: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
    darkText: true,
  },
];


export default function SettingsHubClient() {
  const [activeTab, setActiveTab] = useState<"students" | "books" | "users">("students");
  const [semesterType, setSemesterType] = useState<"odd" | "even" | "auto">("auto");
  const [activeSemesters, setActiveSemesters] = useState<number[]>([]);
  const [userRole, setUserRole] = useState<string | null>(null);
  const semesterLabel = useMemo(() => {
    if (semesterType === "odd") return "Odd Semester (Aug-Jan)";
    if (semesterType === "even") return "Even Semester (Feb-July)";
    return "Auto Semester";
  }, [semesterType]);
  const isAdmin = userRole === "admin";

  useEffect(() => {
    const loadSemesterInfo = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return;

      if (!userRole) {
        const { data: profile } = await supabase.from("users").select("role").eq("id", session.user.id).maybeSingle();
        const role = String(profile?.role ?? session.user.user_metadata?.role ?? "").toLowerCase();
        if (role) {
          setUserRole(role);
        }
      }

      try {
        const response = await fetch("/api/settings/students?per_page=1", {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const payload = (await response.json()) as { filters?: { semester_type?: "odd" | "even"; active_semesters?: number[] } };
        if (!response.ok) return;
        if (payload.filters?.semester_type) {
          setSemesterType(payload.filters.semester_type);
        }
        setActiveSemesters(payload.filters?.active_semesters ?? []);
      } catch {
        // silent
      }
    };

    void loadSemesterInfo();
  }, [userRole]);

  const changeSemesterPeriod = async (period: "auto" | "odd" | "even") => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) {
      toast.error("Session expired. Please login again.");
      return;
    }

    try {
      const response = await fetch("/api/settings/students/actions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ action: "change_semester_period", period }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to update semester period.");
      }
      setSemesterType(period === "auto" ? (semesterType === "odd" || semesterType === "even" ? semesterType : "auto") : period);
      toast.success("Semester period updated.");
      if (period === "auto") {
        setSemesterType("auto");
      } else {
        setSemesterType(period);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update semester period.");
    }
  };

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2><i className="bi bi-gear"></i> Settings</h2>
      </div>

      <ul className="nav nav-tabs nav-fill mb-4" role="tablist">
        <li className="nav-item" role="presentation">
          <button
            className={`nav-link ${activeTab === "students" ? "active" : ""}`}
            type="button"
            role="tab"
            onClick={() => setActiveTab("students")}
          >
            <i className="bi bi-mortarboard-fill text-primary"></i> Students
          </button>
        </li>
        <li className="nav-item" role="presentation">
          <button
            className={`nav-link ${activeTab === "books" ? "active" : ""}`}
            type="button"
            role="tab"
            onClick={() => setActiveTab("books")}
          >
            <i className="bi bi-book-fill text-success"></i> Books
          </button>
        </li>
        <li className="nav-item" role="presentation">
          <button
            className={`nav-link ${activeTab === "users" ? "active" : ""}`}
            type="button"
            role="tab"
            onClick={() => setActiveTab("users")}
          >
            <i className="bi bi-people-fill text-info"></i> Users
          </button>
        </li>
      </ul>

      {activeTab === "students" ? (
        <>
          <div className="row g-4">
            {studentCards.slice(0, 3).map((item) => (
              <div className="col-md-6 col-lg-4" key={item.href + item.title}>
                <Link href={item.href ?? "#"} className="text-decoration-none">
                  <div className="card h-100 shadow-sm border-0 stat-card" style={{ background: item.gradient }}>
                    <div className={`card-body text-center ${item.darkText ? "text-dark" : "text-white"}`}>
                      <i className={`bi ${item.icon}`} style={{ fontSize: "2.5rem" }}></i>
                      <h5 className="card-title mt-3">{item.title}</h5>
                      <p className="card-text small opacity-75">{item.description}</p>
                      <span className="btn btn-light btn-sm">{item.cta}</span>
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>

          <div className="row g-4 mt-2">
            <div className="col-md-6">
              <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)" }}>
                <div className="card-body text-white">
                  <h5><i className="bi bi-upload" aria-hidden="true" /> Quick Upload</h5>
                  <p className="small opacity-75">Upload student data from PDF, Excel, or CSV file.</p>
                  <Link href="/settings/students/upload" className="btn btn-light">
                    <i className="bi bi-file-earmark-arrow-up" aria-hidden="true" /> Upload Student Data
                  </Link>
                </div>
              </div>
            </div>

            <div className="col-md-6">
              <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)" }}>
                <div className="card-body text-dark">
                  <h5><i className="bi bi-calendar3" aria-hidden="true" /> Semester Period</h5>
                  <div className="bg-white rounded p-3 mb-3">
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <strong className={semesterType === "odd" ? "text-primary" : semesterType === "even" ? "text-success" : "text-muted"}>
                          {semesterLabel}
                        </strong>
                        <br />
                        <small className="text-muted">Active: Sem {activeSemesters.length ? activeSemesters.map((s) => s).join(", ") : "-"}</small>
                      </div>
                      <span className={`badge ${semesterType === "odd" ? "bg-primary" : semesterType === "even" ? "bg-success" : "bg-secondary"} fs-6`}>
                        {semesterType.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="d-flex gap-2 flex-wrap">
                    <button type="button" className={`btn btn-sm btn-outline-dark ${semesterType === "auto" ? "active" : ""}`} onClick={() => void changeSemesterPeriod("auto")}>
                      <i className="bi bi-clock-history" aria-hidden="true" /> Auto
                    </button>
                    <button type="button" className={`btn btn-sm btn-primary ${semesterType === "odd" ? "active" : ""}`} onClick={() => void changeSemesterPeriod("odd")}>
                      Odd (1,3,5,7)
                    </button>
                    <button type="button" className={`btn btn-sm btn-success ${semesterType === "even" ? "active" : ""}`} onClick={() => void changeSemesterPeriod("even")}>
                      Even (2,4,6,8)
                    </button>
                  </div>
                  <p className="small mt-2 mb-0 text-muted">
                    <i className="bi bi-info-circle" aria-hidden="true" /> Auto uses system date. Manual override affects all semester calculations.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : null}
      {activeTab === "books" ? (
        <>
          <div className="row g-4">
            <div className="col-md-4">
              <Link href="/books/add" className="text-decoration-none">
                <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" }}>
                  <div className="card-body text-center text-white">
                    <i className="bi bi-plus-circle-fill" style={{ fontSize: "2.5rem" }}></i>
                    <h5 className="card-title mt-3">Add New Book</h5>
                    <p className="card-text small opacity-75">Add a new book to the library catalog.</p>
                    <span className="btn btn-light">
                      <i className="bi bi-plus" aria-hidden="true" /> Add Book
                    </span>
                  </div>
                </div>
              </Link>
            </div>

            <div className="col-md-4">
              <Link href="/settings/categories" className="text-decoration-none">
                <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)" }}>
                  <div className="card-body text-center text-white">
                    <i className="bi bi-tags-fill" style={{ fontSize: "2.5rem" }}></i>
                    <h5 className="card-title mt-3">Book Categories</h5>
                    <p className="card-text small opacity-75">Manage categories for organization.</p>
                    <span className="btn btn-light">
                      <i className="bi bi-list" aria-hidden="true" /> Manage
                    </span>
                  </div>
                </div>
              </Link>
            </div>

            <div className="col-md-4">
              <Link href="/settings/delete-book" className="text-decoration-none">
                <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #eb3349 0%, #f45c43 100%)" }}>
                  <div className="card-body text-center text-white">
                    <i className="bi bi-trash-fill" style={{ fontSize: "2.5rem" }}></i>
                    <h5 className="card-title mt-3">Delete a Book</h5>
                    <p className="card-text small opacity-75">Search and remove books from catalog.</p>
                    <span className="btn btn-light">
                      <i className="bi bi-trash" aria-hidden="true" /> Delete Book
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          </div>

          <div className="row g-4 mt-2">
            <div className="col-md-6">
              <Link href="/books" className="text-decoration-none">
                <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)" }}>
                  <div className="card-body text-white">
                    <h5><i className="bi bi-collection" aria-hidden="true" /> View Catalog</h5>
                    <p className="small opacity-75">Browse all books in the library catalog.</p>
                    <span className="btn btn-light">
                      <i className="bi bi-eye" aria-hidden="true" /> View All Books
                    </span>
                  </div>
                </div>
              </Link>
            </div>

            <div className="col-md-6">
              <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)" }}>
                <div className="card-body text-dark">
                  <h5><i className="bi bi-box-arrow-right" aria-hidden="true" /> Issue / Return Books</h5>
                  <p className="small">Issue books to students or process returns.</p>
                  <Link href="/transactions/issue" className="btn btn-dark me-2">
                    <i className="bi bi-box-arrow-right" aria-hidden="true" /> Issue
                  </Link>
                  <Link href="/transactions/return" className="btn btn-outline-dark">
                    <i className="bi bi-box-arrow-in-left" aria-hidden="true" /> Return
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : null}
      {activeTab === "users" ? (
        <>
          <div className="row g-4">
            <div className="col-md-4">
              <Link href="/users" className="text-decoration-none">
                <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" }}>
                  <div className="card-body text-center text-white">
                    <i className="bi bi-people-fill" style={{ fontSize: "2.5rem" }}></i>
                    <h5 className="card-title mt-3">Manage Users</h5>
                    <p className="card-text small opacity-75">View, edit, and manage all registered users.</p>
                    <span className="btn btn-light">
                      <i className="bi bi-people" aria-hidden="true" /> View Users
                    </span>
                  </div>
                </div>
              </Link>
            </div>

            <div className="col-md-4">
              <Link href="/auth/register" className="text-decoration-none">
                <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)" }}>
                  <div className="card-body text-center text-white">
                    <i className="bi bi-person-plus-fill" style={{ fontSize: "2.5rem" }}></i>
                    <h5 className="card-title mt-3">Add New User</h5>
                    <p className="card-text small opacity-75">Register a new student or staff member.</p>
                    <span className="btn btn-light">
                      <i className="bi bi-plus" aria-hidden="true" /> Add User
                    </span>
                  </div>
                </div>
              </Link>
            </div>

            <div className="col-md-4">
              <Link href="/settings/librarian-requests" className="text-decoration-none">
                <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)" }}>
                  <div className="card-body text-center text-white">
                    <i className="bi bi-person-badge-fill" style={{ fontSize: "2.5rem" }}></i>
                    <h5 className="card-title mt-3">Librarian Requests</h5>
                    <p className="card-text small opacity-75">Review and approve librarian applications.</p>
                    <span className="btn btn-light">
                      <i className="bi bi-check-circle" aria-hidden="true" /> Review
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          </div>

          <div className="row g-4 mt-2">
            <div className="col-md-4">
              <Link href="/settings/faculty-requests" className="text-decoration-none">
                <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #36d1dc 0%, #5b86e5 100%)" }}>
                  <div className="card-body text-center text-white">
                    <i className="bi bi-mortarboard-fill" style={{ fontSize: "2.5rem" }}></i>
                    <h5 className="card-title mt-3">Faculty Requests</h5>
                    <p className="card-text small opacity-75">Review and approve faculty applications.</p>
                    <span className="btn btn-light">
                      <i className="bi bi-check-circle" aria-hidden="true" /> Review
                    </span>
                  </div>
                </div>
              </Link>
            </div>

            {isAdmin ? (
              <div className="col-md-4">
                <Link href="/settings/faculty-privileges" className="text-decoration-none">
                  <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #f7971e 0%, #ffd200 100%)" }}>
                    <div className="card-body text-center text-dark">
                      <i className="bi bi-lightning-charge-fill" style={{ fontSize: "2.5rem" }}></i>
                      <h5 className="card-title mt-3">Faculty Privileges</h5>
                      <p className="card-text small opacity-75">Enable/disable faculty powers.</p>
                      <span className="btn btn-dark">
                        <i className="bi bi-toggle-on" aria-hidden="true" /> Manage
                      </span>
                    </div>
                  </div>
                </Link>
              </div>
            ) : null}

            {isAdmin ? (
              <div className="col-md-4">
                <Link href="/settings/access-requests" className="text-decoration-none">
                  <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #373b44 0%, #4286f4 100%)" }}>
                    <div className="card-body text-center text-white">
                      <i className="bi bi-sliders" style={{ fontSize: "2.5rem" }}></i>
                      <h5 className="card-title mt-3">Access Request Settings</h5>
                      <p className="card-text small opacity-75">Enable/disable request access on login page.</p>
                      <span className="btn btn-light">
                        <i className="bi bi-gear" aria-hidden="true" /> Configure
                      </span>
                    </div>
                  </div>
                </Link>
              </div>
            ) : null}

            {isAdmin ? (
              <div className="col-md-6">
                <Link href="/reports/activity-logs" className="text-decoration-none">
                  <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)" }}>
                    <div className="card-body text-white">
                      <h5><i className="bi bi-clock-history" aria-hidden="true" /> Activity Logs</h5>
                      <p className="small opacity-75">View all user activity and system events.</p>
                      <span className="btn btn-light">
                        <i className="bi bi-list-ul" aria-hidden="true" /> View Logs
                      </span>
                    </div>
                  </div>
                </Link>
              </div>
            ) : null}

            <div className="col-md-6">
              <Link href="/settings/send-notifications" className="text-decoration-none">
                <div className="card h-100 shadow-sm border-0" style={{ background: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)" }}>
                  <div className="card-body text-dark">
                    <h5><i className="bi bi-bell" aria-hidden="true" /> Send Notifications</h5>
                    <p className="small">Send notifications to students about overdue books, etc.</p>
                    <span className="btn btn-dark">
                      <i className="bi bi-send" aria-hidden="true" /> Send Notification
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}
