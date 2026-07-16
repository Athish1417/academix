import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AnimatedNumber } from './AnimatedNumber';
import { staggerItem } from '@/animations/variants';
import { cn } from '@/utils/cn';

export type StatAccent = 'indigo' | 'green' | 'purple' | 'orange' | 'blue';

const ACCENT: Record<StatAccent, { icon: string; ring: string; glow: string }> = {
  indigo: {
    icon: 'bg-primary/10 text-primary',
    ring: 'group-hover:ring-primary/30',
    glow: 'from-primary/12',
  },
  green: {
    icon: 'bg-success/12 text-success',
    ring: 'group-hover:ring-success/30',
    glow: 'from-success/12',
  },
  purple: {
    icon: 'bg-fuchsia-500/12 text-fuchsia-500',
    ring: 'group-hover:ring-fuchsia-500/30',
    glow: 'from-fuchsia-500/12',
  },
  orange: {
    icon: 'bg-warning/15 text-warning',
    ring: 'group-hover:ring-warning/30',
    glow: 'from-warning/15',
  },
  blue: {
    icon: 'bg-info/12 text-info',
    ring: 'group-hover:ring-info/30',
    glow: 'from-info/12',
  },
};

export interface StatCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  accent?: StatAccent;
  format?: (n: number) => string;
  delta?: number;
  hint?: string;
  demo?: boolean;
  loading?: boolean;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  accent = 'indigo',
  format,
  delta,
  hint,
  demo,
  loading,
}: StatCardProps) {
  const a = ACCENT[accent];

  if (loading) {
    return (
      <Card className="p-5">
        <div className="flex items-start justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="size-10 rounded-xl" />
        </div>
        <Skeleton className="mt-6 h-8 w-28" />
        <Skeleton className="mt-3 h-3 w-20" />
      </Card>
    );
  }

  const positive = (delta ?? 0) >= 0;

  return (
    <motion.div variants={staggerItem}>
      <Card
        className={cn(
          'group relative overflow-hidden p-5 ring-1 ring-transparent transition-all duration-300 hover:-translate-y-1 hover:shadow-lg',
          a.ring,
        )}
      >
        <div
          className={cn(
            'pointer-events-none absolute -right-8 -top-10 size-32 rounded-full bg-gradient-to-br to-transparent opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100',
            a.glow,
          )}
        />
        <div className="relative flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">
              {label}
            </span>
            {demo && (
              <span className="rounded-full border border-border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Demo
              </span>
            )}
          </div>
          <div
            className={cn(
              'flex size-10 items-center justify-center rounded-xl',
              a.icon,
            )}
          >
            <Icon className="size-5" />
          </div>
        </div>

        <div className="relative mt-4 text-3xl font-semibold tracking-tight">
          <AnimatedNumber value={value} format={format} />
        </div>

        <div className="relative mt-2 flex items-center gap-2 text-xs">
          {typeof delta === 'number' && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 font-medium',
                positive ? 'text-success' : 'text-destructive',
              )}
            >
              {positive ? (
                <ArrowUpRight className="size-3" />
              ) : (
                <ArrowDownRight className="size-3" />
              )}
              {Math.abs(delta)}%
            </span>
          )}
          {hint && <span className="text-muted-foreground">{hint}</span>}
        </div>
      </Card>
    </motion.div>
  );
}
