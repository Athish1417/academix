/** Inventory dashboard: at-a-glance asset counts and total value. */
import type { LucideIcon } from 'lucide-react';
import {
  Package,
  CheckCircle2,
  Send,
  AlertTriangle,
  Wrench,
  Archive,
  DollarSign,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { StatCard, type StatAccent } from '@/components/StatCard';
import { formatCurrency } from '@/utils/format';
import type { InventoryDashboard } from '@/types/api';
import { useInventoryDashboard } from './hooks';

interface StatDef {
  key: keyof InventoryDashboard;
  label: string;
  icon: LucideIcon;
  accent: StatAccent;
  format?: (n: number) => string;
}

const STATS: StatDef[] = [
  { key: 'total_assets', label: 'Total assets', icon: Package, accent: 'indigo' },
  { key: 'available', label: 'Available', icon: CheckCircle2, accent: 'green' },
  { key: 'issued', label: 'Issued', icon: Send, accent: 'purple' },
  { key: 'damaged', label: 'Damaged', icon: AlertTriangle, accent: 'orange' },
  { key: 'maintenance', label: 'Maintenance', icon: Wrench, accent: 'blue' },
  { key: 'disposed', label: 'Disposed', icon: Archive, accent: 'indigo' },
  {
    key: 'total_value',
    label: 'Total value',
    icon: DollarSign,
    accent: 'green',
    format: formatCurrency,
  },
];

export function InventoryDashboardPage() {
  const { data, isLoading } = useInventoryDashboard();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Dashboard"
        description="Asset counts and total value at a glance."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map((s) => (
          <StatCard
            key={s.key}
            label={s.label}
            value={data?.[s.key] ?? 0}
            icon={s.icon}
            accent={s.accent}
            format={s.format}
            loading={isLoading}
          />
        ))}
      </div>
    </div>
  );
}
