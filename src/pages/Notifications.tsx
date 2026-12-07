import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BellOff, CheckCheck, Inbox } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastProvider';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/lib/api';
import type { Notification } from '@/lib/types';
import { cn, safeErrorMessage, timeAgo } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState, Skeleton } from '@/components/ui/Primitives';

export function Notifications() {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      setItems(await listNotifications(user.id, 60));
    } catch (caught) {
      toast.error('Could not load notifications', safeErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function handleRead(notification: Notification) {
    if (notification.is_read) return;
    setItems((current) =>
      current.map((item) => (item.id === notification.id ? { ...item, is_read: true } : item)),
    );
    try {
      await markNotificationRead(notification.id);
    } catch {
      setItems((current) =>
        current.map((item) => (item.id === notification.id ? { ...item, is_read: false } : item)),
      );
      toast.error('Could not mark the notification as read');
    }
  }

  async function handleMarkAll() {
    if (!user) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead(user.id);
      setItems((current) => current.map((item) => ({ ...item, is_read: true })));
      toast.success('All notifications marked as read');
    } catch (caught) {
      toast.error('Could not update notifications', safeErrorMessage(caught));
    } finally {
      setMarkingAll(false);
    }
  }

  const visible = unreadOnly ? items.filter((item) => !item.is_read) : items;
  const unreadCount = items.filter((item) => !item.is_read).length;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-heading sm:text-3xl">Notifications</h1>
          <p className="mt-1.5 text-[14px] text-ink-soft">
            Status changes and official updates on the reports you follow.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setUnreadOnly((value) => !value)}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[12.5px] font-semibold transition',
              unreadOnly
                ? 'border-brand-200 bg-brand-50 text-brand-700'
                : 'border-slate-200 bg-card text-ink-soft hover:border-slate-300',
            )}
          >
            <BellOff className="h-3.5 w-3.5" /> Unread only
            {unreadCount > 0 ? <span className="text-brand-700">({unreadCount})</span> : null}
          </button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAll}
            loading={markingAll}
            disabled={unreadCount === 0}
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-full" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={unreadOnly ? 'You are all caught up' : 'No notifications yet'}
            description={
              unreadOnly
                ? 'Every notification has been read. Switch the filter off to see your history.'
                : 'When an officer verifies, assigns or resolves one of your reports, the update appears here.'
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {visible.map((notification) => (
              <li
                key={notification.id}
                className={cn('flex items-start gap-3 px-5 py-4', !notification.is_read && 'bg-brand-50/40')}
              >
                <span
                  className={cn(
                    'mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg',
                    notification.is_read ? 'bg-slate-100 text-slate-500' : 'bg-brand-100 text-brand-700',
                  )}
                >
                  <Inbox className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cn('text-[13.5px] leading-snug', notification.is_read ? 'text-ink-soft' : 'font-semibold text-heading')}>
                    {notification.message}
                  </p>
                  <p className="mt-1 text-[11.5px] text-ink-muted">{timeAgo(notification.created_at)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {!notification.is_read ? (
                    <button
                      type="button"
                      onClick={() => void handleRead(notification)}
                      className="rounded-lg px-2 py-1 text-[11.5px] font-semibold text-brand-700 transition hover:bg-brand-100"
                    >
                      Mark read
                    </button>
                  ) : null}
                  {notification.issue_id ? (
                    <Link
                      to={`/issues/${notification.issue_id}`}
                      onClick={() => void handleRead(notification)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-card hover:text-brand-700"
                      aria-label="Open related report"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
