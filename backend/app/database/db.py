"""SQLAlchemy database engine, ORM models, and repository helpers (SQLite default, PostgreSQL-ready)."""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from typing import List, Optional

from sqlalchemy import Boolean, Column, Float, Integer, String, Text, create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings
from app.models.schemas import (
    AnalysisStatus,
    HindsightOperationRecord,
    InvestigationRecord,
    MemoryStatus,
    RiskClassification,
    SampleType,
)


class Base(DeclarativeBase):
    pass


class InvestigationORM(Base):
    __tablename__ = "investigations"

    case_id = Column(String(64), primary_key=True, index=True)
    sample_type = Column(String(24), nullable=False, index=True)
    sample_name = Column(String(512), nullable=False)
    sha256 = Column(String(128), nullable=True, index=True)
    domain = Column(String(256), nullable=True, index=True)
    created_at = Column(String(64), nullable=False, index=True)
    updated_at = Column(String(64), nullable=False)
    status = Column(String(32), nullable=False, index=True)
    progress_percent = Column(Integer, nullable=False, default=100)
    progress_stage = Column(String(128), nullable=False, default="Completed")
    classification = Column(String(32), nullable=False, index=True)
    confidence_score = Column(Float, nullable=False, default=0.0)
    memory_status = Column(String(32), nullable=False, default="pending")
    is_demo = Column(Boolean, nullable=False, default=False)
    historical_match_count = Column(Integer, nullable=False, default=0)
    payload_json = Column(Text, nullable=False)


class HindsightOperationORM(Base):
    __tablename__ = "hindsight_operations"

    id = Column(String(64), primary_key=True, index=True)
    operation = Column(String(24), nullable=False, index=True)
    bank_id = Column(String(128), nullable=False)
    case_id = Column(String(64), nullable=True, index=True)
    status = Column(String(32), nullable=False)
    mode = Column(String(32), nullable=False)
    query_or_summary = Column(Text, nullable=False)
    result_count = Column(Integer, nullable=False, default=0)
    response_preview = Column(Text, nullable=False, default="")
    latency_ms = Column(Integer, nullable=False, default=0)
    timestamp = Column(String(64), nullable=False, index=True)


_engine = None
_SessionLocal = None


def get_engine():
    global _engine, _SessionLocal
    if _engine is None:
        settings = get_settings()
        db_url = settings.database_url.strip() or "sqlite:///./aegix.db"
        connect_args = {"check_same_thread": False} if db_url.startswith("sqlite") else {}
        _engine = create_engine(db_url, connect_args=connect_args, future=True)
        _SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=_engine)
    return _engine


def reset_engine_for_tests(database_url: str) -> None:
    """Reconfigure database engine (used by pytest for isolated temp SQLite DBs)."""
    global _engine, _SessionLocal
    if _engine is not None:
        _engine.dispose()
    connect_args = {"check_same_thread": False} if database_url.startswith("sqlite") else {}
    _engine = create_engine(database_url, connect_args=connect_args, future=True)
    _SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=_engine)
    Base.metadata.create_all(bind=_engine)


def init_db() -> None:
    engine = get_engine()
    Base.metadata.create_all(bind=engine)


def get_session() -> Session:
    if _SessionLocal is None:
        init_db()
    assert _SessionLocal is not None
    return _SessionLocal()


def check_db_health() -> tuple[bool, str]:
    try:
        engine = get_engine()
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True, engine.dialect.name
    except Exception:
        return False, "unknown"


def save_investigation(record: InvestigationRecord) -> None:
    with get_session() as db:
        existing = db.get(InvestigationORM, record.case_id)
        payload = record.model_dump_json()
        if existing:
            existing.sample_type = record.sample_type.value
            existing.sample_name = record.sample_name
            existing.sha256 = record.sha256
            existing.domain = record.domain
            existing.updated_at = record.updated_at
            existing.status = record.status.value
            existing.progress_percent = record.progress_percent
            existing.progress_stage = record.progress_stage
            existing.classification = record.classification.value
            existing.confidence_score = record.confidence_score
            existing.memory_status = record.memory_status.value
            existing.is_demo = record.is_demo
            existing.historical_match_count = record.historical_match_count
            existing.payload_json = payload
        else:
            db.add(
                InvestigationORM(
                    case_id=record.case_id,
                    sample_type=record.sample_type.value,
                    sample_name=record.sample_name,
                    sha256=record.sha256,
                    domain=record.domain,
                    created_at=record.created_at,
                    updated_at=record.updated_at,
                    status=record.status.value,
                    progress_percent=record.progress_percent,
                    progress_stage=record.progress_stage,
                    classification=record.classification.value,
                    confidence_score=record.confidence_score,
                    memory_status=record.memory_status.value,
                    is_demo=record.is_demo,
                    historical_match_count=record.historical_match_count,
                    payload_json=payload,
                )
            )
        db.commit()


def get_investigation(case_id: str) -> Optional[InvestigationRecord]:
    with get_session() as db:
        row = db.get(InvestigationORM, case_id)
        if not row:
            return None
        return InvestigationRecord.model_validate_json(row.payload_json)


def list_investigations(
    sample_type: Optional[str] = None,
    classification: Optional[str] = None,
    search: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    include_demo: bool = True,
) -> List[InvestigationRecord]:
    with get_session() as db:
        query = db.query(InvestigationORM)
        if not include_demo:
            query = query.filter(InvestigationORM.is_demo.is_(False))
        if sample_type and sample_type != "all":
            query = query.filter(InvestigationORM.sample_type == sample_type)
        if classification and classification != "all":
            query = query.filter(InvestigationORM.classification == classification)
        if date_from:
            query = query.filter(InvestigationORM.created_at >= date_from)
        if date_to:
            query = query.filter(InvestigationORM.created_at <= f"{date_to}T23:59:59")
        rows = query.order_by(InvestigationORM.created_at.desc()).all()
        results = [InvestigationRecord.model_validate_json(r.payload_json) for r in rows]

    if search:
        q = search.strip().lower()
        results = [
            rec
            for rec in results
            if q in rec.case_id.lower()
            or q in rec.sample_name.lower()
            or (rec.domain and q in rec.domain.lower())
            or (rec.sha256 and q in rec.sha256.lower())
            or any(q in ind.value.lower() for ind in rec.indicators)
        ]
    return results


def save_hindsight_operation(op: HindsightOperationRecord) -> None:
    with get_session() as db:
        existing = db.get(HindsightOperationORM, op.id)
        if not existing:
            db.add(HindsightOperationORM(**op.model_dump()))
            db.commit()


def list_hindsight_operations(limit: int = 50) -> List[HindsightOperationRecord]:
    with get_session() as db:
        rows = (
            db.query(HindsightOperationORM)
            .order_by(HindsightOperationORM.timestamp.desc())
            .limit(limit)
            .all()
        )
        return [
            HindsightOperationRecord(
                id=r.id,
                operation=r.operation,
                bank_id=r.bank_id,
                case_id=r.case_id,
                status=r.status,
                mode=r.mode,
                query_or_summary=r.query_or_summary,
                result_count=r.result_count,
                response_preview=r.response_preview,
                latency_ms=r.latency_ms,
                timestamp=r.timestamp,
            )
            for r in rows
        ]


def next_case_id() -> str:
    year = datetime.now(timezone.utc).year
    with get_session() as db:
        count = db.query(InvestigationORM).count()
    return f"AEG-{year}-{count + 1:03d}"


def clear_demo_records() -> None:
    with get_session() as db:
        db.query(InvestigationORM).filter(InvestigationORM.is_demo.is_(True)).delete()
        db.query(HindsightOperationORM).filter(
            HindsightOperationORM.mode == "demo_mode"
        ).delete()
        db.commit()
