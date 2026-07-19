"""Fee payment routes: list, record, receipt, delete (permission-gated)."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.common import DataResponse, PaginatedResponse
from app.schemas.fee_payment import FeePaymentCreate, FeePaymentOut, ReceiptOut
from app.services.fee_payment_service import FeePaymentService

router = APIRouter(prefix="/fee-payments", tags=["fee-payments"])


@router.get("", response_model=PaginatedResponse[FeePaymentOut])
async def list_fee_payments(
    params: PageParams = Depends(),
    assignment_id: Optional[uuid.UUID] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("payment:read")),
) -> dict:
    payments, total = await FeePaymentService(db).list_payments(
        institution_id=current_user.institution_id,
        params=params,
        assignment_id=assignment_id,
    )
    return {
        "data": [FeePaymentOut.model_validate(p) for p in payments],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[FeePaymentOut], status_code=status.HTTP_201_CREATED
)
async def record_fee_payment(
    payload: FeePaymentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("payment:create")),
) -> dict:
    payment = await FeePaymentService(db).record_payment(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": FeePaymentOut.model_validate(payment)}


@router.get("/{payment_id}/receipt", response_model=DataResponse[ReceiptOut])
async def get_fee_payment_receipt(
    payment_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("payment:read")),
) -> dict:
    receipt = await FeePaymentService(db).receipt(
        payment_id, institution_id=current_user.institution_id
    )
    return {"data": receipt}


@router.delete("/{payment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_fee_payment(
    payment_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("payment:delete")),
) -> Response:
    await FeePaymentService(db).delete_payment(
        payment_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
