import { useMemo, useState } from 'react';
import { CalendarClock, Clock, MapPin, Plus, Trash2, User } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SelectInput } from '@/modules/academics/form-kit';
import { useSectionOptions } from '@/modules/academics/lookups';
import { toast } from '@/components/ui/toaster';
import { TimetableSlotFormDialog } from './TimetableSlotFormDialog';
import { useTimetableSlots, useDeleteTimetableSlot } from './hooks';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { TimetableSlot } from '@/types/api';

const DAYS = [
  { value: 0, label: 'Monday' },
  { value: 1, label: 'Tuesday' },
  { value: 2, label: 'Wednesday' },
  { value: 3, label: 'Thursday' },
  { value: 4, label: 'Friday' },
  { value: 5, label: 'Saturday' },
  { value: 6, label: 'Sunday' },
];

/** Trim a stored HH:MM:SS to HH:MM for display. */
function displayTime(value: string): string {
  return value.slice(0, 5);
}

export function TimetablePage() {
  const { has } = usePermissions();
  const canCreate = has(PERMISSIONS.timetableCreate);
  const canDelete = has(PERMISSIONS.timetableDelete);

  const sections = useSectionOptions();
  const sectionOptions = useMemo(
    () =>
      (sections.data ?? []).map((s) => ({
        value: s.id,
        label: `${s.name} (${s.code})`,
      })),
    [sections.data],
  );

  const [sectionId, setSectionId] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<TimetableSlot | null>(null);

  const { data, isLoading, isFetching } = useTimetableSlots({
    page: 1,
    page_size: 100,
    section_id: sectionId || undefined,
  });
  const deleteMut = useDeleteTimetableSlot();

  const slots = sectionId ? (data?.items ?? []) : [];

  const slotsByDay = useMemo(() => {
    const map = new Map<number, TimetableSlot[]>();
    for (const day of DAYS) map.set(day.value, []);
    for (const slot of slots) {
      const list = map.get(slot.day_of_week);
      if (list) list.push(slot);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.start_time.localeCompare(b.start_time));
    }
    return map;
  }, [slots]);

  const confirmDelete = () => {
    if (!toDelete) return;
    deleteMut.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success('Slot removed');
        setToDelete(null);
      },
      onError: (err) =>
        toast.error('Delete failed', { description: getErrorMessage(err) }),
    });
  };

  const loading = !!sectionId && (isLoading || (isFetching && !data));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Timetable"
        description="Weekly class schedule per section with conflict checks."
        actions={
          sectionId && canCreate ? (
            <Button variant="gradient" onClick={() => setFormOpen(true)}>
              <Plus className="size-4" />
              Add slot
            </Button>
          ) : undefined
        }
      />

      <div className="sm:max-w-sm">
        <SelectInput
          value={sectionId}
          onChange={setSectionId}
          options={sectionOptions}
          placeholder="Select a section…"
        />
      </div>

      {!sectionId ? (
        <EmptyState
          icon={CalendarClock}
          title="Pick a section"
          description="Choose a section above to view and manage its weekly timetable."
        />
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {DAYS.map((day) => (
            <div
              key={day.value}
              className="h-40 animate-pulse rounded-xl border border-border bg-muted/30"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {DAYS.map((day) => {
            const daySlots = slotsByDay.get(day.value) ?? [];
            return (
              <section
                key={day.value}
                className="flex flex-col rounded-xl border border-border bg-card"
              >
                <header className="flex items-center justify-between border-b border-border px-4 py-3">
                  <h2 className="text-sm font-semibold">{day.label}</h2>
                  <Badge variant={daySlots.length ? 'default' : 'outline'}>
                    {daySlots.length}{' '}
                    {daySlots.length === 1 ? 'slot' : 'slots'}
                  </Badge>
                </header>

                {daySlots.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                    No classes scheduled.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {daySlots.map((slot) => (
                      <li key={slot.id} className="space-y-1.5 px-4 py-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-1">
                            <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
                              <Clock className="size-3.5" />
                              {displayTime(slot.start_time)}–
                              {displayTime(slot.end_time)}
                            </p>
                            <p className="truncate text-sm font-medium text-foreground">
                              {slot.subject?.name ?? 'Subject'}
                            </p>
                            {slot.label && (
                              <p className="truncate text-xs text-muted-foreground">
                                {slot.label}
                              </p>
                            )}
                          </div>
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Remove slot"
                              onClick={() => setToDelete(slot)}
                            >
                              <Trash2 className="size-4 text-destructive" />
                            </Button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <User className="size-3.5" />
                            {slot.teacher?.full_name ?? 'Unassigned'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3.5" />
                            {slot.room?.name ?? 'No room'}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      {sectionId && (
        <TimetableSlotFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          sectionId={sectionId}
        />
      )}
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Remove slot?"
        description={
          <>
            This will remove the{' '}
            <span className="font-medium text-foreground">
              {toDelete?.subject?.name ?? 'selected'}
            </span>{' '}
            slot from the timetable.
          </>
        }
        confirmLabel="Remove"
        destructive
        loading={deleteMut.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
