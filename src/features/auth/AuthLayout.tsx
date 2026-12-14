import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Layers, MousePointer2, ShieldAlert } from 'lucide-react';
import { APP_NAME } from '@/constants';

function Illustration() {
  const note = (x: number, y: number, color: string, text: string, rot: number, delay: number) => (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      className="absolute h-28 w-28 rounded-md p-3 text-[13px] font-medium text-slate-800 shadow-xl"
      style={{ left: x, top: y, background: color, rotate: rot }}
    >
      {text}
    </motion.div>
  );
  return (
    <div className="relative mx-auto h-[340px] w-[480px] max-w-full">
      <svg className="absolute inset-0 h-full w-full" fill="none">
        <path d="M150 90 C 220 90, 190 190, 270 190" stroke="#6366F1" strokeWidth="2" strokeDasharray="5 5" />
        <path d="M200 230 C 260 260, 300 270, 340 250" stroke="#22D3EE" strokeWidth="2" />
        <circle cx="270" cy="190" r="4" fill="#6366F1" />
      </svg>
      {note(20, 30, '#FDE68A', 'Ideas for launch', -4, 0.1)}
      {note(250, 140, '#BAE6FD', 'User research', 3, 0.25)}
      {note(110, 200, '#FBCFE8', 'Roadmap Q3', -2, 0.4)}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="absolute right-12 top-10 flex h-16 w-32 items-center justify-center rounded-xl border border-indigo-400/50 bg-indigo-500/20 text-sm font-semibold text-indigo-100">
        Prototype
      </motion.div>
      <motion.div animate={{ x: [0, 40, 10, 0], y: [0, 20, 50, 0] }} transition={{ repeat: Infinity, duration: 9, ease: 'easeInOut' }} className="absolute left-[200px] top-[110px]">
        <MousePointer2 className="h-5 w-5 fill-pink-400 text-white" />
        <span className="ml-3 rounded-full bg-pink-400 px-2 py-0.5 text-[10px] font-semibold text-white">Ava</span>
      </motion.div>
      <motion.div animate={{ x: [0, -30, 20, 0], y: [0, -20, 10, 0] }} transition={{ repeat: Infinity, duration: 11, ease: 'easeInOut' }} className="absolute left-[330px] top-[220px]">
        <MousePointer2 className="h-5 w-5 fill-emerald-400 text-white" />
        <span className="ml-3 rounded-full bg-emerald-400 px-2 py-0.5 text-[10px] font-semibold text-white">Marcus</span>
      </motion.div>
    </div>
  );
}

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex h-full overflow-y-auto bg-app">
      <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden border-r border-line bg-side p-10 lg:flex">
        <div className="absolute inset-0 opacity-70" style={{ backgroundImage: 'radial-gradient(circle, rgba(148,163,184,.25) 1px, transparent 1.4px)', backgroundSize: '22px 22px' }} />
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
            <Layers className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">{APP_NAME}</span>
        </div>
        <div className="relative">
          <Illustration />
        </div>
        <div className="relative max-w-md">
          <h2 className="text-2xl font-semibold leading-snug tracking-tight">Think, map and plan on an infinite canvas.</h2>
          <p className="mt-2 text-sm text-muted">Sticky notes, flowcharts, mind maps and templates — with simulated teammates to show how collaboration feels.</p>
        </div>
      </aside>
      <main className="flex min-h-full flex-1 flex-col items-center justify-center px-5 py-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
              <Layers className="h-5 w-5" />
            </span>
            <span className="text-lg font-semibold">{APP_NAME}</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mb-7 mt-1.5 text-sm text-muted">{subtitle}</p>
          {children}
          {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
          <p className="mt-10 flex items-start gap-1.5 rounded-lg border border-line bg-surface/60 p-3 text-[11px] leading-relaxed text-muted">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            Simulated, frontend-only authentication. Accounts live in this browser’s localStorage and offer no real security.
          </p>
        </div>
      </main>
    </div>
  );
}
