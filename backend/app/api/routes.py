"""REST API routes for AEGIX Threat Intelligence platform."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import (
    APIRouter,
    BackgroundTasks,
    File,
    Form,
    HTTPException,
    Query,
    Request,
    UploadFile,
    status,
)

from app.analyzers.apk_analyzer import ANDROGUARD_AVAILABLE
from app.core.config import get_settings
from app.core.security import InMemoryRateLimiter, SecurityValidationError
from app.database.db import (
    check_db_health,
    clear_demo_records,
    get_investigation,
    list_hindsight_operations,
    list_investigations,
    save_investigation,
)
from app.database.seed import seed_demo_data_if_empty
from app.intelligence.correlation_engine import build_threat_intelligence_graph
from app.memory.hindsight_service import hindsight_service
from app.models.schemas import (
    AnalyzeAcceptedResponse,
    AnalyzeUrlRequest,
    DashboardSummaryResponse,
    HealthResponse,
    HindsightOperationRecord,
    InvestigationRecord,
    MemoryRecallRequest,
    MemoryReflectRequest,
    MemoryRetainRequest,
    MemoryStatus,
    MemoryStatusResponse,
    StructuredReport,
    ThreatIntelligenceResponse,
)
from app.services.investigation_service import (
    build_dashboard_summary,
    create_demo_apk_bytes,
    create_queued_apk_record,
    process_apk_investigation_job,
    run_url_investigation,
)

router = APIRouter(prefix="/api", tags=["AEGIX API"])
_rate_limiter: Optional[InMemoryRateLimiter] = None


def _check_rate_limit(request: Request) -> None:
    global _rate_limiter
    settings = get_settings()
    if _rate_limiter is None:
        _rate_limiter = InMemoryRateLimiter(settings.aegix_rate_limit_per_min)
    client_host = request.client.host if request.client else "unknown"
    if not _rate_limiter.allow(client_host):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Please wait before submitting additional analyses.",
        )


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    settings = get_settings()
    db_ok, dialect = check_db_health()
    ops = list_hindsight_operations(limit=1)
    cases = list_investigations(include_demo=True)
    mem_status = hindsight_service.check_status(total_ops=len(ops), total_retained=len(cases))
    return HealthResponse(
        status="ok" if db_ok else "degraded",
        service=settings.app_name,
        version=settings.app_version,
        database_ok=db_ok,
        database_dialect=dialect,
        androguard_available=ANDROGUARD_AVAILABLE,
        hindsight_status=mem_status.mode,
        groq_configured=settings.groq_configured,
        demo_seed_enabled=settings.aegix_enable_demo_seed,
        timestamp=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    )


@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary() -> DashboardSummaryResponse:
    return build_dashboard_summary()


@router.post("/analyze/apk", response_model=AnalyzeAcceptedResponse, status_code=status.HTTP_202_ACCEPTED)
async def analyze_apk(
    request: Request,
    background_tasks: BackgroundTasks,
    file: Optional[UploadFile] = File(default=None),
    demo_variant: Optional[str] = Form(default=None),
) -> AnalyzeAcceptedResponse:
    _check_rate_limit(request)

    if file is not None:
        raw_bytes = await file.read()
        filename = file.filename or "uploaded.apk"
        is_demo = False
    elif demo_variant:
        filename, raw_bytes = create_demo_apk_bytes(demo_variant)
        is_demo = True
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide an .apk file upload or select a demonstration APK variant.",
        )

    try:
        record = create_queued_apk_record(filename=filename, data=raw_bytes, is_demo=is_demo)
    except SecurityValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    background_tasks.add_task(
        process_apk_investigation_job, record.case_id, record.sample_name, raw_bytes, is_demo
    )

    return AnalyzeAcceptedResponse(
        case_id=record.case_id,
        status=record.status,
        progress_percent=record.progress_percent,
        progress_stage=record.progress_stage,
        message=f"APK accepted for non-executing static analysis as case {record.case_id}.",
    )


@router.post("/analyze/url", response_model=InvestigationRecord)
def analyze_url(request: Request, payload: AnalyzeUrlRequest) -> InvestigationRecord:
    _check_rate_limit(request)
    try:
        return run_url_investigation(
            raw_url=payload.url,
            perform_network_checks=payload.perform_network_checks,
            analyst_note=payload.analyst_note,
        )
    except SecurityValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.get("/investigations", response_model=List[InvestigationRecord])
def get_investigations(
    sample_type: Optional[str] = Query(default=None),
    classification: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    include_demo: bool = Query(default=True),
) -> List[InvestigationRecord]:
    return list_investigations(
        sample_type=sample_type,
        classification=classification,
        search=search,
        date_from=date_from,
        date_to=date_to,
        include_demo=include_demo,
    )


@router.get("/investigations/{case_id}", response_model=InvestigationRecord)
def get_investigation_detail(case_id: str) -> InvestigationRecord:
    record = get_investigation(case_id)
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Case '{case_id}' not found.")
    return record


@router.get("/reports/{case_id}", response_model=StructuredReport)
def get_investigation_report(case_id: str) -> StructuredReport:
    record = get_investigation(case_id)
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Case '{case_id}' not found.")
    if not record.report:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Report for '{case_id}' is not ready yet (current status: {record.status.value}).",
        )
    return record.report


@router.get("/threat-intelligence", response_model=ThreatIntelligenceResponse)
def get_threat_intelligence() -> ThreatIntelligenceResponse:
    return build_threat_intelligence_graph()


@router.get("/memory/status", response_model=MemoryStatusResponse)
def get_memory_status() -> MemoryStatusResponse:
    ops = list_hindsight_operations(limit=500)
    cases = list_investigations(include_demo=True)
    retained = sum(
        1 for c in cases if c.memory_status in {MemoryStatus.RETAINED, MemoryStatus.DEMO_RETAINED}
    )
    return hindsight_service.check_status(total_ops=len(ops), total_retained=retained)


@router.get("/memory/activity", response_model=List[HindsightOperationRecord])
def get_memory_activity(limit: int = Query(default=40, ge=1, le=100)) -> List[HindsightOperationRecord]:
    return list_hindsight_operations(limit=limit)


@router.post("/memory/retain", response_model=HindsightOperationRecord)
def post_memory_retain(request: Request, payload: MemoryRetainRequest) -> HindsightOperationRecord:
    _check_rate_limit(request)
    record = get_investigation(payload.case_id)
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Case '{payload.case_id}' not found.")
    if payload.analyst_feedback:
        record.analyst_feedback = payload.analyst_feedback
    record.confirmation_status = payload.confirmation_status
    mem_status, op = hindsight_service.retain_investigation(
        record,
        analyst_feedback=payload.analyst_feedback,
        confirmation_status=payload.confirmation_status,
    )
    record.memory_status = mem_status
    save_investigation(record)
    return op


@router.post("/memory/recall")
def post_memory_recall(request: Request, payload: MemoryRecallRequest) -> dict:
    _check_rate_limit(request)
    results, op = hindsight_service.recall_memories(
        query=payload.query,
        limit=payload.limit,
        types=payload.types,
    )
    return {"operation": op.model_dump(), "results": results}


@router.post("/memory/reflect")
def post_memory_reflect(request: Request, payload: MemoryReflectRequest) -> dict:
    _check_rate_limit(request)
    result, op = hindsight_service.reflect_on_context(query=payload.query)
    return {"operation": op.model_dump(), "reflection": result}


@router.post("/demo/reseed")
def reseed_demo_data() -> dict:
    clear_demo_records()
    seed_demo_data_if_empty()
    return {"status": "ok", "message": "Demonstration dataset restored."}
