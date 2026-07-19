"""Library circulation routes: issue/return, issue listing, and dashboard."""
from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import require_permission
from app.core.pagination import PageParams, build_meta
from app.database.session import get_db
from app.models.user import User
from app.schemas.book_issue import (
    BookIssueCreate,
    BookIssueOut,
    BookReturnIn,
    LibraryDashboard,
)
from app.schemas.common import DataResponse, PaginatedResponse
from app.services.circulation_service import CirculationService

router = APIRouter(tags=["library"])


@router.get("/book-issues", response_model=PaginatedResponse[BookIssueOut])
async def list_book_issues(
    params: PageParams = Depends(),
    student_id: Optional[uuid.UUID] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("bookissue:read")),
) -> dict:
    issues, total = await CirculationService(db).list_issues(
        institution_id=current_user.institution_id,
        params=params,
        student_id=student_id,
        status=status_filter,
    )
    return {
        "data": [BookIssueOut.model_validate(i) for i in issues],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "/book-issues/issue",
    response_model=DataResponse[BookIssueOut],
    status_code=status.HTTP_201_CREATED,
)
async def issue_book(
    payload: BookIssueCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("bookissue:create")),
) -> dict:
    issue = await CirculationService(db).issue_book(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    return {"data": BookIssueOut.model_validate(issue)}


@router.post(
    "/book-issues/{issue_id}/return", response_model=DataResponse[BookIssueOut]
)
async def return_book(
    issue_id: uuid.UUID,
    payload: BookReturnIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("bookissue:update")),
) -> dict:
    issue = await CirculationService(db).return_book(
        issue_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    return {"data": BookIssueOut.model_validate(issue)}


@router.get("/library/dashboard", response_model=DataResponse[LibraryDashboard])
async def library_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("bookissue:read")),
) -> dict:
    dashboard = await CirculationService(db).dashboard(
        institution_id=current_user.institution_id
    )
    return {"data": dashboard}
