"""Attendance data access."""
from __future__ import annotations

import uuid
from datetime import date
from typing import Optional, Sequence

from sqlalchemy import func, select

from app.models.attendance_record import AttendanceRecord
from app.repositories.base import BaseRepository


class AttendanceRepository(BaseRepository[AttendanceRecord]):
    model = AttendanceRecord

    async def get_for(
        self,
        *,
        institution_id: uuid.UUID,
        student_id: uuid.UUID,
        attendance_date: date,
        subject_id: Optional[uuid.UUID],
    ) -> Optional[AttendanceRecord]:
        stmt = select(AttendanceRecord).where(
            AttendanceRecord.institution_id == institution_id,
            AttendanceRecord.student_id == student_id,
            AttendanceRecord.attendance_date == attendance_date,
            AttendanceRecord.deleted_at.is_(None),
        )
        if subject_id is None:
            stmt = stmt.where(AttendanceRecord.subject_id.is_(None))
        else:
            stmt = stmt.where(AttendanceRecord.subject_id == subject_id)
        return (await self.db.execute(stmt)).scalars().first()

    async def status_counts(
        self,
        *,
        institution_id: uuid.UUID,
        section_id: Optional[uuid.UUID] = None,
        student_id: Optional[uuid.UUID] = None,
        subject_id: Optional[uuid.UUID] = None,
        date_from: Optional[date] = None,
        date_to: Optional[date] = None,
    ) -> dict[str, int]:
        stmt = select(AttendanceRecord.status, func.count()).where(
            AttendanceRecord.institution_id == institution_id,
            AttendanceRecord.deleted_at.is_(None),
        )
        if section_id is not None:
            stmt = stmt.where(AttendanceRecord.section_id == section_id)
        if student_id is not None:
            stmt = stmt.where(AttendanceRecord.student_id == student_id)
        if subject_id is not None:
            stmt = stmt.where(AttendanceRecord.subject_id == subject_id)
        if date_from is not None:
            stmt = stmt.where(AttendanceRecord.attendance_date >= date_from)
        if date_to is not None:
            stmt = stmt.where(AttendanceRecord.attendance_date <= date_to)
        stmt = stmt.group_by(AttendanceRecord.status)
        rows: Sequence = (await self.db.execute(stmt)).all()
        return {row[0]: int(row[1]) for row in rows}
