"""Admission business logic: CRUD + application pipeline transitions."""
from __future__ import annotations

import uuid
from datetime import date
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, NotFoundException, ValidationException
from app.core.pagination import PageParams
from app.models.admission import Admission
from app.repositories.admission_repo import AdmissionRepository
from app.repositories.program_repo import ProgramRepository
from app.schemas.academics import EnrollmentStatus, Gender
from app.schemas.admission import (
    AdmissionCreate,
    AdmissionDecisionIn,
    AdmissionEnrollIn,
    AdmissionUpdate,
)
from app.schemas.parent import ParentCreate
from app.schemas.student import StudentCreate
from app.services.parent_service import ParentService
from app.services.student_service import StudentService

_SEARCH_FIELDS = ("first_name", "last_name", "application_number", "email")

# Statuses from which a given transition is allowed.
_REVIEWABLE = {"submitted"}
_DECIDABLE = {"submitted", "under_review"}
_ENROLLABLE = {"approved"}
_CANCELLABLE = {"submitted", "under_review", "approved"}


class AdmissionService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.admissions = AdmissionRepository(db)
        self.programs = ProgramRepository(db)

    async def list_admissions(
        self,
        *,
        institution_id: uuid.UUID,
        params: PageParams,
        status: Optional[str] = None,
        program_id: Optional[uuid.UUID] = None,
    ) -> tuple[list[Admission], int]:
        rows, total = await self.admissions.list_and_count(
            institution_id=institution_id,
            filters={"status": status, "program_id": program_id},
            search=params.search,
            search_fields=_SEARCH_FIELDS,
            sort=params.sort,
            offset=params.offset,
            limit=params.limit,
        )
        return list(rows), total

    async def get_admission(
        self, admission_id: uuid.UUID, *, institution_id: uuid.UUID
    ) -> Admission:
        admission = await self.admissions.get(
            admission_id, institution_id=institution_id
        )
        if admission is None:
            raise NotFoundException("Admission not found")
        return admission

    async def _validate_program(
        self, program_id: Optional[uuid.UUID], *, institution_id: uuid.UUID
    ) -> None:
        if program_id is None:
            return
        if await self.programs.get(program_id, institution_id=institution_id) is None:
            raise ValidationException(
                "Unknown program_id",
                details=[{"field": "program_id", "message": "Unknown program id"}],
            )

    async def create_admission(
        self,
        payload: AdmissionCreate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Admission:
        if await self.admissions.get_by_application_number(
            payload.application_number, institution_id=institution_id
        ):
            raise ConflictException(
                "An admission with this application number already exists"
            )
        await self._validate_program(payload.program_id, institution_id=institution_id)

        admission = Admission(
            application_number=payload.application_number,
            first_name=payload.first_name,
            last_name=payload.last_name,
            email=payload.email,
            phone=payload.phone,
            gender=payload.gender.value if payload.gender else None,
            date_of_birth=payload.date_of_birth,
            parent_name=payload.parent_name,
            parent_phone=payload.parent_phone,
            status="submitted",
            applied_date=payload.applied_date or date.today(),
            program_id=payload.program_id,
            institution_id=institution_id,
            created_by=actor_id,
            updated_by=actor_id,
        )
        await self.admissions.add(admission)
        return await self.get_admission(admission.id, institution_id=institution_id)

    async def update_admission(
        self,
        admission_id: uuid.UUID,
        payload: AdmissionUpdate,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Admission:
        admission = await self.get_admission(
            admission_id, institution_id=institution_id
        )
        if admission.status in {"enrolled", "cancelled", "rejected"}:
            raise ConflictException(
                f"Cannot edit an application that is {admission.status}"
            )

        if (
            payload.application_number is not None
            and payload.application_number.lower()
            != admission.application_number.lower()
        ):
            if await self.admissions.get_by_application_number(
                payload.application_number, institution_id=institution_id
            ):
                raise ConflictException(
                    "An admission with this application number already exists"
                )
            admission.application_number = payload.application_number

        await self._validate_program(payload.program_id, institution_id=institution_id)

        for field in (
            "first_name",
            "last_name",
            "email",
            "phone",
            "date_of_birth",
            "parent_name",
            "parent_phone",
            "applied_date",
            "program_id",
        ):
            value = getattr(payload, field)
            if value is not None:
                setattr(admission, field, value)
        if payload.gender is not None:
            admission.gender = payload.gender.value

        admission.updated_by = actor_id
        await self.db.flush()
        return await self.get_admission(admission.id, institution_id=institution_id)

    # ----- pipeline transitions ------------------------------------------- #
    async def _transition(
        self,
        admission_id: uuid.UUID,
        *,
        allowed_from: set[str],
        new_status: str,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
        notes: Optional[str] = None,
        set_decision_date: bool = False,
    ) -> Admission:
        admission = await self.get_admission(
            admission_id, institution_id=institution_id
        )
        if admission.status not in allowed_from:
            raise ConflictException(
                f"Cannot move an application from '{admission.status}' to '{new_status}'"
            )
        admission.status = new_status
        if notes is not None:
            admission.decision_notes = notes
        if set_decision_date:
            admission.decision_date = date.today()
        admission.updated_by = actor_id
        await self.db.flush()
        return await self.get_admission(admission.id, institution_id=institution_id)

    async def review_admission(
        self,
        admission_id: uuid.UUID,
        payload: AdmissionDecisionIn,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Admission:
        return await self._transition(
            admission_id,
            allowed_from=_REVIEWABLE,
            new_status="under_review",
            institution_id=institution_id,
            actor_id=actor_id,
            notes=payload.notes,
        )

    async def approve_admission(
        self,
        admission_id: uuid.UUID,
        payload: AdmissionDecisionIn,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Admission:
        return await self._transition(
            admission_id,
            allowed_from=_DECIDABLE,
            new_status="approved",
            institution_id=institution_id,
            actor_id=actor_id,
            notes=payload.notes,
            set_decision_date=True,
        )

    async def reject_admission(
        self,
        admission_id: uuid.UUID,
        payload: AdmissionDecisionIn,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Admission:
        return await self._transition(
            admission_id,
            allowed_from=_DECIDABLE,
            new_status="rejected",
            institution_id=institution_id,
            actor_id=actor_id,
            notes=payload.notes,
            set_decision_date=True,
        )

    async def cancel_admission(
        self,
        admission_id: uuid.UUID,
        payload: AdmissionDecisionIn,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Admission:
        return await self._transition(
            admission_id,
            allowed_from=_CANCELLABLE,
            new_status="cancelled",
            institution_id=institution_id,
            actor_id=actor_id,
            notes=payload.notes,
        )

    async def enroll_admission(
        self,
        admission_id: uuid.UUID,
        payload: AdmissionEnrollIn,
        *,
        institution_id: uuid.UUID,
        actor_id: uuid.UUID,
    ) -> Admission:
        admission = await self.get_admission(
            admission_id, institution_id=institution_id
        )
        if admission.status not in _ENROLLABLE:
            raise ConflictException(
                "Only an approved application can be enrolled"
            )

        student = await StudentService(self.db).create_student(
            StudentCreate(
                admission_number=payload.admission_number,
                roll_number=payload.roll_number,
                first_name=admission.first_name,
                last_name=admission.last_name,
                email=admission.email,
                phone=admission.phone,
                gender=Gender(admission.gender) if admission.gender else None,
                date_of_birth=admission.date_of_birth,
                admission_date=payload.admission_date or date.today(),
                enrollment_status=EnrollmentStatus.enrolled,
                program_id=payload.program_id or admission.program_id,
            ),
            institution_id=institution_id,
            actor_id=actor_id,
        )

        if payload.create_parent and admission.parent_name:
            tokens = admission.parent_name.split()
            first = tokens[0]
            last = " ".join(tokens[1:]) or first
            await ParentService(self.db).create_parent(
                ParentCreate(
                    first_name=first,
                    last_name=last,
                    phone=admission.parent_phone,
                    student_ids=[student.id],
                ),
                institution_id=institution_id,
                actor_id=actor_id,
            )

        admission.student_id = student.id
        admission.status = "enrolled"
        admission.decision_date = admission.decision_date or date.today()
        admission.updated_by = actor_id
        await self.db.flush()
        self.db.expire(admission, ["student"])
        return await self.get_admission(admission.id, institution_id=institution_id)
