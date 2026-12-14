import { useEffect, useState } from 'react';
import { useCanvasStore } from '@/stores/canvasStore';
import { useCollabStore } from '@/stores/collabStore';
import { SIMULATED_ACTIONS } from '@/services/collabMock';
import { viewportToWorldRect } from '@/lib/viewport';
import { aabb, unionRects } from '@/utils/geometry';
import type { Cursor } from '@/features/canvas/OverlayLayers';

function randomTarget() {
  const { elements } = useCanvasStore.getState();
  const bounds = unionRects(elements.map(aabb)) ?? viewportToWorldRect();
  if (elements.length && Math.random() < 0.65) {
    const e = elements[Math.floor(Math.random() * elements.length)];
    return { x: e.x + Math.random() * e.w, y: e.y + Math.random() * e.h };
  }
  return { x: bounds.x + Math.random() * bounds.w, y: bounds.y + Math.random() * bounds.h };
}

/**
 * Purely local simulation: fake collaborator cursors wander over the canvas and
 * occasionally add mock activity entries. Nothing is networked.
 */
export function useSimulatedPresence(enabled: boolean, canvasId: string | null): Cursor[] {
  const [cursors, setCursors] = useState<Cursor[]>([]);
  const members = useCollabStore((s) => s.members);
  const actingAsId = useCollabStore((s) => s.actingAsId);

  useEffect(() => {
    if (!enabled || !canvasId) {
      setCursors([]);
      return;
    }
    const online = members.filter((m) => m.online && m.id !== actingAsId && m.role !== 'viewer').slice(0, 4);
    const tick = () => setCursors(online.map((m) => ({ id: m.id, ...randomTarget() })));
    tick();
    const t = setInterval(tick, 3200);
    const a = setInterval(() => {
      const s = useCanvasStore.getState();
      if (!s.workspaceId || !online.length) return;
      const m = online[Math.floor(Math.random() * online.length)];
      useCollabStore.getState().logActivity({
        workspaceId: s.workspaceId,
        canvasId: s.canvasId ?? undefined,
        actorId: m.id,
        text: SIMULATED_ACTIONS[Math.floor(Math.random() * SIMULATED_ACTIONS.length)],
      });
    }, 30_000);
    return () => {
      clearInterval(t);
      clearInterval(a);
    };
  }, [enabled, canvasId, members, actingAsId]);

  return cursors;
}
