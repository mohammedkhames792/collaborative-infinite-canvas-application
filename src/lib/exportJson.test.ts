import { describe, expect, it } from 'vitest';
import { parseCanvasJson } from '@/lib/exportJson';

const sticky = (overrides: Record<string, unknown> = {}) => ({
  id: 'note-1',
  type: 'sticky',
  x: 20,
  y: -10,
  w: 180,
  h: 120,
  text: 'A useful idea',
  fill: '#FDE68A',
  stroke: 'transparent',
  strokeWidth: 2,
  fontSize: 18,
  fontWeight: 'normal',
  align: 'left',
  textColor: '#1E293B',
  authorId: 'user-1',
  createdAt: 1,
  ...overrides,
});

const file = (elements: unknown[], extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    app: 'lumina',
    name: 'Test board',
    data: { elements, connectors: [], comments: [], viewport: null, ...extra },
  });

describe('parseCanvasJson', () => {
  it('normalizes valid canvas data and applies safe defaults', () => {
    const parsed = parseCanvasJson(file([sticky()], { viewport: { x: 0, y: 0, zoom: 8 } }));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.name).toBe('Test board');
    expect(parsed.data.elements[0].text).toBe('A useful idea');
    expect(parsed.data.viewport?.zoom).toBe(4);
  });

  it('rejects duplicate element IDs', () => {
    const parsed = parseCanvasJson(file([sticky(), sticky()]));
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain('duplicate element IDs');
  });

  it('rejects remote image URLs so imported boards stay offline-safe and PNG-exportable', () => {
    const parsed = parseCanvasJson(file([sticky({ id: 'image-1', type: 'image', src: 'https://example.com/image.png' })]));
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain('embedded');
  });

  it('clamps imported connector values and ignores invalid links', () => {
    const parsed = parseCanvasJson(file([sticky(), sticky({ id: 'note-2' })], {
      connectors: [
        { id: 'c1', from: 'note-1', to: 'note-1', width: 500, label: 'self-link' },
        { id: 'c2', from: 'note-1', to: 'missing', width: 500 },
        { id: 'c3', from: 'note-1', to: 'note-2', width: 500, label: 'x'.repeat(80) },
      ],
    }));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.data.connectors).toHaveLength(1);
    expect(parsed.data.connectors[0].width).toBe(8);
    expect(parsed.data.connectors[0].label).toHaveLength(40);
  });

  it('rejects invalid zoom values before they can break the canvas transform', () => {
    const parsed = parseCanvasJson(file([sticky()], { viewport: { x: 0, y: 0, zoom: 0 } }));
    expect(parsed.ok).toBe(false);
  });
});
