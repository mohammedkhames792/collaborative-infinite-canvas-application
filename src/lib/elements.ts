import type { CanvasElement, ElementType } from '@/types';
import { uid } from '@/utils/format';
import { getActorId } from '@/lib/actor';

type Defaults = Partial<CanvasElement> & { w: number; h: number };

const DEFAULTS: Record<ElementType, Defaults> = {
  sticky: { w: 180, h: 180, fill: '#FDE68A', fontSize: 18, textColor: '#1E293B' },
  text: { w: 240, h: 40, fontSize: 24, textColor: 'auto' },
  rect: { w: 200, h: 120, fill: '#6366F1', stroke: '#818CF8', textColor: '#FFFFFF', align: 'center' },
  ellipse: { w: 180, h: 130, fill: '#8B5CF6', stroke: '#A78BFA', textColor: '#FFFFFF', align: 'center' },
  diamond: { w: 170, h: 150, fill: '#22D3EE', stroke: '#67E8F9', textColor: '#0F172A', align: 'center' },
  triangle: { w: 160, h: 140, fill: '#10B981', stroke: '#34D399', textColor: '#FFFFFF', align: 'center' },
  arrow: { w: 200, h: 24, stroke: '#94A3B8', strokeWidth: 3 },
  line: { w: 200, h: 24, stroke: '#94A3B8', strokeWidth: 3 },
  image: { w: 260, h: 180 },
  frame: { w: 480, h: 320, fill: '#6366F1', stroke: '#6366F1', text: 'Frame', fontSize: 14, textColor: 'auto', strokeWidth: 2 },
};

export function createElement(type: ElementType, partial: Partial<CanvasElement> = {}): CanvasElement {
  return {
    id: uid('e'),
    type,
    x: 0,
    y: 0,
    rotation: 0,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 2,
    text: '',
    fontSize: 18,
    fontWeight: 'normal',
    align: 'left',
    textColor: '#1E293B',
    authorId: getActorId(),
    createdAt: Date.now(),
    ...DEFAULTS[type],
    ...partial,
  };
}

export const defaultSize = (type: ElementType) => ({ w: DEFAULTS[type].w, h: DEFAULTS[type].h });
export const isLineType = (t: ElementType) => t === 'line' || t === 'arrow';
export const isTextEditable = (t: ElementType) => t !== 'image' && t !== 'line' && t !== 'arrow';
export const hasFill = (t: ElementType) => !(t === 'text' || t === 'image' || t === 'line' || t === 'arrow');
export const hasStroke = (t: ElementType) => !(t === 'sticky' || t === 'text' || t === 'image');
export const TOOL_TO_ELEMENT: Partial<Record<string, ElementType>> = {
  sticky: 'sticky',
  text: 'text',
  rect: 'rect',
  ellipse: 'ellipse',
  diamond: 'diamond',
  triangle: 'triangle',
  arrow: 'arrow',
  line: 'line',
  frame: 'frame',
};
