import type { CanvasElement, Connector, ElementType } from '@/types';
import { createElement } from '@/lib/elements';
import { STICKY_COLORS } from '@/constants';
import { uid } from '@/utils/format';

export interface TemplateContent {
  elements: CanvasElement[];
  connectors: Connector[];
}
export interface TemplateDef {
  id: string;
  name: string;
  description: string;
  accent: string;
  build: (authorId: string) => TemplateContent;
}

type ShapeType = 'rect' | 'ellipse' | 'diamond' | 'triangle';
const [YELLOW, PINK, BLUE, GREEN, PURPLE, ORANGE] = STICKY_COLORS;

class Builder {
  els: CanvasElement[] = [];
  cons: Connector[] = [];
  constructor(private author: string) {}
  private add(type: ElementType, p: Partial<CanvasElement>) {
    const e = createElement(type, { ...p, authorId: this.author });
    this.els.push(e);
    return e.id;
  }
  sticky(x: number, y: number, text: string, color = YELLOW, w = 170, h = 150) {
    return this.add('sticky', { x, y, w, h, text, fill: color, fontSize: 16 });
  }
  text(x: number, y: number, text: string, o: { size?: number; w?: number; bold?: boolean; align?: 'left' | 'center' | 'right'; color?: string } = {}) {
    const size = o.size ?? 24;
    return this.add('text', {
      x,
      y,
      w: o.w ?? Math.max(320, Math.ceil(text.length * size * 0.62)),
      h: Math.round(size * 1.6),
      text,
      fontSize: size,
      fontWeight: o.bold ? 'bold' : 'normal',
      align: o.align ?? 'left',
      textColor: o.color ?? 'auto',
    });
  }
  shape(type: ShapeType, x: number, y: number, w: number, h: number, text: string, fill = '#6366F1', textColor = '#FFFFFF') {
    return this.add(type, { x, y, w, h, text, fill, stroke: fill, textColor, fontSize: 16, align: 'center' });
  }
  frame(x: number, y: number, w: number, h: number, title: string, color = '#6366F1') {
    return this.add('frame', { x, y, w, h, text: title, fill: color, stroke: color });
  }
  line(x1: number, y1: number, x2: number, y2: number, arrow = false, color = '#94A3B8') {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    return this.add(arrow ? 'arrow' : 'line', {
      x: (x1 + x2) / 2 - len / 2,
      y: (y1 + y2) / 2 - 12,
      w: len,
      h: 24,
      rotation: ang,
      stroke: color,
    });
  }
  link(a: string, b: string, o: Partial<Connector> = {}) {
    this.cons.push({
      id: uid('c'),
      from: a,
      to: b,
      style: 'curved',
      color: '#94A3B8',
      width: 2,
      dashed: false,
      startArrow: false,
      endArrow: true,
      label: '',
      ...o,
    });
  }
  done(): TemplateContent {
    return { elements: this.els, connectors: this.cons };
  }
}

const brainstorm = (a: string) => {
  const b = new Builder(a);
  b.text(0, -130, 'Brainstorming Board', { size: 40, bold: true });
  b.text(0, -72, 'One idea per sticky. Defer judgement, build on others’ ideas.', { size: 18, w: 640, color: '#94A3B8' });
  const cols: [string, string, string[]][] = [
    ['💡 Ideas', '#F59E0B', ['Idea one', 'Idea two', 'Idea three']],
    ['❓ Questions', '#22D3EE', ['What do users need?', 'What is the constraint?']],
    ['⚠️ Risks', '#EF4444', ['Timeline', 'Budget']],
    ['🚀 Next steps', '#10B981', ['Prototype', 'Test with 5 users']],
  ];
  const colors = [YELLOW, BLUE, PINK, GREEN];
  cols.forEach(([t, c, notes], i) => {
    const x = i * 400;
    b.frame(x, 0, 370, 560, t, c);
    notes.forEach((n, j) => b.sticky(x + 20 + (j % 2) * 170, 30 + Math.floor(j / 2) * 170 + (j % 2) * 14, n, colors[i], 160, 150));
  });
  return b.done();
};

const mindMap = (a: string) => {
  const b = new Builder(a);
  const center = b.shape('ellipse', -110, -60, 220, 120, 'Main idea', '#6366F1');
  const branches: [string, string, number, number, string[]][] = [
    ['Goals', '#8B5CF6', -520, -300, ['Grow users', 'Retention']],
    ['Audience', '#22D3EE', 320, -300, ['Teams', 'Students']],
    ['Features', '#10B981', -560, 20, ['Canvas', 'Templates']],
    ['Marketing', '#F59E0B', 340, 20, ['Social', 'Launch']],
    ['Risks', '#EF4444', -520, 320, ['Scope', 'Time']],
    ['Metrics', '#EC4899', 320, 320, ['Activation', 'NPS']],
  ];
  branches.forEach(([t, c, x, y, kids]) => {
    const id = b.shape('rect', x, y, 200, 80, t, c, c === '#22D3EE' ? '#0F172A' : '#FFFFFF');
    b.link(center, id, { color: c, width: 3 });
    kids.forEach((k, i) => {
      const kx = x < 0 ? x - 220 : x + 240;
      const kid = b.sticky(kx, y - 50 + i * 130, k, [YELLOW, BLUE, GREEN, PINK][i + (x < 0 ? 0 : 2)], 130, 100);
      b.link(id, kid, { color: c });
    });
  });
  return b.done();
};

const flowchart = (a: string) => {
  const b = new Builder(a);
  const start = b.shape('ellipse', 0, 0, 180, 90, 'Start', '#10B981');
  const input = b.shape('rect', 0, 170, 180, 90, 'Receive request', '#6366F1');
  const decide = b.shape('diamond', -10, 340, 200, 160, 'Valid?', '#22D3EE', '#0F172A');
  const ok = b.shape('rect', 320, 375, 180, 90, 'Process request', '#6366F1');
  const bad = b.shape('rect', -320, 375, 180, 90, 'Show error', '#EF4444');
  const done = b.shape('ellipse', 320, 560, 180, 90, 'Done', '#10B981');
  b.link(start, input, { style: 'straight' });
  b.link(input, decide, { style: 'straight' });
  b.link(decide, ok, { label: 'Yes', style: 'straight' });
  b.link(decide, bad, { label: 'No', style: 'straight' });
  b.link(bad, input, { style: 'elbow' });
  b.link(ok, done, { style: 'straight' });
  b.text(-120, -110, 'Flowchart', { size: 36, bold: true });
  return b.done();
};

const journey = (a: string) => {
  const b = new Builder(a);
  b.text(0, -120, 'User Journey Map', { size: 40, bold: true });
  const stages = ['Awareness', 'Consideration', 'Purchase', 'Onboarding', 'Advocacy'];
  const rows: [string, string[]][] = [
    ['Actions', ['Sees an ad', 'Compares options', 'Signs up', 'Creates first board', 'Invites team']],
    ['Thoughts', ['“What is this?”', '“Is it worth it?”', '“Easy enough”', '“Where do I start?”', '“Others should try”']],
    ['Opportunities', ['Clear message', 'Free trial', 'Fast checkout', 'Templates', 'Referral loop']],
  ];
  const rowColors = [YELLOW, BLUE, GREEN];
  const palette = ['#6366F1', '#8B5CF6', '#22D3EE', '#10B981', '#F59E0B'];
  stages.forEach((s, i) => {
    b.shape('rect', 180 + i * 230, 0, 210, 60, s, palette[i], i === 2 ? '#0F172A' : '#FFFFFF');
  });
  rows.forEach(([label, items], r) => {
    b.text(0, 120 + r * 190, label, { size: 20, bold: true, w: 160 });
    items.forEach((t, i) => b.sticky(190 + i * 230, 80 + r * 190, t, rowColors[r], 190, 150));
  });
  b.text(0, 690, 'Emotion curve', { size: 20, bold: true, w: 160 });
  const ys = [720, 700, 740, 780, 690];
  ys.forEach((y, i) => {
    if (i < ys.length - 1) b.line(280 + i * 230, y, 280 + (i + 1) * 230, ys[i + 1], false, '#22D3EE');
  });
  return b.done();
};

const planning = (a: string) => {
  const b = new Builder(a);
  b.text(0, -120, 'Project Plan', { size: 40, bold: true });
  const phases: [string, string, string[]][] = [
    ['Phase 1 · Discover', '#6366F1', ['Research', 'Interviews', 'Scope']],
    ['Phase 2 · Design', '#8B5CF6', ['Wireframes', 'Prototype', 'Review']],
    ['Phase 3 · Build', '#22D3EE', ['Frontend', 'Backend', 'QA']],
    ['Phase 4 · Launch', '#10B981', ['Beta', 'Marketing', 'Go live']],
  ];
  const ms: string[] = [];
  phases.forEach(([t, c, tasks], i) => {
    const x = i * 420;
    b.frame(x, 0, 380, 480, t, c);
    tasks.forEach((task, j) => b.sticky(x + 30 + (j % 2) * 170, 40 + Math.floor(j / 2) * 170, task, [YELLOW, BLUE, GREEN, PINK][i], 150, 140));
    ms.push(b.shape('diamond', x + 140, 380, 100, 80, 'M' + (i + 1), c, i === 2 ? '#0F172A' : '#FFFFFF'));
  });
  for (let i = 0; i < ms.length - 1; i++) b.link(ms[i], ms[i + 1], { style: 'straight', width: 3 });
  return b.done();
};

const kanban = (a: string) => {
  const b = new Builder(a);
  b.text(0, -120, 'Kanban Board', { size: 40, bold: true });
  const cols: [string, string, string[]][] = [
    ['To do', '#64748B', ['Write spec', 'Design review', 'Set up CI']],
    ['In progress', '#6366F1', ['Build canvas', 'User testing']],
    ['Review', '#F59E0B', ['Pull request #42']],
    ['Done', '#10B981', ['Kickoff', 'Research']],
  ];
  cols.forEach(([t, c, cards], i) => {
    const x = i * 330;
    b.frame(x, 0, 300, 640, t + ` (${cards.length})`, c);
    cards.forEach((card, j) => b.sticky(x + 30, 30 + j * 190, card, [YELLOW, BLUE, ORANGE, GREEN][i], 240, 160));
  });
  return b.done();
};

const wireframe = (a: string) => {
  const b = new Builder(a);
  const bg = '#E2E8F0';
  const ink = '#0F172A';
  b.frame(0, 0, 960, 760, 'Landing page · Desktop', '#64748B');
  b.shape('rect', 20, 20, 920, 60, '', '#CBD5E1');
  b.text(40, 32, 'LOGO', { size: 20, bold: true, w: 100, color: ink });
  ['Product', 'Pricing', 'Docs'].forEach((t, i) => b.text(560 + i * 110, 38, t, { size: 16, w: 100, color: ink }));
  b.shape('rect', 820, 30, 100, 40, 'Sign up', '#6366F1');
  b.text(60, 140, 'Headline that explains the value', { size: 40, bold: true, w: 520, color: ink });
  b.text(60, 280, 'Supporting copy goes here. Keep it short and clear.', { size: 18, w: 460, color: '#475569' });
  b.shape('rect', 60, 350, 160, 50, 'Get started', '#6366F1');
  b.shape('rect', 240, 350, 160, 50, 'Learn more', bg, ink);
  const img = b.shape('rect', 600, 120, 320, 280, 'Image', bg, '#475569');
  void img;
  b.line(600, 120, 920, 400, false, '#94A3B8');
  b.line(920, 120, 600, 400, false, '#94A3B8');
  [0, 1, 2].forEach((i) => {
    b.shape('rect', 40 + i * 300, 460, 280, 220, '', '#F1F5F9');
    b.shape('rect', 60 + i * 300, 480, 240, 90, 'Image', bg, '#475569');
    b.text(60 + i * 300, 590, `Feature ${i + 1}`, { size: 20, bold: true, w: 240, color: ink });
    b.text(60 + i * 300, 630, 'Short description of the feature.', { size: 14, w: 240, color: '#475569' });
  });
  return b.done();
};

const swot = (a: string) => {
  const b = new Builder(a);
  b.text(0, -120, 'SWOT Analysis', { size: 40, bold: true });
  const q: [string, string, string, string[]][] = [
    ['Strengths', '#10B981', GREEN, ['Strong brand', 'Great team']],
    ['Weaknesses', '#EF4444', PINK, ['Limited budget', 'Small reach']],
    ['Opportunities', '#22D3EE', BLUE, ['New markets', 'Partnerships']],
    ['Threats', '#F59E0B', ORANGE, ['Competitors', 'Regulation']],
  ];
  q.forEach(([t, c, color, notes], i) => {
    const x = (i % 2) * 560;
    const y = Math.floor(i / 2) * 420;
    b.frame(x, y, 520, 380, t, c);
    notes.forEach((n, j) => b.sticky(x + 30 + j * 230, y + 40, n, color, 200, 170));
  });
  return b.done();
};

const meeting = (a: string) => {
  const b = new Builder(a);
  b.text(0, -150, 'Meeting Notes', { size: 40, bold: true });
  b.text(0, -90, 'Date: ____   Facilitator: ____   Attendees: ____', { size: 18, w: 760, color: '#94A3B8' });
  b.frame(0, 0, 380, 440, '📋 Agenda', '#6366F1');
  ['Welcome & goals', 'Updates', 'Discussion', 'Wrap-up'].forEach((t, i) => b.sticky(30, 30 + i * 100, t, BLUE, 320, 80));
  b.frame(420, 0, 380, 440, '📝 Notes', '#F59E0B');
  b.sticky(450, 30, 'Key point…', YELLOW, 320, 180);
  b.sticky(450, 230, 'Another point…', YELLOW, 320, 180);
  b.frame(840, 0, 380, 440, '✅ Action items', '#10B981');
  ['Owner · Task · Due', 'Owner · Task · Due', 'Owner · Task · Due'].forEach((t, i) => b.sticky(870, 30 + i * 130, t, GREEN, 320, 110));
  b.frame(0, 480, 1220, 220, '⚖️ Decisions', '#8B5CF6');
  [0, 1, 2].forEach((i) => b.sticky(30 + i * 400, 40, 'Decision…', PURPLE, 360, 150));
  return b.done();
};

export const TEMPLATES: TemplateDef[] = [
  { id: 'brainstorm', name: 'Brainstorming Board', description: 'Capture ideas, questions and risks in themed columns.', accent: '#F59E0B', build: brainstorm },
  { id: 'mindmap', name: 'Mind Map', description: 'Radiate topics and sub-topics from one central idea.', accent: '#8B5CF6', build: mindMap },
  { id: 'flowchart', name: 'Flowchart', description: 'Map decisions and processes with connected shapes.', accent: '#22D3EE', build: flowchart },
  { id: 'journey', name: 'User Journey Map', description: 'Stages, actions, thoughts and opportunities.', accent: '#EC4899', build: journey },
  { id: 'planning', name: 'Project Planning', description: 'Phases, tasks and milestones on a timeline.', accent: '#6366F1', build: planning },
  { id: 'kanban', name: 'Kanban Board', description: 'Track work from to-do to done.', accent: '#10B981', build: kanban },
  { id: 'wireframe', name: 'Wireframe Workspace', description: 'Low-fidelity landing page layout to iterate on.', accent: '#64748B', build: wireframe },
  { id: 'swot', name: 'SWOT Analysis', description: 'Strengths, weaknesses, opportunities and threats.', accent: '#EF4444', build: swot },
  { id: 'meeting', name: 'Meeting Notes', description: 'Agenda, notes, action items and decisions.', accent: '#34D399', build: meeting },
];

export const getTemplate = (id: string) => TEMPLATES.find((t) => t.id === id);
