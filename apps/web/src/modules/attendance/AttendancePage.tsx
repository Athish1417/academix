import { useMemo, useState } from 'react';
import { CalendarCheck, CheckCheck, Save } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from '@/components/ui/toaster';
import { Field, SelectInput, humanizeEnum } from '@/modules/academics/form-kit';
import {
  useSectionOptions,
  useSubjectOptions,
  useTeacherOptions,
  useStudentOptions,
  useOperationsEnums,
} from '@/modules/academics/lookups';
import { useBulkMarkAttendance, useAttendanceSummary } from './hooks';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { AttendanceStatus, Student } from '@/types/api';

const today = () => new Date().toISOString().slice(0, 10);

export function AttendancePage() {
  const { has } = usePermissions();
  const canCreate = has(PERMISSIONS.attendanceCreate);

  const [sectionId, setSectionId] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(today);
  const [subjectId, setSubjectId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [statusMap, setStatusMap] = useState<Record<string, AttendanceStatus>>(
    {},
  );

  const sections = useSectionOptions();
  const subjects = useSubjectOptions();
  const teachers = useTeacherOptions();
  const students = useStudentOptions();
  const opsEnums = useOperationsEnums();

  const bulkMark = useBulkMarkAttendance();
  const summary = useAttendanceSummary({ section_id: sectionId }, !!sectionId);

  const sectionOptions = useMemo(
    () =>
      (sections.data ?? []).map((s) => ({
        value: s.id,
        label: `${s.name} (${s.code})`,
      })),
    [sections.data],
  );

  const subjectOptions = useMemo(
    () =>
      (subjects.data ?? []).map((s) => ({ value: s.id, label: s.name })),
    [subjects.data],
  );

  const teacherOptions = useMemo(
    () =>
      (teachers.data ?? []).map((t) => ({ value: t.id, label: t.full_name })),
    [teachers.data],
  );

  const statusOptions = useMemo(
    () =>
      (opsEnums.data?.attendance_statuses ?? []).map((s) => ({
        value: s,
        label: humanizeEnum(s),
      })),
    [opsEnums.data],
  );

  const roster = useMemo<Student[]>(
    () =>
      (students.data ?? []).filter((s) => s.section_id === sectionId),
    [students.data, sectionId],
  );

  const chosen = !!sectionId && !!attendanceDate;

  const statusFor = (id: string): AttendanceStatus => statusMap[id] ?? 'present';

  const markAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    for (const s of roster) next[s.id] = 'present';
    setStatusMap(next);
  };

  const handleSave = () => {
    bulkMark.mutate(
      {
        section_id: sectionId,
        attendance_date: attendanceDate,
        subject_id: subjectId || null,
        marked_by_teacher_id: teacherId || null,
        entries: roster.map((s) => ({
          student_id: s.id,
          status: statusFor(s.id),
        })),
      },
      {
        onSuccess: () => toast.success('Attendance saved'),
        onError: (err) =>
          toast.error('Save failed', { description: getErrorMessage(err) }),
      },
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        description="Mark daily or subject-wise attendance for a section."
      />

      <div className="grid gap-4 rounded-xl border border-border bg-card p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Section">
          <SelectInput
            value={sectionId}
            onChange={setSectionId}
            options={sectionOptions}
            placeholder="Select a section…"
          />
        </Field>
        <Field label="Date">
          <Input
            type="date"
            value={attendanceDate}
            onChange={(e) => setAttendanceDate(e.target.value)}
          />
        </Field>
        <Field label="Subject">
          <SelectInput
            value={subjectId}
            onChange={setSubjectId}
            options={subjectOptions}
            emptyLabel="Daily (no subject)"
          />
        </Field>
        <Field label="Marked by">
          <SelectInput
            value={teacherId}
            onChange={setTeacherId}
            options={teacherOptions}
            emptyLabel="Unspecified"
          />
        </Field>
      </div>

      {chosen && summary.data && (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="success">Present {summary.data.present}</Badge>
          <Badge variant="destructive">Absent {summary.data.absent}</Badge>
          <Badge variant="warning">Late {summary.data.late}</Badge>
        </div>
      )}

      {!chosen ? (
        <EmptyState
          icon={CalendarCheck}
          title="Pick a section and date"
          description="Choose a section and a date to load its roster and start marking attendance."
        />
      ) : roster.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
          {students.isLoading
            ? 'Loading students…'
            : 'No students are enrolled in this section.'}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {roster.length} student{roster.length === 1 ? '' : 's'}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={markAllPresent}>
                <CheckCheck className="size-4" />
                Mark all present
              </Button>
              {canCreate && (
                <Button
                  variant="gradient"
                  onClick={handleSave}
                  loading={bulkMark.isPending}
                >
                  <Save className="size-4" />
                  Save attendance
                </Button>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Student</TableHead>
                  <TableHead className="w-56">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roster.map((s) => (
                  <TableRow key={s.id} className="hover:bg-muted/50">
                    <TableCell>
                      <p className="font-medium text-foreground">
                        {s.full_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {s.admission_number}
                      </p>
                    </TableCell>
                    <TableCell>
                      <SelectInput
                        value={statusFor(s.id)}
                        onChange={(v) =>
                          setStatusMap((prev) => ({
                            ...prev,
                            [s.id]: v as AttendanceStatus,
                          }))
                        }
                        options={statusOptions}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}
