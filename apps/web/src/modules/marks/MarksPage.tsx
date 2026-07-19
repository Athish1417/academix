/** Marks & Reports: bulk exam mark entry and per-student report cards. */
import { useMemo, useState } from 'react';
import { ListChecks } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { Field, SelectInput } from '@/modules/academics/form-kit';
import { useExamOptions, useStudentOptions } from '@/modules/academics/lookups';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/components/ui/toaster';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { getErrorMessage } from '@/utils/guards';
import type { ExamSchedule } from '@/types/api';
import { useEnterMarks, useExamSchedulesList, useReportCard } from './hooks';

export function MarksPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Marks & Reports"
        description="Enter exam marks and view student report cards."
      />
      <Tabs defaultValue="enter">
        <TabsList>
          <TabsTrigger value="enter">Enter Marks</TabsTrigger>
          <TabsTrigger value="report">Report Card</TabsTrigger>
        </TabsList>
        <TabsContent value="enter">
          <EnterMarksTab />
        </TabsContent>
        <TabsContent value="report">
          <ReportCardTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Enter Marks                                                         */
/* ------------------------------------------------------------------ */

function scheduleLabel(sch: ExamSchedule): string {
  return `${sch.exam?.name ?? 'Exam'} · ${sch.subject?.name ?? 'Subject'} · ${sch.section?.name ?? 'Section'}`;
}

function EnterMarksTab() {
  const perms = usePermissions();
  const canCreate = perms.has(PERMISSIONS.markCreate);

  const schedulesQuery = useExamSchedulesList();
  const studentsQuery = useStudentOptions();
  const enterMarks = useEnterMarks();

  const [scheduleId, setScheduleId] = useState('');
  const [marksMap, setMarksMap] = useState<Record<string, string>>({});
  const [absent, setAbsent] = useState<Record<string, boolean>>({});

  const schedules = schedulesQuery.data ?? [];
  const schedule = useMemo(
    () => schedules.find((s) => s.id === scheduleId) ?? null,
    [schedules, scheduleId],
  );

  const scheduleOptions = useMemo(
    () => schedules.map((s) => ({ value: s.id, label: scheduleLabel(s) })),
    [schedules],
  );

  const roster = useMemo(() => {
    if (!schedule) return [];
    return (studentsQuery.data ?? []).filter(
      (s) => s.section_id === schedule.section_id,
    );
  }, [studentsQuery.data, schedule]);

  function handleSelectSchedule(id: string) {
    setScheduleId(id);
    setMarksMap({});
    setAbsent({});
  }

  function handleSave() {
    if (!schedule) return;
    const body = {
      exam_schedule_id: schedule.id,
      entries: roster.map((s) => ({
        student_id: s.id,
        marks_obtained: absent[s.id]
          ? null
          : marksMap[s.id] !== undefined && marksMap[s.id] !== ''
            ? Number(marksMap[s.id])
            : null,
        is_absent: !!absent[s.id],
      })),
    };
    enterMarks.mutate(body, {
      onSuccess: () => toast.success('Marks saved'),
      onError: (err) =>
        toast.error('Could not save marks', {
          description: getErrorMessage(err),
        }),
    });
  }

  return (
    <div className="space-y-5">
      <div className="max-w-xl">
        <Field label="Exam schedule" hint="Pick an exam · subject · section to load its roster.">
          <SelectInput
            value={scheduleId}
            onChange={handleSelectSchedule}
            options={scheduleOptions}
            placeholder={
              schedulesQuery.isLoading ? 'Loading schedules…' : 'Select a schedule…'
            }
            disabled={schedulesQuery.isLoading}
          />
        </Field>
      </div>

      {!schedule ? (
        <EmptyState
          icon={ListChecks}
          title="No schedule selected"
          description="Choose an exam schedule above to enter marks for its students."
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>Marks out of</span>
            <Badge variant="secondary">{schedule.max_marks}</Badge>
            <span>· Pass mark {schedule.pass_marks}</span>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Student</TableHead>
                  <TableHead className="w-40">Marks</TableHead>
                  <TableHead className="w-24 text-center">Absent</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roster.map((s) => {
                  const isAbsent = !!absent[s.id];
                  return (
                    <TableRow key={s.id}>
                      <TableCell>
                        <div className="font-medium text-foreground">
                          {s.full_name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {s.admission_number}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          max={schedule.max_marks}
                          value={marksMap[s.id] ?? ''}
                          disabled={isAbsent}
                          placeholder={isAbsent ? 'Absent' : '0'}
                          onChange={(e) =>
                            setMarksMap((prev) => ({
                              ...prev,
                              [s.id]: e.target.value,
                            }))
                          }
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Checkbox
                          checked={isAbsent}
                          onCheckedChange={(v) =>
                            setAbsent((prev) => ({ ...prev, [s.id]: v === true }))
                          }
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
                {roster.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={3} className="py-8 text-center text-sm text-muted-foreground">
                      No students found in this section.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {canCreate && (
            <div className="flex justify-end">
              <Button
                onClick={handleSave}
                loading={enterMarks.isPending}
                disabled={roster.length === 0}
              >
                Save marks
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Report Card                                                         */
/* ------------------------------------------------------------------ */

function ReportCardTab() {
  const examsQuery = useExamOptions();
  const studentsQuery = useStudentOptions();

  const [examId, setExamId] = useState('');
  const [studentId, setStudentId] = useState('');

  const examOptions = useMemo(
    () =>
      (examsQuery.data ?? []).map((e) => ({
        value: e.id,
        label: `${e.name} (${e.code})`,
      })),
    [examsQuery.data],
  );
  const studentOptions = useMemo(
    () =>
      (studentsQuery.data ?? []).map((s) => ({
        value: s.id,
        label: `${s.full_name} (${s.admission_number})`,
      })),
    [studentsQuery.data],
  );

  const bothSelected = !!examId && !!studentId;
  const reportQuery = useReportCard(examId, studentId, bothSelected);
  const report = reportQuery.data;

  const resultVariant = (result: string) =>
    result === 'pass' ? 'success' : result === 'fail' ? 'destructive' : 'secondary';

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 md:max-w-2xl">
        <Field label="Exam">
          <SelectInput
            value={examId}
            onChange={setExamId}
            options={examOptions}
            placeholder="Select an exam…"
          />
        </Field>
        <Field label="Student">
          <SelectInput
            value={studentId}
            onChange={setStudentId}
            options={studentOptions}
            placeholder="Select a student…"
          />
        </Field>
      </div>

      {!bothSelected ? (
        <EmptyState
          icon={ListChecks}
          title="Choose an exam and student"
          description="Select both an exam and a student to view their report card."
        />
      ) : reportQuery.isLoading ? (
        <EmptyState
          icon={ListChecks}
          title="Loading report card…"
          description="Fetching computed marks and grades."
        />
      ) : !report ? (
        <EmptyState
          icon={ListChecks}
          title="No report available"
          description="This student has no marks recorded for the selected exam yet."
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">{report.student.full_name}</h2>
              <p className="text-sm text-muted-foreground">
                {report.exam_name} · {report.student.admission_number}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {report.overall_grade && (
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">Grade</div>
                  <div className="text-base font-semibold">{report.overall_grade}</div>
                </div>
              )}
              <div className="text-right">
                <div className="text-xs text-muted-foreground">Percentage</div>
                <div className="text-base font-semibold">{report.percentage}%</div>
              </div>
              <Badge variant={resultVariant(report.result)} className="capitalize">
                {report.result}
              </Badge>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Subject</TableHead>
                  <TableHead className="text-right">Max</TableHead>
                  <TableHead className="text-right">Obtained</TableHead>
                  <TableHead className="text-center">Grade</TableHead>
                  <TableHead className="text-center">Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.subjects.map((row) => (
                  <TableRow key={row.subject_id}>
                    <TableCell className="font-medium text-foreground">
                      {row.subject_name}
                    </TableCell>
                    <TableCell className="text-right">{row.max_marks}</TableCell>
                    <TableCell className="text-right">
                      {row.is_absent
                        ? 'Absent'
                        : (row.marks_obtained ?? '—')}
                    </TableCell>
                    <TableCell className="text-center">{row.grade ?? '—'}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant={row.passed ? 'success' : 'destructive'}>
                        {row.passed ? 'Pass' : 'Fail'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="border-t-2 border-border font-semibold hover:bg-transparent">
                  <TableCell>Total</TableCell>
                  <TableCell className="text-right">{report.total_max}</TableCell>
                  <TableCell className="text-right">{report.total_obtained}</TableCell>
                  <TableCell className="text-center">—</TableCell>
                  <TableCell className="text-center">{report.percentage}%</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}
