"""Fee payment business logic: recording payments, receipts, status rollups."""
from __future__ import annotations

import uuid
from datetime import date
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.fee_payment import FeePayment
from app.repositories.fee_installment_repo import FeeInstallmentRepository
from app.repositories.fee_payment_repo import FeePaymentRepository
from app.repositories.student_fee_assignment_repo import StudentFeeAssignmentRepository
from app.repositories.student_repo import StudentRepository
from app.schemas.fee_payment import FeePaymentCreate, ReceiptOut


class FeePaymentService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.payments = FeePaymentRepository(db)
        self.assignments = StudentFeeAssignmentRepository(db)
        self.installments = FeeInstallmentRepository(db)
        self.students = StudentRepository(db)

    @staticmethod
    def _generate_receipt_number() -> str:
        return f"RCP-{uuid.uuid4().hex[:10].upper()}"

    async def list_payments(
        self, *, institution_id: uuid.UUID, params: PageParams,
        assignment_id: Optional[uuid.UUID] = None,
    ) -> tuple[list[FeePayment], int]:
        rows, total = await self.payments.list_and_count(
            institution_id=institution_id,
            filters={"student_fee_assignment_id": assignment_id},
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_payment(
        self, payment_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> FeePayment:
        payment = await self.payments.get(payment_id, institution_id=institution_id)
        if payment is None:
            raise NotFoundException("Fee payment not found")
        return payment

    async def record_payment(
        self, payload: FeePaymentCreate, *,
        institution_id: uuid.UUID, actor_id: uuid.UUID,
    ) -> FeePayment:
        assignment = await self.assignments.get(
            payload.student_fee_assignment_id, institution_id=institution_id
        )
        if assignment is None:
            raise ValidationException(
                "Unknown student_fee_assignment_id",
                details=[
                    {
                        "field": "student_fee_assignment_id",
                        "message": "Unknown student fee assignment id",
                    }
                ],
            )

        installment = None
        if payload.installment_id is not None:
            installment = await self.installments.get(
                payload.installment_id, institution_id=institution_id
            )
            if (
                installment is None
                or installment.student_fee_assignment_id != assignment.id
            ):
                raise ValidationException(
                    "Unknown installment_id",
                    details=[
                        {"field": "installment_id", "message": "Unknown installment id"}
                    ],
                )

        payment = FeePayment(
            student_fee_assignment_id=assignment.id,
            installment_id=payload.installment_id,
            amount=payload.amount,
            payment_date=payload.payment_date or date.today(),
            method=payload.method.value,
            reference=payload.reference,
            receipt_number=self._generate_receipt_number(),
            status="completed",
            notes=payload.notes,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.payments.add(payment)

        # Roll up assignment status from total completed payments.
        paid = await self.payments.sum_paid(assignment.id, institution_id=institution_id)
        if paid >= assignment.net_amount:
            assignment.status = "paid"
        elif paid > 0:
            assignment.status = "partial"
        else:
            assignment.status = "pending"
        assignment.updated_by = actor_id

        if installment is not None:
            if payload.amount >= installment.amount:
                installment.status = "paid"
            else:
                installment.status = "partial"
            installment.updated_by = actor_id

        await self.db.flush()
        return await self.get_payment(payment.id, institution_id=institution_id)

    async def receipt(
        self, payment_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> ReceiptOut:
        payment = await self.get_payment(payment_id, institution_id=institution_id)
        assignment = await self.assignments.get(
            payment.student_fee_assignment_id, institution_id=institution_id
        )
        if assignment is None:
            raise NotFoundException("Fee assignment not found for payment")
        student = await self.students.get(
            assignment.student_id, institution_id=institution_id
        )

        paid = await self.payments.sum_paid(assignment.id, institution_id=institution_id)
        balance = assignment.net_amount - paid

        return ReceiptOut(
            receipt_number=payment.receipt_number,
            payment_date=payment.payment_date,
            amount=payment.amount,
            method=payment.method,
            student_name=student.full_name if student is not None else "",
            student_admission_number=(
                student.admission_number if student is not None else ""
            ),
            assignment_net=assignment.net_amount,
            assignment_paid=paid,
            assignment_balance=balance,
            notes=payment.notes,
        )

    async def delete_payment(
        self, payment_id: uuid.UUID, *, institution_id: uuid.UUID, actor_id: uuid.UUID
    ) -> None:
        payment = await self.get_payment(payment_id, institution_id=institution_id)
        await self.payments.soft_delete(payment, deleted_by=actor_id)
