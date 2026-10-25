import Link from "next/link";
import type { Notification } from "@/lib/types";

const dateFormatter = new Intl.DateTimeFormat("en-NP", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function NotificationItems({
  items,
  pendingId,
  onRead,
  selectedIds,
  onToggleSelection,
  onDelete,
  pendingDeleteId,
}: {
  items: Notification[];
  pendingId?: string;
  onRead: (id: string) => void;
  selectedIds?: ReadonlySet<string>;
  onToggleSelection?: (id: string) => void;
  onDelete?: (id: string) => void;
  pendingDeleteId?: string;
}) {
  return (
    <div className="notification-list">
      {items.map((notification) => (
        <article
          className={`notification-item ${notification.readAt ? "" : "notification-unread"}`}
          key={notification.id}
        >
          {onToggleSelection ? (
            <label className="notification-select">
              <input
                type="checkbox"
                checked={selectedIds?.has(notification.id) ?? false}
                onChange={() => onToggleSelection(notification.id)}
                aria-label={`Select notification: ${notification.title}`}
              />
            </label>
          ) : (
            <span className="notification-marker" aria-hidden="true" />
          )}
          <div className="notification-item-content">
            <header>
              <h3>{notification.title}</h3>
              <time dateTime={notification.createdAt}>
                {dateFormatter.format(new Date(notification.createdAt))}
              </time>
            </header>
            <p>{notification.message}</p>
            <footer>
              {notification.href && <Link href={notification.href}>Open</Link>}
              {!notification.readAt && (
                <button
                  type="button"
                  onClick={() => onRead(notification.id)}
                  disabled={pendingId === notification.id}
                >
                  {pendingId === notification.id ? "Marking…" : "Mark as read"}
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(notification.id)}
                  disabled={pendingDeleteId === notification.id}
                >
                  {pendingDeleteId === notification.id ? "Deleting…" : "Delete"}
                </button>
              )}
            </footer>
          </div>
        </article>
      ))}
    </div>
  );
}
