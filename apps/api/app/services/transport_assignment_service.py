"""Transport assignment business logic + unified billing bridge.

Assigning a student to a route creates a TransportAssignment and, when a
fee is supplied, an accompanying StudentFeeAssignment tagged with
`source_module='transport'` so the charge flows through unified billing.
"""
from __future__ import annotations

import uuid
from datetime import date
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.student_fee_assignment import StudentFeeAssignment
from app.models.transport_assignment import TransportAssignment
from app.repositories.route_repo import RouteRepository
from app.repositories.route_stop_repo import RouteStopRepository
from app.repositories.student_repo import StudentRepository
from app.repositories.transport_assignment_repo import TransportAssignmentRepository
from app.schemas.transport_assignment import AssignmentCreate, CancelIn


class TransportAssignmentService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.assignments = TransportAssignmentRepository(db)
        self.students = StudentRepository(db)
        self.routes = RouteRepository(db)
        self.stops = RouteStopRepository(db)

    async def list_assignments(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        student_id: Optional[uuid.UUID] = None,
        route_id: Optional[uuid.UUID] = None,
        status: Optional[str] = None,
    ) -> tuple[list[TransportAssignment], int]:
        rows, total = await self.assignments.list_and_count(
            institution_id=institution_id,
            filters={
                "student_id": student_id,
                "route_id": route_id,
                "status": status,
            },
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_assignment(
        self, assignment_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> TransportAssignment:
        assignment = await self.assignments.get(
            assignment_id, institution_id=institution_id
        )
        if assignment is None:
            raise NotFoundException("Transport assignment not found")
        return assignment

    async def assign(
        self,
        payload: AssignmentCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> TransportAssignment:
        student = await self.students.get(
            payload.student_id, institution_id=institution_id
        )
        if student is None:
            raise ValidationException(
                "Unknown student_id",
                details=[{"field": "student_id", "message": "Unknown student id"}],
            )
        route = await self.routes.get(payload.route_id, institution_id=institution_id)
        if route is None:
            raise ValidationException(
                "Unknown route_id",
                details=[{"field": "route_id", "message": "Unknown route id"}],
            )
        if payload.route_stop_id is not None:
            stop = await self.stops.get(
                payload.route_stop_id, institution_id=institution_id
            )
            if stop is None or stop.route_id != payload.route_id:
                raise ValidationException(
                    "Unknown route_stop_id",
                    details=[
                        {"field": "route_stop_id", "message": "Unknown route stop id"}
                    ],
                )

        existing = await self.assignments.active_for_student(
            payload.student_id, institution_id=institution_id
        )
        if existing is not None:
            raise ConflictException(
                "Student already has an active transport assignment"
            )

        assignment = TransportAssignment(
            student_id=payload.student_id,
            route_id=payload.route_id,
            route_stop_id=payload.route_stop_id,
            start_date=payload.start_date or date.today(),
            status="active",
            fee_amount=0.0,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.assignments.add(assignment)

        # ----- Unified billing ----- #
        if payload.fee_amount and payload.fee_amount > 0:
            fee = StudentFeeAssignment(
                student_id=payload.student_id,
                total_amount=payload.fee_amount,
                concession_amount=0.0,
                net_amount=payload.fee_amount,
                status="pending",
                source_module="transport",
                source_ref_id=assignment.id,
                institution_id=institution_id,
                created_by=actor_id,
                updated_by=actor_id,
            )
            self.db.add(fee)
            await self.db.flush()
            assignment.fee_amount = payload.fee_amount
            await self.db.flush()

        return await self.get_assignment(assignment.id, institution_id=institution_id)

    async def cancel(
        self,
        assignment_id: uuid.UUID,
        payload: CancelIn,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> TransportAssignment:
        assignment = await self.get_assignment(
            assignment_id, institution_id=institution_id
        )
        if assignment.status == "cancelled":
            raise ConflictException("Transport assignment is already cancelled")

        assignment.status = "cancelled"
        assignment.end_date = payload.end_date or date.today()
        assignment.updated_by = actor_id
        await self.db.flush()
        return await self.get_assignment(assignment.id, institution_id=institution_id)

    async def delete_assignment(
        self,
        assignment_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        assignment = await self.get_assignment(
            assignment_id, institution_id=institution_id
        )
        await self.assignments.soft_delete(assignment, deleted_by=actor_id)
