"""Student fee assignment data access."""
from __future__ import annotations

from app.models.student_fee_assignment import StudentFeeAssignment
from app.repositories.base import BaseRepository


class StudentFeeAssignmentRepository(BaseRepository[StudentFeeAssignment]):
    model = StudentFeeAssignment
