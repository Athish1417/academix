"""Timetable business logic with teacher/room/section conflict validation."""
from __future__ import annotations

import uuid
from datetime import time
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.timetable_slot import TimetableSlot
from app.repositories.room_repo import RoomRepository
from app.repositories.section_repo import SectionRepository
from app.repositories.subject_repo import SubjectRepository
from app.repositories.teacher_repo import TeacherRepository
from app.repositories.timetable_repo import TimetableRepository
from app.schemas.timetable import TimetableSlotCreate, TimetableSlotUpdate


class TimetableService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.slots = TimetableRepository(db)
        self.sections = SectionRepository(db)
        self.subjects = SubjectRepository(db)
        self.teachers = TeacherRepository(db)
        self.rooms = RoomRepository(db)

    async def list_slots(
        self, *, institution_id: uuid.UUID, params: PageParams,
        section_id: Optional[uuid.UUID] = None,
        teacher_id: Optional[uuid.UUID] = None,
        room_id: Optional[uuid.UUID] = None,
        day_of_week: Optional[int] = None,
    ) -> tuple[list[TimetableSlot], int]:
        rows, total = await self.slots.list_and_count(
            institution_id=institution_id,
            filters={
                "section_id": section_id,
                "teacher_id": teacher_id,
                "room_id": room_id,
                "day_of_week": day_of_week,
            },
            sort=params.sort or "day_of_week",
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_slot(
        self, slot_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> TimetableSlot:
        slot = await self.slots.get(slot_id, institution_id=institution_id)
        if slot is None:
            raise NotFoundException("Timetable slot not found")
        return slot

    async def _validate_refs(
        self, *, institution_id: uuid.UUID,
        section_id: uuid.UUID, subject_id: uuid.UUID,
        teacher_id: Optional[uuid.UUID], room_id: Optional[uuid.UUID],
    ) -> None:
        checks = [
            (self.sections, section_id, "section_id"),
            (self.subjects, subject_id, "subject_id"),
        ]
        if teacher_id is not None:
            checks.append((self.teachers, teacher_id, "teacher_id"))
        if room_id is not None:
            checks.append((self.rooms, room_id, "room_id"))
        for repo, value, field in checks:
            if await repo.get(value, institution_id=institution_id) is None:
                raise ValidationException(
                    f"Unknown {field}",
                    details=[{"field": field, "message": f"Unknown {field}"}],
                )

    async def _check_conflicts(
        self, *, institution_id: uuid.UUID, day_of_week: int,
        start_time: time, end_time: time, section_id: uuid.UUID,
        teacher_id: Optional[uuid.UUID], room_id: Optional[uuid.UUID],
        exclude_id: Optional[uuid.UUID] = None,
    ) -> None:
        conflicts = await self.slots.find_conflicts(
            institution_id=institution_id,
            day_of_week=day_of_week,
            start_time=start_time,
            end_time=end_time,
            section_id=section_id,
            teacher_id=teacher_id,
            room_id=room_id,
            exclude_id=exclude_id,
        )
        if not conflicts:
            return
        reasons: list[str] = []
        for c in conflicts:
            if c.section_id == section_id:
                reasons.append("section is already scheduled")
            if teacher_id is not None and c.teacher_id == teacher_id:
                reasons.append("teacher is already booked")
            if room_id is not None and c.room_id == room_id:
                reasons.append("room is already booked")
        raise ConflictException(
            "Timetable conflict: " + "; ".join(sorted(set(reasons)))
            + " during this time slot"
        )

    async def create_slot(
        self, payload: TimetableSlotCreate, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> TimetableSlot:
        await self._validate_refs(
            institution_id=institution_id,
            section_id=payload.section_id, subject_id=payload.subject_id,
            teacher_id=payload.teacher_id, room_id=payload.room_id,
        )
        await self._check_conflicts(
            institution_id=institution_id,
            day_of_week=int(payload.day_of_week),
            start_time=payload.start_time, end_time=payload.end_time,
            section_id=payload.section_id,
            teacher_id=payload.teacher_id, room_id=payload.room_id,
        )
        slot = TimetableSlot(
            section_id=payload.section_id,
            subject_id=payload.subject_id,
            teacher_id=payload.teacher_id,
            room_id=payload.room_id,
            academic_year_id=payload.academic_year_id,
            day_of_week=int(payload.day_of_week),
            start_time=payload.start_time,
            end_time=payload.end_time,
            label=payload.label,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.slots.add(slot)
        return await self.get_slot(slot.id, institution_id=institution_id)

    async def update_slot(
        self, slot_id: uuid.UUID, payload: TimetableSlotUpdate, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> TimetableSlot:
        slot = await self.get_slot(slot_id, institution_id=institution_id)

        section_id = payload.section_id or slot.section_id
        subject_id = payload.subject_id or slot.subject_id
        teacher_id = payload.teacher_id if payload.teacher_id is not None else slot.teacher_id
        room_id = payload.room_id if payload.room_id is not None else slot.room_id
        day_of_week = int(payload.day_of_week) if payload.day_of_week is not None else slot.day_of_week
        start_time = payload.start_time or slot.start_time
        end_time = payload.end_time or slot.end_time

        if end_time <= start_time:
            raise ValidationException(
                "end_time must be after start_time",
                details=[{"field": "end_time", "message": "must be after start_time"}],
            )
        await self._validate_refs(
            institution_id=institution_id,
            section_id=section_id, subject_id=subject_id,
            teacher_id=teacher_id, room_id=room_id,
        )
        await self._check_conflicts(
            institution_id=institution_id, day_of_week=day_of_week,
            start_time=start_time, end_time=end_time, section_id=section_id,
            teacher_id=teacher_id, room_id=room_id, exclude_id=slot.id,
        )

        slot.section_id = section_id
        slot.subject_id = subject_id
        slot.teacher_id = teacher_id
        slot.room_id = room_id
        slot.day_of_week = day_of_week
        slot.start_time = start_time
        slot.end_time = end_time
        if payload.academic_year_id is not None:
            slot.academic_year_id = payload.academic_year_id
        if payload.label is not None:
            slot.label = payload.label
        if payload.is_active is not None:
            slot.is_active = payload.is_active
        slot.updated_by = actor_id
        await self.db.flush()
        return await self.get_slot(slot.id, institution_id=institution_id)

    async def delete_slot(
        self, slot_id: uuid.UUID, *, institution_id: uuid.UUID, actor_id: uuid.UUID
    ) -> None:
        slot = await self.get_slot(slot_id, institution_id=institution_id)
        await self.slots.soft_delete(slot, deleted_by=actor_id)
