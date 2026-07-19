"""PurchaseRecord data access."""
from __future__ import annotations

from app.models.purchase_record import PurchaseRecord
from app.repositories.base import BaseRepository


class PurchaseRecordRepository(BaseRepository[PurchaseRecord]):
    model = PurchaseRecord
