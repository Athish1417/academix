"""Attendance business logic: daily/subject-wise records, bulk marking, summary."""
from __future__ import annotations

import uuid
from datetime import date
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.attendance_record import AttendanceRecord
from app.repositories.attendance_repo import AttendanceRepository
from app.repositories.section_repo import SectionRepository
from app.repositories.student_repo import StudentRepository
from app.repositories.subject_repo import SubjectRepository
from app.repositories.teacher_repo import TeacherRepository
from app.schemas.attendance import (
    AttendanceBulkMark,
    AttendanceRecordCreate,
    AttendanceRecordUpdate,
    AttendanceSummary,
)


class AttendanceService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.records = AttendanceRepository(db)
        self.students = StudentRepository(db)
        self.sections = SectionRepository(db)
        self.subjects = SubjectRepository(db)
        self.teachers = TeacherRepository(db)

    async def list_records(
        self, *, institution_id: uuid.UUID, params: PageParams,
        section_id: Optional[uuid.UUID] = None,
        student_id: Optional[uuid.UUID] = None,
        subject_id: Optional[uuid.UUID] = None,
        attendance_date: Optional[date] = None,
        status: Optional[str] = None,
    ) -> tuple[list[AttendanceRecord], int]:
        rows, total = await self.records.list_and_count(
            institution_id=institution_id,
            filters={
                "section_id": section_id,
                "student_id": student_id,
                "subject_id": subject_id,
                "attendance_date": attendance_date,
                "status": status,
            },
            sort=params.sort or "-attendance_date",
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_record(
        self, record_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> AttendanceRecord:
        record = await self.records.get(record_id, institution_id=institution_id)
        if record is None:
            raise NotFoundException("Attendance record not found")
        return record

    async def _require(self, repo, value, field, *, institution_id) -> None:
        if value is None:
            return
        if await repo.get(value, institution_id=institution_id) is None:
            raise ValidationException(
                f"Unknown {field}",
                details=[{"field": field, "message": f"Unknown {field}"}],
            )

    async def create_record(
        self, payload: AttendanceRecordCreate, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> AttendanceRecord:
        await self._require(self.students, payload.student_id, "student_id", institution_id=institution_id)
        await self._require(self.sections, payload.section_id, "section_id", institution_id=institution_id)
        await self._require(self.subjects, payload.subject_id, "subject_id", institution_id=institution_id)
        await self._require(self.teachers, payload.marked_by_teacher_id, "marked_by_teacher_id", institution_id=institution_id)
        existing = await self.records.get_for(
            institution_id=institution_id,
            student_id=payload.student_id,
            attendance_date=payload.attendance_date,
            subject_id=payload.subject_id,
        )
        if existing is not None:
            raise ConflictException(
                "Attendance already recorded for this student, date and subject"
            )
        record = AttendanceRecord(
            student_id=payload.student_id,
            section_id=payload.section_id,
            subject_id=payload.subject_id,
            marked_by_teacher_id=payload.marked_by_teacher_id,
            attendance_date=payload.attendance_date,
            status=payload.status.value,
            remarks=payload.remarks,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.records.add(record)
        return await self.get_record(record.id, institution_id=institution_id)

    async def update_record(
        self, record_id: uuid.UUID, payload: AttendanceRecordUpdate, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> AttendanceRecord:
        record = await self.get_record(record_id, institution_id=institution_id)
        if payload.status is not None:
            record.status = payload.status.value
        if payload.remarks is not None:
            record.remarks = payload.remarks
        if payload.marked_by_teacher_id is not None:
            await self._require(
                self.teachers, payload.marked_by_teacher_id,
                "marked_by_teacher_id", institution_id=institution_id,
            )
            record.marked_by_teacher_id = payload.marked_by_teacher_id
        record.updated_by = actor_id
        await self.db.flush()
        return await self.get_record(record.id, institution_id=institution_id)

    async def delete_record(
        self, record_id: uuid.UUID, *, institution_id: uuid.UUID, actor_id: uuid.UUID
    ) -> None:
        record = await self.get_record(record_id, institution_id=institution_id)
        await self.records.soft_delete(record, deleted_by=actor_id)

    async def bulk_mark(
        self, payload: AttendanceBulkMark, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> list[AttendanceRecord]:
        """Upsert attendance for every entry (daily if subject_id is None)."""
        await self._require(self.sections, payload.section_id, "section_id", institution_id=institution_id)
        await self._require(self.subjects, payload.subject_id, "subject_id", institution_id=institution_id)
        await self._require(self.teachers, payload.marked_by_teacher_id, "marked_by_teacher_id", institution_id=institution_id)

        result_ids: list[uuid.UUID] = []
        for entry in payload.entries:
            if await self.students.get(entry.student_id, institution_id=institution_id) is None:
                raise ValidationException(
                    "One or more student_ids are invalid",
                    details=[{"field": "student_id", "message": "Unknown student id"}],
                )
            existing = await self.records.get_for(
                institution_id=institution_id,
                student_id=entry.student_id,
                attendance_date=payload.attendance_date,
                subject_id=payload.subject_id,
            )
            if existing is not None:
                existing.status = entry.status.value
                existing.remarks = entry.remarks
                existing.section_id = payload.section_id
                existing.marked_by_teacher_id = payload.marked_by_teacher_id
                existing.updated_by = actor_id
                result_ids.append(existing.id)
            else:
                record = AttendanceRecord(
                    student_id=entry.student_id,
                    section_id=payload.section_id,
                    subject_id=payload.subject_id,
                    marked_by_teacher_id=payload.marked_by_teacher_id,
                    attendance_date=payload.attendance_date,
                    status=entry.status.value,
                    remarks=entry.remarks,
                    institution_id=institution_id,
                    created_by=actor_id,
                    updated_by=actor_id,
                )
                self.db.add(record)
                await self.db.flush()
                result_ids.append(record.id)
        await self.db.flush()
        return [
            await self.get_record(rid, institution_id=institution_id)
            for rid in result_ids
        ]

    async def summary(
        self, *, institution_id: uuid.UUID,
        section_id: Optional[uuid.UUID] = None,
        student_id: Optional[uuid.UUID] = None,
        subject_id: Optional[uuid.UUID] = None,
        date_from: Optional[date] = None,
        date_to: Optional[date] = None,
    ) -> AttendanceSummary:
        counts = await self.records.status_counts(
            institution_id=institution_id,
            section_id=section_id, student_id=student_id, subject_id=subject_id,
            date_from=date_from, date_to=date_to,
        )
        return AttendanceSummary(
            total=sum(counts.values()),
            present=counts.get("present", 0),
            absent=counts.get("absent", 0),
            late=counts.get("late", 0),
            excused=counts.get("excused", 0),
            half_day=counts.get("half_day", 0),
        )
