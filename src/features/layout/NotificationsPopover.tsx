import { Bell, BellOff } from 'lucide-react';
import { Popover } from '@/components/ui/Popover';
import { Avatar } from '@/components/ui/Avatar';
import { useCollabStore } from '@/stores/collabStore';
import { useProfiles } from '@/hooks/useProfiles';
import { timeAgo } from '@/utils/format';
import { cn } from '@/utils/cn';

export function NotificationsPopover() {
  const notifications = useCollabStore((s) => s.notifications);
  const { get } = useProfiles();
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <Popover
      align="end"
      className="w-[340px] p-0"
      trigger={({ toggle, ref }) => (
        <button ref={ref} onClick={toggle} aria-label={`Notifications${unread ? ` (${unread} unread)` : ''}`} className="relative flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface2 hover:text-fg">
          <Bell className="h-[18px] w-[18px]" />
          {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">{unread}</span>}
        </button>
      )}
    >
      {() => (
        <div>
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h3 className="text-sm font-semibold">Notifications</h3>
            <div className="flex gap-3 text-xs">
              <button className="text-primary hover:underline disabled:text-muted" disabled={!unread} onClick={() => useCollabStore.getState().markAllRead()}>
                Mark all read
              </button>
              <button className="text-muted hover:text-fg" disabled={!notifications.length} onClick={() => useCollabStore.getState().clearNotifications()}>
                Clear
              </button>
            </div>
          </div>
          <div className="max-h-[360px] overflow-y-auto p-1.5">
            {!notifications.length && (
              <div className="flex flex-col items-center gap-2 py-10 text-xs text-muted">
                <BellOff className="h-6 w-6" /> You’re all caught up
              </div>
            )}
            {notifications.map((n) => {
              const p = n.actorId ? get(n.actorId) : null;
              return (
                <button key={n.id} onClick={() => useCollabStore.getState().markRead(n.id)} className={cn('flex w-full gap-3 rounded-lg p-2.5 text-left hover:bg-surface2', !n.read && 'bg-primary/5')}>
                  {p ? <Avatar name={p.name} color={p.color} size={30} /> : <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary"><Bell className="h-4 w-4" /></span>}
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] leading-snug">{n.text}</span>
                    <span className="text-[11px] text-muted">{timeAgo(n.ts)}</span>
                  </span>
                  {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Popover>
  );
}
