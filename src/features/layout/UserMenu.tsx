import { Check, Keyboard, LogOut, Moon, Settings, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar } from '@/components/ui/Avatar';
import { MenuItem, MenuLabel, MenuSeparator, Popover } from '@/components/ui/Popover';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { useCollabStore } from '@/stores/collabStore';
import { useProfiles } from '@/hooks/useProfiles';
import { navigate } from '@/hooks/useRoute';

export function UserMenu() {
  const { me, all, actor } = useProfiles();
  const theme = useUiStore((s) => s.theme);
  return (
    <Popover
      align="end"
      className="w-64"
      trigger={({ toggle, ref }) => (
        <button ref={ref} onClick={toggle} aria-label="Account menu" className="rounded-full ring-offset-2 ring-offset-app transition hover:ring-2 hover:ring-primary/60">
          <Avatar name={actor.name} color={actor.color} size={32} />
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="flex items-center gap-3 px-2.5 pb-2 pt-1.5">
            <Avatar name={me.name} color={me.color} size={38} />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{me.name}</div>
              <div className="truncate text-xs text-muted">{me.email}</div>
            </div>
          </div>
          <MenuSeparator />
          <MenuLabel>Act as (demo collaborators)</MenuLabel>
          {all.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                useCollabStore.getState().switchActor(p.id === me.id ? null : p.id);
                toast(`Now acting as ${p.name}`, { duration: 1500 });
                close();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] hover:bg-surface2"
            >
              <Avatar name={p.name} color={p.color} size={22} online={p.online} />
              <span className="flex-1 truncate">
                {p.name}
                {p.id === me.id ? ' (you)' : ''}
              </span>
              {actor.id === p.id && <Check className="h-4 w-4 text-primary" />}
            </button>
          ))}
          <MenuSeparator />
          <MenuItem icon={<Settings />} label="Profile settings" onClick={() => { close(); useUiStore.getState().patch({ profileOpen: true }); }} />
          <MenuItem icon={theme === 'dark' ? <Sun /> : <Moon />} label={theme === 'dark' ? 'Light mode' : 'Dark mode'} onClick={() => useUiStore.getState().toggleTheme()} />
          <MenuItem icon={<Keyboard />} label="Keyboard shortcuts" hint="?" onClick={() => { close(); useUiStore.getState().patch({ shortcutsOpen: true }); }} />
          <MenuSeparator />
          <MenuItem
            icon={<LogOut />}
            label="Sign out"
            danger
            onClick={() => {
              close();
              useCollabStore.getState().switchActor(null);
              useAuthStore.getState().logout();
              navigate('/login');
              toast.success('Signed out');
            }}
          />
        </>
      )}
    </Popover>
  );
}
