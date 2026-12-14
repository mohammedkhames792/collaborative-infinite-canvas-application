import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Check, Crosshair, MessageSquare, RotateCcw, Trash2, UserPlus, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { useUiStore, type RightPanel } from '@/stores/uiStore';
import { useCanvasStore } from '@/stores/canvasStore';
import { useCollabStore } from '@/stores/collabStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useProfiles } from '@/hooks/useProfiles';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { SIMULATED_REPLIES } from '@/services/collabMock';
import { centerOnRect } from '@/lib/viewport';
import { commentPosition } from '@/features/canvas/OverlayLayers';
import { navigate } from '@/hooks/useRoute';
import { timeAgo } from '@/utils/format';
import { cn } from '@/utils/cn';

const TABS: { id: Exclude<RightPanel, null>; label: string; icon: React.ReactNode }[] = [
  { id: 'comments', label: 'Comments', icon: <MessageSquare className="h-4 w-4" /> },
  { id: 'activity', label: 'Activity', icon: <Activity className="h-4 w-4" /> },
  { id: 'members', label: 'Members', icon: <Users className="h-4 w-4" /> },
];

function CommentsTab() {
  const comments = useCanvasStore((s) => s.comments);
  const elements = useCanvasStore((s) => s.elements);
  const pending = useUiStore((s) => s.pendingComment);
  const activeId = useUiStore((s) => s.activeCommentId);
  const { get, actor, me } = useProfiles();
  const [text, setText] = useState('');
  const [showResolved, setShowResolved] = useState(true);
  const refs = useRef(new Map<string, HTMLDivElement>());

  useEffect(() => {
    if (activeId) refs.current.get(activeId)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [activeId]);

  const list = useMemo(() => [...comments].filter((c) => showResolved || !c.resolved).sort((a, b) => b.createdAt - a.createdAt), [comments, showResolved]);

  const post = () => {
    if (!text.trim() || !pending) return;
    const cs = useCanvasStore.getState();
    const id = cs.addComment({ x: pending.x, y: pending.y, elementId: pending.elementId, ox: pending.ox, oy: pending.oy }, text.trim());
    useUiStore.getState().patch({ pendingComment: null, activeCommentId: id });
    setText('');
    // Simulated teammate reply (local only)
    if (actor.id === me.id) {
      setTimeout(() => {
        const { members } = useCollabStore.getState();
        const online = members.filter((m) => m.online && m.role !== 'viewer');
        const m = online[Math.floor(Math.random() * online.length)];
        if (!m || !useCanvasStore.getState().comments.some((c) => c.id === id)) return;
        useCanvasStore.getState().addReply(id, SIMULATED_REPLIES[Math.floor(Math.random() * SIMULATED_REPLIES.length)], m.id);
        useCollabStore.getState().addNotification(`${m.name} replied to your comment`, m.id);
      }, 5000);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between px-4 py-2 text-xs text-muted">
        <span>{comments.filter((c) => !c.resolved).length} open</span>
        <label className="flex cursor-pointer items-center gap-1.5">
          <input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} className="accent-primary" />
          Show resolved
        </label>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 pb-3">
        {pending && (
          <div className="rounded-xl border border-primary/50 bg-primary/10 p-3">
            <div className="mb-2 flex items-center gap-2 text-xs text-muted">
              <Avatar name={actor.name} color={actor.color} size={22} />
              New comment as <b className="text-fg">{actor.name}</b>
            </div>
            <textarea
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) post();
                e.stopPropagation();
              }}
              rows={3}
              placeholder="Write a comment…"
              className="w-full resize-none rounded-lg border border-line bg-app/60 p-2 text-sm text-fg outline-none focus:border-primary"
            />
            <div className="mt-2 flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => useUiStore.getState().patch({ pendingComment: null })}>
                Cancel
              </Button>
              <Button size="sm" variant="primary" disabled={!text.trim()} onClick={post}>
                Post
              </Button>
            </div>
          </div>
        )}
        {!list.length && !pending && (
          <div className="rounded-xl border border-dashed border-line p-6 text-center text-xs text-muted">
            No comments yet. Use the comment tool (M) and click anywhere on the canvas or on an element.
          </div>
        )}
        {list.map((c) => {
          const a = get(c.authorId);
          const pos = commentPosition(c, elements);
          return (
            <div
              key={c.id}
              ref={(n) => {
                if (n) refs.current.set(c.id, n);
                else refs.current.delete(c.id);
              }}
              onClick={() => useUiStore.getState().patch({ activeCommentId: c.id })}
              className={cn('rounded-xl border bg-surface2/50 p-3 transition-colors', activeId === c.id ? 'border-primary' : 'border-line', c.resolved && 'opacity-60')}
            >
              <div className="flex items-center gap-2">
                <Avatar name={a.name} color={a.color} size={26} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{a.name}</div>
                  <div className="text-[11px] text-muted">{timeAgo(c.createdAt)}</div>
                </div>
                <button title="Locate on canvas" className="rounded-md p-1 text-muted hover:bg-surface2 hover:text-fg" onClick={() => centerOnRect({ x: pos.x - 40, y: pos.y - 40, w: 80, h: 80 }, { keepZoom: true })}>
                  <Crosshair className="h-3.5 w-3.5" />
                </button>
                <button title={c.resolved ? 'Reopen' : 'Resolve'} className="rounded-md p-1 text-muted hover:bg-surface2 hover:text-emerald-400" onClick={() => useCanvasStore.getState().resolveComment(c.id, !c.resolved)}>
                  {c.resolved ? <RotateCcw className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                </button>
                <button title="Delete" className="rounded-md p-1 text-muted hover:bg-red-500/10 hover:text-red-400" onClick={() => useCanvasStore.getState().deleteComment(c.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed">{c.text}</p>
              {c.replies.map((r) => {
                const ra = get(r.authorId);
                return (
                  <div key={r.id} className="mt-2 flex gap-2 border-t border-line pt-2">
                    <Avatar name={ra.name} color={ra.color} size={20} />
                    <div className="min-w-0">
                      <div className="text-[11px] text-muted">
                        <b className="text-fg">{ra.name}</b> · {timeAgo(r.createdAt)}
                      </div>
                      <p className="whitespace-pre-wrap text-[13px]">{r.text}</p>
                    </div>
                  </div>
                );
              })}
              <ReplyBox id={c.id} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReplyBox({ id }: { id: string }) {
  const [v, setV] = useState('');
  return (
    <input
      value={v}
      onChange={(e) => setV(e.target.value)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter' && v.trim()) {
          useCanvasStore.getState().addReply(id, v.trim());
          setV('');
        }
      }}
      placeholder="Reply…"
      className="mt-2 h-8 w-full rounded-lg border border-line bg-app/50 px-2.5 text-xs text-fg outline-none placeholder:text-muted focus:border-primary"
    />
  );
}

function ActivityTab() {
  const activity = useCollabStore((s) => s.activity);
  const workspaceId = useCanvasStore((s) => s.workspaceId);
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const { get } = useProfiles();
  const items = useMemo(() => activity.filter((a) => a.workspaceId === '*' || a.workspaceId === workspaceId).slice(0, 80), [activity, workspaceId]);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
      <p className="px-1 pb-2 text-[11px] text-muted">Mock activity history · generated locally for this demo.</p>
      <ol className="space-y-1">
        {items.map((a) => {
          const p = get(a.actorId);
          const canvas = workspaces.flatMap((w) => w.canvases.map((c) => ({ c, wid: w.id }))).find((x) => x.c.id === a.canvasId);
          return (
            <li key={a.id} className="flex gap-2.5 rounded-lg p-2 hover:bg-surface2/60">
              <Avatar name={p.name} color={p.color} size={26} />
              <div className="min-w-0 text-[13px]">
                <p>
                  <b>{p.name}</b> <span className="text-muted">{a.text}</span>
                </p>
                <p className="text-[11px] text-muted">
                  {timeAgo(a.ts)}
                  {canvas && (
                    <>
                      {' · '}
                      <button className="text-primary hover:underline" onClick={() => navigate(`/workspace/${canvas.wid}/${canvas.c.id}`)}>
                        {canvas.c.name}
                      </button>
                    </>
                  )}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function MembersTab() {
  const { me, members, actor } = useProfiles();
  const invitations = useCollabStore((s) => s.invitations);
  const workspaceId = useCanvasStore((s) => s.workspaceId);
  const pendingInv = invitations.filter((i) => i.workspaceId === workspaceId && i.status === 'pending');
  const switchActor = useCollabStore((s) => s.switchActor);
  const rows = [me, ...members];
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
      <div className="mb-3 rounded-xl border border-line bg-surface2/40 p-3 text-xs text-muted">
        Acting as <b className="text-fg">{actor.name}</b>. Switch profiles to see how different participants author elements and comments (local simulation).
      </div>
      <Button variant="primary" size="sm" className="mb-3 w-full" onClick={() => useUiStore.getState().patch({ inviteOpen: true })}>
        <UserPlus className="h-4 w-4" /> Invite people
      </Button>
      <ul className="space-y-1">
        {rows.map((p) => (
          <li key={p.id} className="flex items-center gap-2.5 rounded-lg p-2 hover:bg-surface2/60">
            <Avatar name={p.name} color={p.color} size={32} online={p.online} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[13px] font-medium">
                <span className="truncate">{p.name}</span>
                {p.id === me.id && <span className="text-[10px] text-muted">(you)</span>}
              </div>
              <div className="truncate text-[11px] text-muted">{p.title}</div>
            </div>
            <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide', p.role === 'owner' ? 'bg-amber-400/15 text-amber-400' : 'bg-surface2 text-muted')}>{p.role}</span>
            <button
              onClick={() => {
                switchActor(p.id === me.id ? null : p.id);
                toast(`Now acting as ${p.name}`, { duration: 1500 });
              }}
              disabled={actor.id === p.id}
              className="rounded-md px-1.5 py-1 text-[11px] font-medium text-primary hover:bg-primary/10 disabled:text-muted disabled:hover:bg-transparent"
            >
              {actor.id === p.id ? 'Active' : 'Act as'}
            </button>
          </li>
        ))}
      </ul>
      {pendingInv.length > 0 && (
        <>
          <h4 className="mb-1 mt-4 px-1 text-[10px] font-semibold uppercase tracking-wider text-muted">Pending invitations</h4>
          <ul className="space-y-1">
            {pendingInv.map((i) => (
              <li key={i.id} className="flex items-center gap-2 rounded-lg p-2 text-[13px]">
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-line text-muted">
                  <UserPlus className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1 truncate">{i.email}</span>
                <button className="text-[11px] text-muted hover:text-red-400" onClick={() => useCollabStore.getState().revokeInvitation(i.id)}>
                  Revoke
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function CollabPanel() {
  const panel = useUiStore((s) => s.rightPanel);
  const comments = useCanvasStore((s) => s.comments);
  const open = comments.filter((c) => !c.resolved).length;
  return (
    <AnimatePresence>
      {panel && (
        <motion.aside
          data-ui
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.18 }}
          className="float absolute bottom-2 right-2 z-30 flex h-[62%] flex-col overflow-hidden rounded-2xl max-md:left-2 md:bottom-3 md:right-3 md:top-3 md:h-auto md:w-[340px]"
        >
          <div className="flex items-center gap-1 border-b border-line p-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => useUiStore.getState().patch({ rightPanel: t.id })}
                className={cn('flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors', panel === t.id ? 'bg-primary/15 text-primary' : 'text-muted hover:bg-surface2 hover:text-fg')}
              >
                {t.icon}
                <span>{t.label}</span>
                {t.id === 'comments' && open > 0 && <span className="rounded-full bg-primary px-1.5 text-[10px] text-white">{open}</span>}
              </button>
            ))}
            <button aria-label="Close panel" className="rounded-lg p-1.5 text-muted hover:bg-surface2 hover:text-fg" onClick={() => useUiStore.getState().patch({ rightPanel: null, pendingComment: null })}>
              <X className="h-4 w-4" />
            </button>
          </div>
          {panel === 'comments' && <CommentsTab />}
          {panel === 'activity' && <ActivityTab />}
          {panel === 'members' && <MembersTab />}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
