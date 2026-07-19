/** Library dashboard: at-a-glance circulation and catalogue statistics. */
import type { LucideIcon } from 'lucide-react';
import {
  BookCopy,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Library,
  Clock,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { StatCard, type StatAccent } from '@/components/StatCard';
import type { LibraryDashboard } from '@/types/api';
import { useLibraryDashboard } from './hooks';

interface StatDef {
  key: keyof LibraryDashboard;
  label: string;
  icon: LucideIcon;
  accent: StatAccent;
}

const STATS: StatDef[] = [
  { key: 'total_books', label: 'Total books', icon: BookOpen, accent: 'indigo' },
  { key: 'total_copies', label: 'Total copies', icon: BookCopy, accent: 'blue' },
  { key: 'available', label: 'Available', icon: CheckCircle2, accent: 'green' },
  { key: 'issued', label: 'Issued', icon: Library, accent: 'purple' },
  { key: 'overdue', label: 'Overdue', icon: Clock, accent: 'orange' },
  {
    key: 'reservations',
    label: 'Reservations',
    icon: CalendarClock,
    accent: 'blue',
  },
];

export function LibraryDashboardPage() {
  const { data, isLoading } = useLibraryDashboard();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Library Dashboard"
        description="Circulation and catalogue statistics at a glance."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map((s) => (
          <StatCard
            key={s.key}
            label={s.label}
            value={data?.[s.key] ?? 0}
            icon={s.icon}
            accent={s.accent}
            loading={isLoading}
          />
        ))}
      </div>
    </div>
  );
}
