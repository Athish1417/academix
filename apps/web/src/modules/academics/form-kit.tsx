/** Small presentational form helpers shared across academics form dialogs. */
import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/utils/cn';

export interface Option {
  value: string;
  label: string;
}

/** Label + error wrapper for a single form control. */
export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

/** Controlled single-select over the shared Select primitive. */
export function SelectInput({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  emptyLabel,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  /** When provided, adds a leading "none" choice mapped to an empty value. */
  emptyLabel?: string;
  disabled?: boolean;
}) {
  const NONE = '__none__';
  return (
    <Select
      value={value === '' ? NONE : value}
      onValueChange={(v) => onChange(v === NONE ? '' : v)}
      disabled={disabled}
    >
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {emptyLabel && <SelectItem value={NONE}>{emptyLabel}</SelectItem>}
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Multi-select chip picker (used for teachers/parents/students links). */
export function MultiChipSelect({
  value,
  onChange,
  options,
  emptyText = 'No options available.',
}: {
  value: string[];
  onChange: (value: string[]) => void;
  options: Option[];
  emptyText?: string;
}) {
  if (options.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
        {emptyText}
      </div>
    );
  }
  return (
    <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto rounded-lg border border-border bg-muted/30 p-2.5">
      {options.map((o) => {
        const selected = value.includes(o.value);
        return (
          <button
            type="button"
            key={o.value}
            onClick={() =>
              onChange(
                selected
                  ? value.filter((v) => v !== o.value)
                  : [...value, o.value],
              )
            }
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
              selected
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
            )}
          >
            {selected && <Check className="size-3" />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Title-case an enum value for display (e.g. "under_review" -> "Under Review"). */
export function humanizeEnum(value: string): string {
  return value
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
