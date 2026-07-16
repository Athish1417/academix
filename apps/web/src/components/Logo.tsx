import { cn } from '@/utils/cn';

/** Academix mark — layered graduation cap in a gradient tile. */
export function Logo({
  className,
  showWordmark = true,
  onDark = false,
}: {
  className?: string;
  showWordmark?: boolean;
  onDark?: boolean;
}) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 shadow-glow">
        <svg viewBox="0 0 32 32" className="size-5 text-white" fill="none">
          <path d="M16 7L25 12L16 17L7 12L16 7Z" fill="currentColor" fillOpacity="0.95" />
          <path
            d="M10 14.5V19.5C10 19.5 12.5 22 16 22C19.5 22 22 19.5 22 19.5V14.5L16 17.8L10 14.5Z"
            fill="currentColor"
            fillOpacity="0.7"
          />
        </svg>
      </div>
      {showWordmark && (
        <span
          className={cn(
            'text-lg font-semibold tracking-tight',
            onDark ? 'text-white' : 'text-foreground',
          )}
        >
          Academix
        </span>
      )}
    </div>
  );
}
