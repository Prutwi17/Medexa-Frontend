import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck, Clock } from 'lucide-react';
import { Badge, Spinner } from '@/components/ui';
import { useNotifications } from '@/components/ui/NotificationContext';
import {
  getUnreadCount,
  listNotifications,
  markAllRead,
  markAsRead,
  type UserNotification,
} from '@/features/notifications/notificationsApi';
import { cn } from '@/lib/cn';
import { normalizeApiError } from '@/lib/errorHandler';

const POLL_INTERVAL_MS = 60_000;

export function NotificationBell() {
  const navigate = useNavigate();
  const { notify } = useNotifications();
  const containerRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<UserNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const count = await getUnreadCount();
      setUnreadCount(count);
    } catch {
      // Avoid noisy background polling errors on transient failures
    }
  }, []);

  const loadRecentNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listNotifications({ page: 0, size: 10 });
      setItems(res.items);
      const unreadInList = res.items.filter((item) => !item.read).length;
      if (unreadInList > 0 && unreadCount === 0) {
        setUnreadCount(unreadInList);
      }
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [unreadCount]);

  useEffect(() => {
    void refreshUnreadCount();
    const timer = window.setInterval(() => {
      void refreshUnreadCount();
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [refreshUnreadCount]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      void loadRecentNotifications();
      void refreshUnreadCount();
    }
  };

  const handleNotificationClick = async (notification: UserNotification) => {
    if (!notification.read) {
      try {
        await markAsRead(notification.id);
        setItems((prev) =>
          prev.map((item) => (item.id === notification.id ? { ...item, read: true } : item))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        notify({
          variant: 'error',
          title: 'Could not mark notification as read',
          message: normalizeApiError(err).message,
        });
      }
    }

    if (notification.actionUrl) {
      setOpen(false);
      navigate(notification.actionUrl);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await markAllRead();
      setItems((prev) => prev.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Failed to mark notifications read',
        message: normalizeApiError(err).message,
      });
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'
        }
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-[var(--medexa-radius-md)] border border-border-subtle bg-surface-canvas text-ink-secondary transition-colors hover:bg-surface-soft hover:text-ink-primary cursor-pointer"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -end-1.5 -top-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-[#b42318] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Recent Notifications"
          className="fixed inset-x-3 top-16 z-40 sm:absolute sm:inset-x-auto sm:end-0 sm:top-auto sm:mt-2 sm:w-96 overflow-hidden rounded-[var(--medexa-radius-lg)] border border-border-subtle bg-surface-canvas shadow-[var(--medexa-shadow-md)]"
        >
          <div className="flex items-center justify-between border-b border-border-subtle bg-surface-soft px-4 py-3">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-ink-primary">Notifications</p>
              {unreadCount > 0 && (
                <Badge variant="brand">{unreadCount} new</Badge>
              )}
            </div>
            <button
              type="button"
              disabled={markingAll || unreadCount === 0}
              onClick={() => void handleMarkAllRead()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline disabled:opacity-45 disabled:no-underline cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{markingAll ? 'Updating...' : 'Mark all read'}</span>
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-border-subtle">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-ink-secondary">
                <Spinner size="sm" label="Loading notifications" />
                <span>Loading notifications...</span>
              </div>
            ) : error ? (
              <div className="p-4 text-xs text-[#b42318]">{error}</div>
            ) : items.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <Bell className="mx-auto h-6 w-6 text-ink-muted" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-ink-secondary">No notifications yet</p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Order updates, approvals, and payout alerts appear here.
                </p>
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void handleNotificationClick(item)}
                  className={cn(
                    'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-soft cursor-pointer',
                    !item.read && 'bg-brand-50/45'
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                      item.read ? 'bg-border-strong' : 'bg-brand-700'
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={cn(
                          'text-xs text-ink-primary',
                          item.read ? 'font-medium' : 'font-semibold'
                        )}
                      >
                        {item.title}
                      </p>
                      {item.read && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary line-clamp-2">{item.message}</p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-ink-muted">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      <span>{new Date(item.createdAt).toLocaleString()}</span>
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
