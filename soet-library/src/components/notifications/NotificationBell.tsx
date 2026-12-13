"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Notification, User } from "@/types";

type NotificationBellProps = {
  user: User;
};

function getNotificationIcon(type: Notification["type"]) {
  if (type === "overdue_reminder") return "bi-exclamation-triangle text-danger";
  if (type === "due_soon_reminder") return "bi-clock text-warning";
  if (type === "book_issued") return "bi-box-arrow-right text-primary";
  if (type === "book_returned") return "bi-box-arrow-in-left text-success";
  if (type === "custom") return "bi-megaphone text-info";
  return "bi-bell text-secondary";
}

function timeAgo(value: string) {
  const now = Date.now();
  const then = new Date(value).getTime();
  const diffMinutes = Math.max(1, Math.floor((now - then) / 60000));

  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export default function NotificationBell({ user }: NotificationBellProps) {
  const [items, setItems] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const canQuerySupabase = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL
    && !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("dummy.supabase.co"),
  );

  const unreadCount = useMemo(() => items.filter((item) => !item.is_read).length, [items]);
  const canSend = user.role === "admin" || user.role === "librarian" || (user.role === "faculty" && (user.faculty_privileges_enabled ?? true));

  useEffect(() => {
    if (!canQuerySupabase) return () => undefined;
    let active = true;

    const loadNotifications = async () => {
      try {
        const { data, error } = await supabase
          .from("notifications")
          .select("id, user_id, title, message, type, is_read, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(20);

        if (!active || error) {
          if (error) {
            console.warn("Failed to load notifications:", error.message);
          }
          return;
        }

        setItems((data ?? []) as Notification[]);
      } catch (error) {
        if (active) {
          console.warn("Failed to load notifications:", error);
        }
      }
    };

    void loadNotifications();
    const timer = setInterval(() => {
      void loadNotifications();
    }, 60000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [canQuerySupabase, user.id]);

  const handleMarkRead = async (notificationId: string) => {
    if (!canQuerySupabase) return;
    setItems((prev) => prev.map((item) => (item.id === notificationId ? { ...item, is_read: true } : item)));

    await supabase.from("notifications").update({ is_read: true }).eq("id", notificationId);
  };

  return (
    <li className={`nav-item dropdown${isOpen ? " show" : ""}`}>
      <button
        type="button"
        className="btn nav-link position-relative"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <i className="bi bi-bell" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
            {unreadCount}
          </span>
        ) : null}
      </button>
      <div className={`dropdown-menu dropdown-menu-end p-0 notification-dropdown${isOpen ? " show" : ""}`} data-bs-theme="light" style={{ width: 360 }}>
        <div className="d-flex justify-content-between align-items-center p-3 border-bottom">
          <h6 className="mb-0">Notifications</h6>
          <Link href="/notifications" className="small text-decoration-none">View All</Link>
        </div>
        <div style={{ maxHeight: 400, overflowY: "auto" }}>
          {items.length === 0 ? (
            <div className="p-3 text-muted small">No notifications found.</div>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`dropdown-item notification-item border-bottom${item.is_read ? "" : " unread"}`}
                onClick={() => handleMarkRead(item.id)}
              >
                <div className="d-flex align-items-start">
                  <i className={`bi ${getNotificationIcon(item.type)} me-2 mt-1`} aria-hidden="true" />
                  <div className="flex-grow-1 text-start">
                    <div className={item.is_read ? "" : "fw-bold"}>{item.title}</div>
                    <div className="small text-muted text-truncate">{item.message}</div>
                    <div className="small text-muted">{timeAgo(item.created_at)}</div>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
        {canSend ? (
          <div className="p-2 border-top">
            <Link href="/notifications" className="btn btn-sm btn-outline-primary w-100">
              Send Notifications
            </Link>
          </div>
        ) : null}
      </div>
    </li>
  );
}
