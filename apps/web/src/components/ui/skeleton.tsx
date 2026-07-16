import { cn } from '@/utils/cn';

/** Shimmering placeholder block used while data loads. */
export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'shimmer rounded-md bg-muted/70',
        className,
      )}
      {...props}
    />
  );
}
