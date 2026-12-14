import { cn } from '@/utils/cn';
import { initials } from '@/utils/format';

interface Props {
  name: string;
  color: string;
  size?: number;
  online?: boolean;
  className?: string;
  ring?: boolean;
}

export function Avatar({ name, color, size = 28, online, className, ring }: Props) {
  return (
    <span
      className={cn('relative inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white', ring && 'ring-2 ring-side', className)}
      style={{ width: size, height: size, background: color, fontSize: Math.max(9, size * 0.38), textShadow: '0 1px 1px rgba(0,0,0,.25)' }}
      title={name}
    >
      {initials(name)}
      {online !== undefined && (
        <span
          className={cn('absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-surface', online ? 'bg-emerald-400' : 'bg-slate-500')}
          style={{ width: Math.max(8, size * 0.32), height: Math.max(8, size * 0.32) }}
        />
      )}
    </span>
  );
}
