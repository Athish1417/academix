"""Hostel allocation business logic: allocate/vacate with unified billing."""
from __future__ import annotations

import uuid
from datetime import date
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.hostel_allocation import HostelAllocation
from app.models.student_fee_assignment import StudentFeeAssignment
from app.repositories.hostel_allocation_repo import HostelAllocationRepository
from app.repositories.hostel_bed_repo import HostelBedRepository
from app.repositories.student_repo import StudentRepository
from app.schemas.hostel_allocation import AllocationCreate, VacateIn


class HostelAllocationService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.allocations = HostelAllocationRepository(db)
        self.beds = HostelBedRepository(db)
        self.students = StudentRepository(db)

    async def list_allocations(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        student_id: Optional[uuid.UUID] = None,
        hostel_bed_id: Optional[uuid.UUID] = None,
        status: Optional[str] = None,
    ) -> tuple[list[HostelAllocation], int]:
        rows, total = await self.allocations.list_and_count(
            institution_id=institution_id,
            filters={
                "student_id": student_id,
                "hostel_bed_id": hostel_bed_id,
                "status": status,
            },
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_allocation(
        self, allocation_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> HostelAllocation:
        allocation = await self.allocations.get(
            allocation_id, institution_id=institution_id
        )
        if allocation is None:
            raise NotFoundException("Hostel allocation not found")
        return allocation

    async def allocate(
        self,
        payload: AllocationCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> HostelAllocation:
        student = await self.students.get(
            payload.student_id, institution_id=institution_id
        )
        if student is None:
            raise ValidationException(
                "Unknown student_id",
                details=[{"field": "student_id", "message": "Unknown student id"}],
            )
        bed = await self.beds.get(payload.hostel_bed_id, institution_id=institution_id)
        if bed is None:
            raise ValidationException(
                "Unknown hostel_bed_id",
                details=[
                    {"field": "hostel_bed_id", "message": "Unknown hostel bed id"}
                ],
            )
        if bed.status != "available":
            raise ConflictException("Bed is already occupied")
        if await self.allocations.active_for_student(
            payload.student_id, institution_id=institution_id
        ):
            raise ConflictException(
                "Student already has an active hostel allocation"
            )

        fee = payload.fee_amount or 0.0
        allocation = HostelAllocation(
            student_id=payload.student_id,
            hostel_bed_id=payload.hostel_bed_id,
            allocated_date=payload.allocated_date or date.today(),
            status="active",
            fee_amount=fee,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.allocations.add(allocation)

        # Mark the bed occupied.
        bed.status = "occupied"
        bed.updated_by = actor_id

        # Unified billing: raise a student fee assignment for the hostel charge.
        if payload.fee_amount and payload.fee_amount > 0:
            assignment = StudentFeeAssignment(
                student_id=payload.student_id,
                total_amount=payload.fee_amount,
                concession_amount=0.0,
                net_amount=payload.fee_amount,
                status="pending",
                source_module="hostel",
                source_ref_id=allocation.id,
                institution_id=institution_id,
                created_by=actor_id,
                updated_by=actor_id,
            )
            self.db.add(assignment)
            allocation.fee_amount = payload.fee_amount

        await self.db.flush()
        return await self.get_allocation(allocation.id, institution_id=institution_id)

    async def vacate(
        self,
        allocation_id: uuid.UUID,
        payload: VacateIn,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> HostelAllocation:
        allocation = await self.get_allocation(
            allocation_id, institution_id=institution_id
        )
        if allocation.status == "vacated":
            raise ConflictException("Allocation is already vacated")

        allocation.status = "vacated"
        allocation.vacated_date = payload.vacated_date or date.today()
        allocation.updated_by = actor_id

        # Free the bed if it is still linked.
        if allocation.hostel_bed_id is not None:
            bed = await self.beds.get(
                allocation.hostel_bed_id, institution_id=institution_id
            )
            if bed is not None:
                bed.status = "available"
                bed.updated_by = actor_id

        await self.db.flush()
        return await self.get_allocation(allocation.id, institution_id=institution_id)

    async def delete_allocation(
        self,
        allocation_id: uuid.UUID,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> None:
        allocation = await self.get_allocation(
            allocation_id, institution_id=institution_id
        )
        await self.allocations.soft_delete(allocation, deleted_by=actor_id)
