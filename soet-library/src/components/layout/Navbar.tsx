"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import NotificationBell from "@/components/notifications/NotificationBell";
import { supabase } from "@/lib/supabase/client";
import type { User } from "@/types";

const semesterInfo = (() => {
  const month = new Date().getMonth() + 1;
  const isEvenTerm = month >= 2 && month <= 7;
  return {
    periodShort: isEvenTerm ? "Feb-July" : "Aug-Jan",
    badgeClass: isEvenTerm ? "bg-success" : "bg-primary",
    fullDisplay: isEvenTerm ? "Even Semester (Feb-July)" : "Odd Semester (Aug-Jan)",
  };
})();

type NavbarProps = {
  user: User | null;
};

export default function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Close mobile menu — called on every nav-link click
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);

  const isStaff = useMemo(
    () => {
      if (!user) return false;
      if (user.role === "faculty") return user.faculty_privileges_enabled ?? true;
      return user.role === "admin" || user.role === "librarian";
    },
    [user],
  );

  const isAdmin = user?.role === "admin";

  if (!user) {
    return null;
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  // Active nav-link style: always white text + subtle white-10% background
  // Bootstrap data-bs-theme="dark" overrides .active with a near-black color —
  // we override that back to white here.
  const activeLinkStyle: React.CSSProperties = {
    color: "#ffffff",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: "6px",
  };

  const navLinkClass = (href: string) =>
    `nav-link${isActive(href) ? " active" : ""}`;

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/auth/login";
  };

  return (
    <>
      {/* Inline override: force .active nav-links to white on this dark navbar */}
      <style>{`
        nav.soet-navbar .nav-link.active,
        nav.soet-navbar .nav-link:focus-visible {
          color: #ffffff !important;
        }
        nav.soet-navbar .nav-link:hover {
          color: rgba(255,255,255,0.85) !important;
        }
        /* Force all dropdowns inside the dark navbar to be white/light */
        nav.soet-navbar .dropdown-menu {
          background-color: #ffffff !important;
          color: #212529 !important;
          border: 1px solid rgba(0,0,0,.15) !important;
        }
        nav.soet-navbar .dropdown-menu .dropdown-item {
          color: #212529 !important;
          background-color: transparent !important;
        }
        nav.soet-navbar .dropdown-menu .dropdown-item:hover,
        nav.soet-navbar .dropdown-menu .dropdown-item:focus {
          color: #1a365d !important;
          background-color: #e9ecef !important;
        }
        nav.soet-navbar .dropdown-menu h6,
        nav.soet-navbar .dropdown-menu p,
        nav.soet-navbar .dropdown-menu small,
        nav.soet-navbar .dropdown-menu span,
        nav.soet-navbar .dropdown-menu div {
          color: #212529 !important;
        }
        nav.soet-navbar .dropdown-menu .text-muted {
          color: #6c757d !important;
        }
        nav.soet-navbar .dropdown-menu .text-danger {
          color: #dc3545 !important;
        }
        nav.soet-navbar .dropdown-menu button.dropdown-item {
          background-color: transparent !important;
          color: #212529 !important;
        }
        nav.soet-navbar .dropdown-menu button.dropdown-item:hover {
          background-color: #e9ecef !important;
        }
        nav.soet-navbar .dropdown-menu .border-bottom {
          border-color: #dee2e6 !important;
        }
        nav.soet-navbar .dropdown-menu .border-top {
          border-color: #dee2e6 !important;
        }
      `}</style>

      <nav
        className="navbar navbar-expand-lg sticky-top soet-navbar"
        data-bs-theme="dark"
        style={{ backgroundColor: "#1a365d" }}
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="container">
          <Link className="navbar-brand d-flex align-items-center" href="/dashboard" onClick={closeMenu}>
            <i className="bi bi-book me-2" aria-hidden="true" />
            <span>SOET Library</span>
          </Link>

          <button
            className="navbar-toggler border-0 shadow-none"
            type="button"
            aria-controls="soetNavbar"
            aria-expanded={isMenuOpen}
            aria-label="Toggle navigation"
            onClick={() => setIsMenuOpen((prev) => !prev)}
          >
            <span className="navbar-toggler-icon" />
          </button>

          <div className={`collapse navbar-collapse${isMenuOpen ? " show" : ""}`} id="soetNavbar">
            <ul className="navbar-nav me-auto mb-2 mb-lg-0">
              <li className="nav-item">
                <Link
                  className={navLinkClass("/dashboard")}
                  style={isActive("/dashboard") ? activeLinkStyle : undefined}
                  href="/dashboard"
                  onClick={closeMenu}
                >
                  <i className="bi bi-speedometer2 me-1" aria-hidden="true" />
                  Dashboard
                </Link>
              </li>
              <li className="nav-item">
                <Link
                  className={navLinkClass("/books")}
                  style={isActive("/books") ? activeLinkStyle : undefined}
                  href="/books"
                  onClick={closeMenu}
                >
                  <i className="bi bi-book me-1" aria-hidden="true" />
                  Catalog
                </Link>
              </li>

              {isStaff ? (
                <>
                  {/* Transactions dropdown */}
                  <li className="nav-item dropdown">
                    <a
                      className={`nav-link dropdown-toggle${isActive("/transactions") ? " active" : ""}`}
                      style={isActive("/transactions") ? activeLinkStyle : undefined}
                      href="#"
                      role="button"
                      data-bs-toggle="dropdown"
                      aria-expanded="false"
                      suppressHydrationWarning
                    >
                      <i className="bi bi-arrow-left-right me-1" aria-hidden="true" />
                      Transactions
                    </a>
                    <ul className="dropdown-menu" data-bs-theme="light" suppressHydrationWarning>
                      <li>
                        <Link className="dropdown-item" href="/transactions/issue" onClick={closeMenu}>
                          <i className="bi bi-box-arrow-right me-2" aria-hidden="true" />
                          Issue Book
                        </Link>
                      </li>
                      <li>
                        <Link className="dropdown-item" href="/transactions/return" onClick={closeMenu}>
                          <i className="bi bi-box-arrow-in-left me-2" aria-hidden="true" />
                          Return Book
                        </Link>
                      </li>
                      <li>
                        <Link className="dropdown-item" href="/transactions/scan" onClick={closeMenu}>
                          <i className="bi bi-qr-code-scan me-2" aria-hidden="true" />
                          Scan QR Code
                        </Link>
                      </li>
                      <li><hr className="dropdown-divider" /></li>
                      <li>
                        <Link className="dropdown-item" href="/transactions" onClick={closeMenu}>
                          <i className="bi bi-list me-2" aria-hidden="true" />
                          All Transactions
                        </Link>
                      </li>
                      <li>
                        <Link className="dropdown-item" href="/transactions/overdue" onClick={closeMenu}>
                          <i className="bi bi-exclamation-triangle me-2" aria-hidden="true" />
                          Overdue Books
                        </Link>
                      </li>
                    </ul>
                  </li>

                  {/* Reports dropdown */}
                  <li className="nav-item dropdown">
                    <a
                      className={`nav-link dropdown-toggle${isActive("/reports") ? " active" : ""}`}
                      style={isActive("/reports") ? activeLinkStyle : undefined}
                      href="#"
                      role="button"
                      data-bs-toggle="dropdown"
                      aria-expanded="false"
                      suppressHydrationWarning
                    >
                      <i className="bi bi-file-earmark-text me-1" aria-hidden="true" />
                      Reports
                    </a>
                    <ul className="dropdown-menu" data-bs-theme="light" suppressHydrationWarning>
                      <li><Link className="dropdown-item" href="/reports/issued" onClick={closeMenu}>Issued Books</Link></li>
                      <li><Link className="dropdown-item" href="/reports/overdue" onClick={closeMenu}>Overdue Books</Link></li>
                      <li><Link className="dropdown-item" href="/reports/inventory" onClick={closeMenu}>Inventory</Link></li>
                      <li><Link className="dropdown-item" href="/reports/user-activity" onClick={closeMenu}>User Activity</Link></li>
                      {isAdmin && (
                        <>
                          <li><hr className="dropdown-divider" /></li>
                          <li><Link className="dropdown-item" href="/reports/activity-logs" onClick={closeMenu}>Activity Logs</Link></li>
                        </>
                      )}
                    </ul>
                  </li>

                  <li className="nav-item">
                    <Link
                      className={navLinkClass("/users")}
                      style={isActive("/users") ? activeLinkStyle : undefined}
                      href="/users"
                      onClick={closeMenu}
                    >
                      <i className="bi bi-people me-1" aria-hidden="true" />
                      Users
                    </Link>
                  </li>
                  <li className="nav-item">
                    <Link
                      className={navLinkClass("/settings")}
                      style={isActive("/settings") ? activeLinkStyle : undefined}
                      href="/settings"
                      onClick={closeMenu}
                    >
                      <i className="bi bi-gear me-1" aria-hidden="true" />
                      Settings
                    </Link>
                  </li>
                </>
              ) : null}

              {user.role === "student" || user.role === "user" ? (
                <>
                  <li className="nav-item">
                    <Link
                      className={navLinkClass("/my-books")}
                      style={isActive("/my-books") ? activeLinkStyle : undefined}
                      href="/my-books"
                      onClick={closeMenu}
                    >
                      <i className="bi bi-journal-bookmark me-1" aria-hidden="true" />
                      My Books
                    </Link>
                  </li>
                  <li className="nav-item">
                    <Link
                      className={navLinkClass("/transactions/scan")}
                      style={isActive("/transactions/scan") ? activeLinkStyle : undefined}
                      href="/transactions/scan"
                      onClick={closeMenu}
                    >
                      <i className="bi bi-qr-code-scan me-1" aria-hidden="true" />
                      Scan QR
                    </Link>
                  </li>
                </>
              ) : null}
            </ul>

            <ul className="navbar-nav ms-auto align-items-lg-center">
              {isStaff ? (
                <li className="nav-item me-2">
                  <span
                    className="nav-link px-2 py-1"
                    style={{ fontSize: "0.85rem" }}
                    title={semesterInfo.fullDisplay}
                  >
                    <span className={`badge ${semesterInfo.badgeClass}`}>
                      <i className="bi bi-calendar3" aria-hidden="true" /> {semesterInfo.periodShort}
                    </span>
                  </span>
                </li>
              ) : null}

              <NotificationBell user={user} />

              {/* User dropdown */}
              <li className="nav-item dropdown">
                <a className="nav-link dropdown-toggle px-3 d-flex align-items-center" href="#" data-bs-toggle="dropdown" suppressHydrationWarning>
                  <span className="bg-white text-primary rounded-circle d-inline-flex align-items-center justify-content-center me-2" style={{ width: 32, height: 32 }}>
                    <i className="bi bi-person-fill" aria-hidden="true" />
                  </span>
                  <span>{user.name || (user.email ? user.email.split("@")[0] : "User")}</span>
                </a>
                <ul className="dropdown-menu dropdown-menu-end" data-bs-theme="light">
                  <li className="px-3 py-2 border-bottom">
                    <strong>{user.name || "User"}</strong>
                    <br /><small className="text-muted">{user.email || "No email"}</small>
                  </li>
                  <li>
                    <Link className="dropdown-item py-2" href="/auth/profile" onClick={closeMenu}>
                      <i className="bi bi-person me-2" aria-hidden="true" />
                      My Profile
                    </Link>
                  </li>
                  <li><hr className="dropdown-divider" /></li>
                  <li>
                    <button type="button" className="dropdown-item py-2 text-danger" onClick={handleLogout}>
                      <i className="bi bi-box-arrow-right me-2" aria-hidden="true" />
                      Logout
                    </button>
                  </li>
                </ul>
              </li>
            </ul>
          </div>
        </div>
      </nav>
    </>
  );
}
