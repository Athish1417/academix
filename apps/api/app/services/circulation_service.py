"""Library circulation: issue/return a copy + dashboard aggregates."""
from __future__ import annotations

import uuid
from datetime import date
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.book_issue import BookIssue
from app.repositories.book_copy_repo import BookCopyRepository
from app.repositories.book_issue_repo import BookIssueRepository
from app.repositories.book_repo import BookRepository
from app.repositories.book_reservation_repo import BookReservationRepository
from app.repositories.student_repo import StudentRepository
from app.schemas.book_issue import BookIssueCreate, BookReturnIn, LibraryDashboard


class CirculationService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.issues = BookIssueRepository(db)
        self.copies = BookCopyRepository(db)
        self.books = BookRepository(db)
        self.reservations = BookReservationRepository(db)
        self.students = StudentRepository(db)

    async def list_issues(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        student_id: Optional[uuid.UUID] = None,
        status: Optional[str] = None,
    ) -> tuple[list[BookIssue], int]:
        rows, total = await self.issues.list_and_count(
            institution_id=institution_id,
            filters={"student_id": student_id, "status": status},
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_issue(
        self, issue_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> BookIssue:
        issue = await self.issues.get(issue_id, institution_id=institution_id)
        if issue is None:
            raise NotFoundException("Book issue not found")
        return issue

    async def issue_book(
        self,
        payload: BookIssueCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> BookIssue:
        if await self.students.get(payload.student_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown student_id",
                details=[{"field": "student_id", "message": "Unknown student id"}],
            )

        if payload.book_copy_id is not None:
            copy = await self.copies.get(
                payload.book_copy_id, institution_id=institution_id
            )
            if copy is None:
                raise ValidationException(
                    "Unknown book_copy_id",
                    details=[
                        {"field": "book_copy_id", "message": "Unknown book copy id"}
                    ],
                )
            if copy.status != "available":
                raise ConflictException("The selected book copy is not available")
        elif payload.book_id is not None:
            if await self.books.get(payload.book_id, institution_id=institution_id) is None:
                raise ValidationException(
                    "Unknown book_id",
                    details=[{"field": "book_id", "message": "Unknown book id"}],
                )
            copy = await self.copies.find_available(
                payload.book_id, institution_id=institution_id
            )
            if copy is None:
                raise ConflictException("No available copy to issue")
        else:
            raise ValidationException(
                "Either book_id or book_copy_id is required",
                details=[
                    {"field": "book_copy_id", "message": "Provide book_id or book_copy_id"}
                ],
            )

        copy.status = "issued"
        copy.updated_by = actor_id

        issue = BookIssue(
            book_copy_id=copy.id,
            student_id=payload.student_id,
            issue_date=date.today(),
            due_date=payload.due_date,
            return_date=None,
            status="issued",
            fine_amount=0.0,
            fine_per_day=payload.fine_per_day,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.issues.add(issue)
        return await self.get_issue(issue.id, institution_id=institution_id)

    async def return_book(
        self,
        issue_id: uuid.UUID,
        payload: BookReturnIn,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> BookIssue:
        issue = await self.get_issue(issue_id, institution_id=institution_id)
        if issue.status == "returned":
            raise ConflictException("This book issue has already been returned")

        return_date = payload.return_date or date.today()
        overdue_days = (
            max(0, (return_date - issue.due_date).days) if issue.due_date else 0
        )
        issue.fine_amount = overdue_days * issue.fine_per_day
        issue.status = "returned"
        issue.return_date = return_date
        issue.updated_by = actor_id

        copy = await self.copies.get(issue.book_copy_id, institution_id=institution_id)
        if copy is not None:
            copy.status = "available"
            copy.updated_by = actor_id

        await self.db.flush()
        return await self.get_issue(issue.id, institution_id=institution_id)

    async def dashboard(self, *, institution_id: uuid.UUID) -> LibraryDashboard:
        total_books = await self.books.count(institution_id=institution_id)
        total_copies = await self.copies.count(institution_id=institution_id)
        available = await self.copies.count(
            institution_id=institution_id, filters={"status": "available"}
        )
        issued = await self.issues.count_issued(institution_id=institution_id)
        overdue = await self.issues.count_overdue(
            date.today(), institution_id=institution_id
        )
        reservations = await self.reservations.count(
            institution_id=institution_id, filters={"status": "pending"}
        )
        return LibraryDashboard(
            total_books=total_books,
            total_copies=total_copies,
            available=available,
            issued=issued,
            overdue=overdue,
            reservations=reservations,
        )
