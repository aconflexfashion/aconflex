import { Bell, CheckCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminApi, type AdminNotificationItem } from '../services/api';

export default function NotificationsPage() {
  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await adminApi.getNotifications();
      setItems(res.notifications);
      setUnreadCount(res.unreadCount);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notifications');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const markRead = async (id: string) => {
    await adminApi.markNotificationRead(id);
    await load();
  };

  const markAll = async () => {
    await adminApi.markAllNotificationsRead();
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-pearl">Notification Center</h1>
          <p className="mt-1 text-xs text-zinc-muted">
            New orders, contact inquiries, newsletter signups, and system alerts ({unreadCount} unread)
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => void markAll()}
            className="inline-flex items-center gap-1.5 rounded border border-champagne/50 bg-obsidian-surface px-3 py-1.5 text-xs text-champagne hover:bg-champagne hover:text-charcoal"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark All Read
          </button>
        )}
      </div>

      {error && (
        <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-lg border border-border-subtle bg-obsidian-surface p-8 text-center text-xs text-zinc-muted">
          No notifications recorded yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-4 rounded-lg border p-4 ${
                n.readAt
                  ? 'border-border-subtle bg-obsidian-surface/60'
                  : 'border-champagne/40 bg-obsidian-surface'
              }`}
            >
              <div className="flex items-start gap-3">
                <Bell
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    n.readAt ? 'text-zinc-muted' : 'text-champagne'
                  }`}
                />
                <div>
                  <p className="text-xs font-semibold text-pearl">
                    {n.subject || n.channel}
                  </p>
                  <p className="mt-1 text-xs text-zinc-muted">{n.body}</p>
                  <p className="mt-1.5 text-[10px] text-zinc-muted/70">
                    {new Date(n.createdAt).toLocaleString()} · {n.recipient}
                  </p>
                </div>
              </div>

              {!n.readAt && (
                <button
                  type="button"
                  onClick={() => void markRead(n.id)}
                  className="shrink-0 rounded border border-border-subtle px-2.5 py-1 text-[11px] text-champagne hover:border-champagne"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
