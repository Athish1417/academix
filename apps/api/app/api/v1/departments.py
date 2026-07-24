"""Department CRUD routes (permission-gated)."""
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
from app.schemas.department import DepartmentCreate, DepartmentOut, DepartmentUpdate
from app.services.department_service import DepartmentService
from app.utils.serializers import serialize_department

router = APIRouter(prefix="/departments", tags=["departments"])


@router.get("", response_model=PaginatedResponse[DepartmentOut])
async def list_departments(
    params: PageParams = Depends(),
    is_active: Optional[bool] = Query(None),
    deleted: bool = Query(False, description="List soft-deleted departments only"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("department:read")),
) -> dict:
    service = DepartmentService(db)
    departments, total = await service.list_departments(
        institution_id=current_user.institution_id,
        params=params,
        is_active=is_active,
        deleted_only=deleted,
    )
    heads = await service.resolve_head_teachers(
        departments, institution_id=current_user.institution_id
    )
    return {
        "data": [
            serialize_department(d, head_teacher=heads.get(d.head_teacher_id))
            for d in departments
        ],
        "meta": build_meta(total, params.page, params.page_size),
    }


@router.post(
    "", response_model=DataResponse[DepartmentOut], status_code=status.HTTP_201_CREATED
)
async def create_department(
    payload: DepartmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("department:create")),
) -> dict:
    service = DepartmentService(db)
    department = await service.create_department(
        payload, institution_id=current_user.institution_id, actor_id=current_user.id
    )
    heads = await service.resolve_head_teachers(
        [department], institution_id=current_user.institution_id
    )
    return {
        "data": serialize_department(
            department, head_teacher=heads.get(department.head_teacher_id)
        )
    }


@router.get("/{department_id}", response_model=DataResponse[DepartmentOut])
async def get_department(
    department_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("department:read")),
) -> dict:
    service = DepartmentService(db)
    department = await service.get_department(
        department_id, institution_id=current_user.institution_id
    )
    heads = await service.resolve_head_teachers(
        [department], institution_id=current_user.institution_id
    )
    return {
        "data": serialize_department(
            department, head_teacher=heads.get(department.head_teacher_id)
        )
    }


@router.patch("/{department_id}", response_model=DataResponse[DepartmentOut])
async def update_department(
    department_id: uuid.UUID,
    payload: DepartmentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("department:update")),
) -> dict:
    service = DepartmentService(db)
    department = await service.update_department(
        department_id,
        payload,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    heads = await service.resolve_head_teachers(
        [department], institution_id=current_user.institution_id
    )
    return {
        "data": serialize_department(
            department, head_teacher=heads.get(department.head_teacher_id)
        )
    }


@router.delete("/{department_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_department(
    department_id: uuid.UUID,
    force: bool = Query(False, description="Unlink assigned users and delete anyway"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("department:delete")),
) -> Response:
    await DepartmentService(db).delete_department(
        department_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
        force=force,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{department_id}/restore", response_model=DataResponse[DepartmentOut])
async def restore_department(
    department_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("department:delete")),
) -> dict:
    service = DepartmentService(db)
    department = await service.restore_department(
        department_id,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    heads = await service.resolve_head_teachers(
        [department], institution_id=current_user.institution_id
    )
    return {
        "data": serialize_department(
            department, head_teacher=heads.get(department.head_teacher_id)
        )
    }


@router.post("/{department_id}/activate", response_model=DataResponse[DepartmentOut])
async def activate_department(
    department_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("department:update")),
) -> dict:
    return await _set_active(db, department_id, True, current_user)


@router.post("/{department_id}/deactivate", response_model=DataResponse[DepartmentOut])
async def deactivate_department(
    department_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("department:update")),
) -> dict:
    return await _set_active(db, department_id, False, current_user)


async def _set_active(
    db: AsyncSession, department_id: uuid.UUID, active: bool, current_user: User
) -> dict:
    service = DepartmentService(db)
    department = await service.set_active(
        department_id,
        active,
        institution_id=current_user.institution_id,
        actor_id=current_user.id,
    )
    heads = await service.resolve_head_teachers(
        [department], institution_id=current_user.institution_id
    )
    return {
        "data": serialize_department(
            department, head_teacher=heads.get(department.head_teacher_id)
        )
    }
