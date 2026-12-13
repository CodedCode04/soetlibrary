"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase/client";

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
  is_auto?: boolean;
};

type StudentUser = {
  id: string;
  name: string | null;
  email: string | null;
  roll_number: string | null;
  branch: string | null;
};

type DueUser = {
  id: string;
  name: string;
  email: string;
  roll_number: string;
  branch: string;
  book_title: string;
  days: number;
};

type NotificationsClientProps = {
  canSend: boolean;
};

function getNotificationIcon(type: string) {
  if (type === "overdue_reminder") return "bi-exclamation-triangle-fill text-danger";
  if (type === "due_soon_reminder") return "bi-clock-fill text-warning";
  if (type === "book_issued") return "bi-book-fill text-success";
  if (type === "book_returned") return "bi-check-circle-fill text-success";
  return "bi-bell-fill text-primary";
}

function toLocalDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toLocaleString();
}

export default function NotificationsClient({ canSend }: NotificationsClientProps) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [allStudents, setAllStudents] = useState<StudentUser[]>([]);
  const [overdueUsers, setOverdueUsers] = useState<DueUser[]>([]);
  const [dueSoonUsers, setDueSoonUsers] = useState<DueUser[]>([]);

  const [customTitle, setCustomTitle] = useState("");
  const [customMessage, setCustomMessage] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [allStudentsChecked, setAllStudentsChecked] = useState(false);

  const unreadCount = useMemo(() => items.filter((item) => !item.is_read).length, [items]);

  const getToken = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  }, []);

  const loadNotifications = useCallback(async () => {
    const token = await getToken();
    if (!token) {
      setError("Session expired. Please sign in again.");
      setLoading(false);
      return;
    }

    const response = await fetch("/api/notifications?limit=100", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const payload = (await response.json()) as { notifications?: NotificationItem[]; error?: string };

    if (!response.ok) {
      setError(payload.error || "Failed to load notifications.");
      setLoading(false);
      return;
    }

    setItems(payload.notifications ?? []);
    setLoading(false);
  }, [getToken]);

  const loadSendContext = useCallback(async () => {
    if (!canSend) return;

    const token = await getToken();
    if (!token) return;

    const response = await fetch("/api/notifications/send-context", {
      headers: { Authorization: `Bearer ${token}` },
    });

    const payload = (await response.json()) as {
      overdue_users?: DueUser[];
      due_soon_users?: DueUser[];
      all_students?: StudentUser[];
    };

    if (!response.ok) return;

    setOverdueUsers(payload.overdue_users ?? []);
    setDueSoonUsers(payload.due_soon_users ?? []);
    setAllStudents(payload.all_students ?? []);
  }, [canSend, getToken]);

  useEffect(() => {
    const kickoff = window.setTimeout(() => {
      void loadNotifications();
      void loadSendContext();
    }, 0);

    return () => {
      window.clearTimeout(kickoff);
    };
  }, [loadNotifications, loadSendContext]);

  const markAsRead = useCallback(async (id: string) => {
    const token = await getToken();
    if (!token) return;

    setBusyId(id);
    const response = await fetch(`/api/notifications/${id}/read`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    setBusyId(null);
    if (!response.ok) {
      setError("Failed to mark notification as read.");
      return;
    }

    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, is_read: true } : item)));
  }, [getToken]);

  const deleteNotification = useCallback(async (id: string) => {
    const confirmed = window.confirm("Delete this notification?");
    if (!confirmed) return;

    const token = await getToken();
    if (!token) return;

    setBusyId(id);
    const response = await fetch(`/api/notifications/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    setBusyId(null);
    if (!response.ok) {
      setError("Failed to delete notification.");
      return;
    }

    setItems((prev) => prev.filter((item) => item.id !== id));
  }, [getToken]);

  const markAllRead = useCallback(async () => {
    const token = await getToken();
    if (!token) return;

    const response = await fetch("/api/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: "mark_all_read" }),
    });

    if (!response.ok) {
      setError("Failed to mark all notifications as read.");
      return;
    }

    setItems((prev) => prev.map((item) => ({ ...item, is_read: true })));
  }, [getToken]);

  const sendNotification = useCallback(async (
    notificationType: "overdue_reminder" | "due_soon_reminder" | "custom",
    userIds: string[],
    customMessageValue = "",
    customTitleValue = "",
  ) => {
    const token = await getToken();
    if (!token) return;

    setMessage(null);
    setError(null);

    const response = await fetch("/api/notifications/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        notification_type: notificationType,
        user_ids: userIds,
        custom_message: customMessageValue,
        custom_title: customTitleValue,
      }),
    });

    const payload = (await response.json()) as { success?: boolean; sent_count?: number; error?: string };
    if (!response.ok || !payload.success) {
      setError(payload.error || "Failed to send notifications.");
      return;
    }

    setMessage(`Successfully sent ${payload.sent_count ?? 0} notification(s).`);
    void loadNotifications();
    void loadSendContext();
  }, [getToken, loadNotifications, loadSendContext]);

  const runAutoReminders = useCallback(async () => {
    const confirmed = window.confirm("This will send automatic reminders to students with overdue or due-soon books. Continue?");
    if (!confirmed) return;

    const token = await getToken();
    if (!token) return;

    const response = await fetch("/api/notifications/send-auto-reminders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const payload = (await response.json()) as {
      success?: boolean;
      overdue_notifications?: number;
      due_soon_notifications?: number;
      error?: string;
    };

    if (!response.ok || !payload.success) {
      setError(payload.error || "Failed to run auto reminders.");
      return;
    }

    setMessage(`Auto reminders sent. Overdue: ${payload.overdue_notifications ?? 0}, Due soon: ${payload.due_soon_notifications ?? 0}.`);
    void loadNotifications();
    void loadSendContext();
  }, [getToken, loadNotifications, loadSendContext]);

  const handleCustomSend = useCallback(async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const recipients = allStudentsChecked ? ["all_students"] : selectedUserIds;
    if (!recipients.length) {
      setError("Please select at least one recipient.");
      return;
    }

    if (!customMessage.trim()) {
      setError("Please provide a message.");
      return;
    }

    await sendNotification("custom", recipients, customMessage.trim(), customTitle.trim() || "Library Notification");

    setCustomTitle("");
    setCustomMessage("");
    setSelectedUserIds([]);
    setAllStudentsChecked(false);
  }, [allStudentsChecked, customMessage, customTitle, selectedUserIds, sendNotification]);

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2><i className="bi bi-bell"></i> My Notifications</h2>
        <div>
          {items.length > 0 ? (
            <button type="button" className="btn btn-outline-primary" onClick={() => void markAllRead()}>
              <i className="bi bi-check-all"></i> Mark All as Read
            </button>
          ) : null}
        </div>
      </div>

      {message ? <div className="alert alert-success">{message}</div> : null}
      {error ? <div className="alert alert-danger">{error}</div> : null}

      <div className="card shadow mb-4">
        {loading ? (
          <div className="card-body text-center py-4">Loading notifications...</div>
        ) : items.length > 0 ? (
          <div className="list-group list-group-flush">
            {items.map((notif) => (
              <div
                key={notif.id}
                className={`list-group-item list-group-item-action ${notif.is_read ? "" : "bg-light"}`}
              >
                <div className="d-flex w-100 justify-content-between align-items-start">
                  <div className="d-flex">
                    <div className="me-3 pt-1">
                      <i className={`bi ${getNotificationIcon(notif.type)} fs-4`} aria-hidden="true" />
                    </div>
                    <div>
                      <h6 className={`mb-1 ${notif.is_read ? "" : "fw-bold"}`}>
                        {notif.title}
                        {!notif.is_read ? <span className="badge bg-primary ms-2">New</span> : null}
                      </h6>
                      <p className="mb-1 text-muted">{notif.message}</p>
                      <small className="text-muted">
                        <i className="bi bi-clock"></i> {toLocalDateTime(notif.created_at)}
                        {notif.is_auto ? <span className="badge bg-secondary ms-2">Auto</span> : null}
                      </small>
                    </div>
                  </div>
                  <div className="btn-group">
                    {!notif.is_read ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => void markAsRead(notif.id)}
                        disabled={busyId === notif.id}
                        title="Mark as read"
                      >
                        <i className="bi bi-check"></i>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => void deleteNotification(notif.id)}
                      disabled={busyId === notif.id}
                      title="Delete"
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card-body text-center py-5">
            <i className="bi bi-bell-slash display-1 text-muted"></i>
            <h4 className="mt-3 text-muted">No Notifications</h4>
            <p className="text-muted">You do not have any notifications yet.</p>
          </div>
        )}
      </div>

      {canSend ? (
        <>
          <div className="row">
            <div className="col-lg-4 mb-4">
              <div className="card shadow h-100">
                <div className="card-header bg-primary text-white">
                  <h5 className="mb-0"><i className="bi bi-lightning"></i> Quick Actions</h5>
                </div>
                <div className="card-body">
                  <div className="d-grid gap-2 mb-3">
                    <button
                      type="button"
                      className="btn btn-danger w-100"
                      onClick={() => void sendNotification("overdue_reminder", ["all_overdue"])}
                    >
                      <i className="bi bi-exclamation-triangle"></i> Send All Overdue Reminders
                      {overdueUsers.length > 0 ? <span className="badge bg-white text-danger ms-2">{overdueUsers.length}</span> : null}
                    </button>
                  </div>

                  <div className="d-grid gap-2 mb-3">
                    <button
                      type="button"
                      className="btn btn-warning w-100"
                      onClick={() => void sendNotification("due_soon_reminder", [])}
                    >
                      <i className="bi bi-clock"></i> Send Due Soon Reminders
                      {dueSoonUsers.length > 0 ? <span className="badge bg-white text-warning ms-2">{dueSoonUsers.length}</span> : null}
                    </button>
                  </div>

                  <div className="d-grid gap-2">
                    <button type="button" className="btn btn-success w-100" onClick={() => void runAutoReminders()}>
                      <i className="bi bi-robot"></i> Run Auto Reminders
                    </button>
                  </div>

                  <hr />
                  <div className="alert alert-info mb-0">
                    <i className="bi bi-info-circle"></i> <strong>Quick actions</strong> send notifications to relevant users automatically.
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-8 mb-4">
              <div className="card shadow">
                <div className="card-header">
                  <h5 className="mb-0"><i className="bi bi-envelope"></i> Send Custom Notification</h5>
                </div>
                <div className="card-body">
                  <form onSubmit={handleCustomSend}>
                    <div className="mb-3">
                      <label className="form-label">Recipients</label>
                      <div className="form-check mb-2">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id="allStudents"
                          checked={allStudentsChecked}
                          onChange={(event) => setAllStudentsChecked(event.target.checked)}
                        />
                        <label className="form-check-label" htmlFor="allStudents">
                          <strong>All Students</strong>
                        </label>
                      </div>

                      <select
                        className="form-select"
                        multiple
                        size={6}
                        value={selectedUserIds}
                        disabled={allStudentsChecked}
                        onChange={(event) => {
                          const values = Array.from(event.target.selectedOptions).map((option) => option.value);
                          setSelectedUserIds(values);
                        }}
                      >
                        {allStudents.map((student) => (
                          <option key={student.id} value={student.id}>
                            {(student.name || "Unknown")} ({student.roll_number || student.email || "N/A"}) - {student.branch || "N/A"}
                          </option>
                        ))}
                      </select>
                      <small className="text-muted">Hold Ctrl/Cmd to select multiple students</small>
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Notification Title</label>
                      <input
                        type="text"
                        className="form-control"
                        value={customTitle}
                        onChange={(event) => setCustomTitle(event.target.value)}
                        placeholder="e.g., Library Notice"
                        required
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Message</label>
                      <textarea
                        className="form-control"
                        rows={4}
                        value={customMessage}
                        onChange={(event) => setCustomMessage(event.target.value)}
                        placeholder="Enter your notification message..."
                        required
                      />
                    </div>

                    <button type="submit" className="btn btn-primary">
                      <i className="bi bi-send"></i> Send Notification
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>

          {overdueUsers.length > 0 ? (
            <div className="card shadow mt-2 mb-4">
              <div className="card-header bg-danger text-white">
                <h5 className="mb-0"><i className="bi bi-exclamation-triangle"></i> Students with Overdue Books ({overdueUsers.length})</h5>
              </div>
              <div className="card-body">
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead className="table-light">
                      <tr>
                        <th>Student</th>
                        <th>Roll Number</th>
                        <th>Branch</th>
                        <th>Book</th>
                        <th>Days Overdue</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overdueUsers.map((user, index) => (
                        <tr key={`${user.id}-${index}`}>
                          <td>
                            <strong>{user.name}</strong>
                            <br />
                            <small className="text-muted">{user.email}</small>
                          </td>
                          <td>{user.roll_number || "N/A"}</td>
                          <td>{user.branch || "N/A"}</td>
                          <td>{user.book_title}</td>
                          <td><span className="badge bg-danger">{user.days} days</span></td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => void sendNotification("overdue_reminder", [user.id])}
                            >
                              <i className="bi bi-bell"></i> Remind
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}

          {dueSoonUsers.length > 0 ? (
            <div className="card shadow mt-2">
              <div className="card-header bg-warning">
                <h5 className="mb-0"><i className="bi bi-clock"></i> Students with Books Due Soon ({dueSoonUsers.length})</h5>
              </div>
              <div className="card-body">
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead className="table-light">
                      <tr>
                        <th>Student</th>
                        <th>Roll Number</th>
                        <th>Branch</th>
                        <th>Book</th>
                        <th>Days Left</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dueSoonUsers.map((user, index) => (
                        <tr key={`${user.id}-${index}`}>
                          <td>
                            <strong>{user.name}</strong>
                            <br />
                            <small className="text-muted">{user.email}</small>
                          </td>
                          <td>{user.roll_number || "N/A"}</td>
                          <td>{user.branch || "N/A"}</td>
                          <td>{user.book_title}</td>
                          <td><span className="badge bg-warning text-dark">{user.days} days</span></td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-warning"
                              onClick={() => void sendNotification("due_soon_reminder", [user.id])}
                            >
                              <i className="bi bi-bell"></i> Remind
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      <div className="text-muted mt-3">Unread notifications: {unreadCount}</div>
    </section>
  );
}
