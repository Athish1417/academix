"""Calendar event business logic: optional academic-year FK rules."""
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.calendar_event import CalendarEvent
from app.repositories.academic_year_repo import AcademicYearRepository
from app.repositories.calendar_event_repo import CalendarEventRepository
from app.schemas.calendar_event import CalendarEventCreate, CalendarEventUpdate

_SEARCH_FIELDS = ("title",)


class CalendarEventService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.events = CalendarEventRepository(db)
        self.years = AcademicYearRepository(db)

    async def list_calendar_events(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        event_type: Optional[str] = None,
        is_holiday: Optional[bool] = None,
        academic_year_id: Optional[uuid.UUID] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[CalendarEvent], int]:
        rows, total = await self.events.list_and_count(
            institution_id=institution_id,
            filters={
                "event_type": event_type,
                "is_holiday": is_holiday,
                "academic_year_id": academic_year_id,
                "is_active": is_active,
            },
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort or "-start_date",
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_calendar_event(
        self, event_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> CalendarEvent:
        event = await self.events.get(event_id, institution_id=institution_id)
        if event is None:
            raise NotFoundException("Calendar event not found")
        return event

    async def _validate_academic_year(
        self, academic_year_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if academic_year_id is None:
            return
        if await self.years.get(academic_year_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown academic_year_id",
                details=[
                    {"field": "academic_year_id", "message": "Unknown academic year id"}
                ],
            )

    async def create_calendar_event(
        self,
        payload: CalendarEventCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> CalendarEvent:
        await self._validate_academic_year(
            payload.academic_year_id, institution_id=institution_id
        )

        event = CalendarEvent(
            title=payload.title,
            description=payload.description,
            event_type=payload.event_type.value,
            start_date=payload.start_date,
            end_date=payload.end_date,
            is_holiday=payload.is_holiday,
            academic_year_id=payload.academic_year_id,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.events.add(event)
        return await self.get_calendar_event(event.id, institution_id=institution_id)

    async def update_calendar_event(
        self,
        event_id: uuid.UUID,
        payload: CalendarEventUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> CalendarEvent:
        event = await self.get_calendar_event(event_id, institution_id=institution_id)

        if payload.title is not None:
            event.title = payload.title
        if payload.description is not None:
            event.description = payload.description
        if payload.event_type is not None:
            event.event_type = payload.event_type.value
        if payload.start_date is not None:
            event.start_date = payload.start_date
        if payload.end_date is not None:
            event.end_date = payload.end_date
        if payload.is_holiday is not None:
            event.is_holiday = payload.is_holiday
        if payload.academic_year_id is not None:
            await self._validate_academic_year(
                payload.academic_year_id, institution_id=institution_id
            )
            event.academic_year_id = payload.academic_year_id
        if payload.is_active is not None:
            event.is_active = payload.is_active

        event.updated_by = actor_id
        await self.db.flush()
        return await self.get_calendar_event(event.id, institution_id=institution_id)

    async def delete_calendar_event(
        self,
        event_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        event = await self.get_calendar_event(event_id, institution_id=institution_id)
        await self.events.soft_delete(event, deleted_by=actor_id)
