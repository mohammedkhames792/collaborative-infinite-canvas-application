import { Popover } from '@/components/ui/Popover';
import { cn } from '@/utils/cn';

interface Props {
  value: string;
  colors: string[];
  onChange: (c: string) => void;
  label: string;
  shape?: 'square' | 'ring';
}

export function Swatch({ color, size = 20, className }: { color: string; size?: number; className?: string }) {
  const style = { width: size, height: size };
  if (color === 'transparent')
    return (
      <span className={cn('checker relative inline-block overflow-hidden rounded-md border border-line', className)} style={style}>
        <span className="absolute left-1/2 top-0 h-[140%] w-px origin-top -rotate-45 bg-red-500" />
      </span>
    );
  if (color === 'auto')
    return (
      <span
        className={cn('inline-block rounded-md border border-line', className)}
        style={{ ...style, background: 'linear-gradient(135deg, #F8FAFC 50%, #0F172A 50%)' }}
      />
    );
  return <span className={cn('inline-block rounded-md border border-black/20', className)} style={{ ...style, background: color }} />;
}

export function ColorPicker({ value, colors, onChange, label, shape = 'square' }: Props) {
  return (
    <Popover
      align="center"
      className="w-[212px] p-3"
      trigger={({ toggle, ref, open }) => (
        <button
          ref={ref}
          type="button"
          onClick={toggle}
          title={label}
          aria-label={label}
          className={cn('flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-surface2', open && 'bg-surface2')}
        >
          {shape === 'ring' ? (
            <span className="h-5 w-5 rounded-full border-[3px]" style={{ borderColor: value === 'transparent' ? '#64748B' : value }} />
          ) : (
            <Swatch color={value} />
          )}
        </button>
      )}
    >
      {(close) => (
        <div>
          <div className="mb-2 text-[11px] font-medium text-muted">{label}</div>
          <div className="grid grid-cols-6 gap-1.5">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={c}
                onClick={() => {
                  onChange(c);
                  close();
                }}
                className={cn('rounded-md p-0.5 ring-offset-1 ring-offset-surface transition hover:scale-110', value === c && 'ring-2 ring-primary')}
              >
                <Swatch color={c} size={24} />
              </button>
            ))}
          </div>
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-muted">
            <input
              type="color"
              className="h-7 w-10 cursor-pointer"
              value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#6366f1'}
              onChange={(e) => onChange(e.target.value)}
            />
            Custom colour
          </label>
        </div>
      )}
    </Popover>
  );
}
