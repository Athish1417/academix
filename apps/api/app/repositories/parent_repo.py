"""Parent data access (incl. parent<->student link management)."""
from __future__ import annotations

import uuid
from typing import Sequence

from sqlalchemy import delete

from app.models.associations import student_parents
from app.models.parent import Parent
from app.repositories.base import BaseRepository


class ParentRepository(BaseRepository[Parent]):
    model = Parent

    async def set_students(
        self,
        parent_id: uuid.UUID,
        student_ids: Sequence[uuid.UUID],
        *,
        relationship: str = "guardian",
    ) -> None:
        """Replace the parent's student links (writes to the association table)."""
        await self.db.execute(
            delete(student_parents).where(student_parents.c.parent_id == parent_id)
        )
        for student_id in dict.fromkeys(student_ids):  # de-dupe, preserve order
            await self.db.execute(
                student_parents.insert().values(
                    student_id=student_id,
                    parent_id=parent_id,
                    relationship=relationship,
                )
            )
        await self.db.flush()
