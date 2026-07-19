"""Student fee assignment business logic: billing, installments, balances."""
from __future__ import annotations

import uuid
from datetime import date
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.fee_installment import FeeInstallment
from app.models.student_fee_assignment import StudentFeeAssignment
from app.repositories.academic_year_repo import AcademicYearRepository
from app.repositories.concession_repo import ConcessionRepository
from app.repositories.fee_installment_repo import FeeInstallmentRepository
from app.repositories.fee_payment_repo import FeePaymentRepository
from app.repositories.fee_structure_repo import FeeStructureRepository
from app.repositories.student_fee_assignment_repo import StudentFeeAssignmentRepository
from app.repositories.student_repo import StudentRepository
from app.schemas.fee_installment import FeeInstallmentOut
from app.schemas.finance import FeeAssignmentStatus
from app.schemas.student_fee_assignment import (
    StudentFeeAssignmentCreate,
    StudentFeeAssignmentUpdate,
)


class StudentFeeAssignmentService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.assignments = StudentFeeAssignmentRepository(db)
        self.students = StudentRepository(db)
        self.structures = FeeStructureRepository(db)
        self.years = AcademicYearRepository(db)
        self.concessions = ConcessionRepository(db)
        self.installments = FeeInstallmentRepository(db)
        self.payments = FeePaymentRepository(db)

    async def build_out(self, assignment: StudentFeeAssignment):
        """Serialize an assignment with computed paid / balance / fine / installments."""
        from app.schemas.student_fee_assignment import StudentFeeAssignmentOut

        institution_id = assignment.institution_id
        paid = await self.payments.sum_paid(
            assignment.id, institution_id=institution_id
        )
        installments = await self.installments.list_for_assignment(
            assignment.id, institution_id=institution_id
        )

        fine_per_day = (
            assignment.fee_structure.fine_per_day
            if assignment.fee_structure is not None
            else 0.0
        )
        today = date.today()
        fine = 0.0
        any_overdue = False
        for inst in installments:
            if (
                inst.due_date is not None
                and inst.due_date < today
                and inst.status != "paid"
            ):
                any_overdue = True
                days_overdue = (today - inst.due_date).days
                fine += days_overdue * fine_per_day

        balance = assignment.net_amount - paid

        # Derive display status (do not mutate the stored record).
        if assignment.status == "cancelled":
            derived = "cancelled"
        elif balance <= 0:
            derived = "paid"
        elif paid > 0:
            derived = "partial"
        elif any_overdue:
            derived = "overdue"
        else:
            derived = "pending"

        out = StudentFeeAssignmentOut.model_validate(assignment)
        out.amount_paid = paid
        out.balance = balance
        out.fine = fine
        out.installments = [FeeInstallmentOut.model_validate(i) for i in installments]
        out.status = FeeAssignmentStatus(derived)
        return out

    async def list_assignments(
        self, *, institution_id: uuid.UUID, params: PageParams,
        student_id: Optional[uuid.UUID] = None,
        status: Optional[str] = None,
        source_module: Optional[str] = None,
    ) -> tuple[list[StudentFeeAssignment], int]:
        rows, total = await self.assignments.list_and_count(
            institution_id=institution_id,
            filters={
                "student_id": student_id,
                "status": status,
                "source_module": source_module,
            },
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_assignment(
        self, assignment_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> StudentFeeAssignment:
        assignment = await self.assignments.get(
            assignment_id, institution_id=institution_id
        )
        if assignment is None:
            raise NotFoundException("Student fee assignment not found")
        return assignment

    async def _require_student(
        self, student_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> None:
        if await self.students.get(student_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown student_id",
                details=[{"field": "student_id", "message": "Unknown student id"}],
            )

    async def _get_structure(
        self, fee_structure_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ):
        if fee_structure_id is None:
            return None
        structure = await self.structures.get(
            fee_structure_id, institution_id=institution_id
        )
        if structure is None:
            raise ValidationException(
                "Unknown fee_structure_id",
                details=[
                    {"field": "fee_structure_id", "message": "Unknown fee structure id"}
                ],
            )
        return structure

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

    async def _get_concession(
        self, concession_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ):
        if concession_id is None:
            return None
        concession = await self.concessions.get(
            concession_id, institution_id=institution_id
        )
        if concession is None:
            raise ValidationException(
                "Unknown concession_id",
                details=[
                    {"field": "concession_id", "message": "Unknown concession id"}
                ],
            )
        return concession

    @staticmethod
    def _concession_amount(concession, total: float) -> float:
        if concession is None:
            return 0.0
        if concession.concession_type == "percentage":
            return total * concession.value / 100
        return min(concession.value, total)

    async def create_assignment(
        self, payload: StudentFeeAssignmentCreate, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> StudentFeeAssignment:
        await self._require_student(payload.student_id, institution_id=institution_id)
        structure = await self._get_structure(
            payload.fee_structure_id, institution_id=institution_id
        )
        await self._validate_academic_year(
            payload.academic_year_id, institution_id=institution_id
        )
        concession = await self._get_concession(
            payload.concession_id, institution_id=institution_id
        )

        if payload.total_amount is not None:
            total = payload.total_amount
        elif structure is not None:
            total = sum(item.amount for item in structure.items)
        else:
            total = 0.0

        concession_amount = self._concession_amount(concession, total)
        net_amount = total - concession_amount

        assignment = StudentFeeAssignment(
            student_id=payload.student_id,
            fee_structure_id=payload.fee_structure_id,
            academic_year_id=payload.academic_year_id,
            concession_id=payload.concession_id,
            total_amount=total,
            concession_amount=concession_amount,
            net_amount=net_amount,
            status="pending",
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.assignments.add(assignment)

        if payload.installments:
            for inst in payload.installments:
                self.db.add(
                    FeeInstallment(
                        student_fee_assignment_id=assignment.id,
                        label=inst.label,
                        due_date=inst.due_date,
                        amount=inst.amount,
                        status="unpaid",
                        institution_id=institution_id,
                        created_by=actor_id,
                        updated_by=actor_id,
                    )
                )
        else:
            self.db.add(
                FeeInstallment(
                    student_fee_assignment_id=assignment.id,
                    label="Full",
                    amount=net_amount,
                    status="unpaid",
                    institution_id=institution_id,
                    created_by=actor_id,
                    updated_by=actor_id,
                )
            )
        await self.db.flush()
        return await self.get_assignment(assignment.id, institution_id=institution_id)

    async def update_assignment(
        self, assignment_id: uuid.UUID, payload: StudentFeeAssignmentUpdate, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> StudentFeeAssignment:
        assignment = await self.get_assignment(
            assignment_id, institution_id=institution_id
        )
        if payload.concession_id is not None:
            concession = await self._get_concession(
                payload.concession_id, institution_id=institution_id
            )
            assignment.concession_id = payload.concession_id
            concession_amount = self._concession_amount(
                concession, assignment.total_amount
            )
            assignment.concession_amount = concession_amount
            assignment.net_amount = assignment.total_amount - concession_amount
        if payload.status is not None:
            assignment.status = payload.status.value
        if payload.notes is not None:
            assignment.notes = payload.notes
        assignment.updated_by = actor_id
        await self.db.flush()
        return await self.get_assignment(assignment.id, institution_id=institution_id)

    async def delete_assignment(
        self, assignment_id: uuid.UUID, *, institution_id: uuid.UUID, actor_id: uuid.UUID
    ) -> None:
        assignment = await self.get_assignment(
            assignment_id, institution_id=institution_id
        )
        await self.assignments.soft_delete(assignment, deleted_by=actor_id)
