"""Student data access (incl. student<->parent link management)."""
from __future__ import annotations

import uuid
from typing import Optional, Sequence

from sqlalchemy import delete, func, select

from app.models.associations import student_parents
from app.models.student import Student
from app.repositories.base import BaseRepository


class StudentRepository(BaseRepository[Student]):
    model = Student

    async def get_by_admission_number(
        self, admission_number: str, *, institution_id: uuid.UUID
    ) -> Optional[Student]:
        stmt = select(Student).where(
            func.lower(Student.admission_number) == admission_number.lower(),
            Student.institution_id == institution_id,
            Student.deleted_at.is_(None),
        )
        return (await self.db.execute(stmt)).scalars().first()

    async def set_parents(
        self,
        student_id: uuid.UUID,
        parent_ids: Sequence[uuid.UUID],
        *,
        relationship: str = "guardian",
    ) -> None:
        """Replace the student's parent links (writes to the association table)."""
        await self.db.execute(
            delete(student_parents).where(student_parents.c.student_id == student_id)
        )
        for parent_id in dict.fromkeys(parent_ids):  # de-dupe, preserve order
            await self.db.execute(
                student_parents.insert().values(
                    student_id=student_id,
                    parent_id=parent_id,
                    relationship=relationship,
                )
            )
        await self.db.flush()
