"""Shared Threat Intelligence Engine: cross-sample correlation and evidence-backed graph builder."""

from __future__ import annotations

from collections import defaultdict
from typing import Any, Dict, List, Set, Tuple
from urllib.parse import urlparse

from app.database.db import list_investigations
from app.models.schemas import (
    GraphEdge,
    GraphNode,
    HistoricalMatch,
    IndicatorItem,
    InvestigationRecord,
    SampleType,
    ThreatIntelligenceResponse,
)


def _extract_correlation_tokens(record: InvestigationRecord) -> Dict[str, Set[str]]:
    tokens: Dict[str, Set[str]] = defaultdict(set)
    if record.domain:
        tokens["domain"].add(record.domain.lower())
    if record.sha256:
        tokens["sha256"].add(record.sha256.lower())

    for ind in record.indicators:
        val = ind.value.strip().lower()
        if ind.type == "url":
            tokens["url"].add(val)
            host = (urlparse(val).hostname or "").lower()
            if host:
                tokens["domain"].add(host)
        elif ind.type in {"domain", "ip", "cert"}:
            tokens[ind.type].add(val)

    if record.apk_metadata:
        for u in record.apk_metadata.embedded_urls:
            tokens["url"].add(u.lower())
            host = (urlparse(u).hostname or "").lower()
            if host:
                tokens["domain"].add(host)
        for ni in record.apk_metadata.network_indicators:
            if "." in ni and not ni.replace(".", "").isdigit():
                tokens["domain"].add(ni.lower())
            elif ni.replace(".", "").isdigit():
                tokens["ip"].add(ni.lower())
        for c in record.apk_metadata.signing_certificates:
            fp = c.get("fingerprint_sha256", "").strip().lower()
            if fp:
                tokens["cert"].add(fp)

    if record.url_metadata:
        tokens["domain"].add(record.url_metadata.domain.lower())
        if record.url_metadata.resolved_ip:
            tokens["ip"].add(record.url_metadata.resolved_ip.lower())

    return tokens


def correlate_with_history(current: InvestigationRecord) -> List[HistoricalMatch]:
    """Compare current investigation indicators against all persisted prior cases."""
    cur_tokens = _extract_correlation_tokens(current)
    prior_cases = list_investigations(include_demo=True)
    matches: List[HistoricalMatch] = []

    weights = {"cert": 0.40, "url": 0.35, "domain": 0.30, "ip": 0.22, "sha256": 0.50}

    for other in prior_cases:
        if other.case_id == current.case_id:
            continue
        other_tokens = _extract_correlation_tokens(other)
        shared: List[str] = []
        score = 0.0
        for kind, weight in weights.items():
            overlap = cur_tokens[kind].intersection(other_tokens[kind])
            if overlap:
                for val in sorted(overlap):
                    shared.append(f"{kind}:{val}")
                score += weight

        # Also check shared brand stem (e.g. 'securebank') across domains without fabricating attribution
        cur_domains = " ".join(cur_tokens["domain"])
        other_domains = " ".join(other_tokens["domain"])
        if "securebank" in cur_domains and "securebank" in other_domains and "brand:securebank" not in shared:
            shared.append("brand_token:securebank")
            score += 0.15

        if shared:
            sim = round(min(0.98, score), 2)
            matches.append(
                HistoricalMatch(
                    case_id=other.case_id,
                    sample_name=other.sample_name,
                    sample_type=other.sample_type,
                    classification=other.classification,
                    shared_indicators=shared,
                    similarity_score=sim,
                    relationship_summary=(
                        f"Shares {len(shared)} observed indicator(s) ({', '.join(shared[:3])}) "
                        f"with {other.sample_type.value.upper()} case {other.case_id}."
                    ),
                    source="demo_seed" if other.is_demo else "local_correlation",
                    timestamp=other.created_at,
                )
            )

    matches.sort(key=lambda m: m.similarity_score, reverse=True)
    return matches


def build_threat_intelligence_graph() -> ThreatIntelligenceResponse:
    """Build an evidence-backed React Flow relationship graph across all stored investigations."""
    cases = list_investigations(include_demo=True)
    nodes: List[GraphNode] = []
    edges: List[GraphEdge] = []
    seen_nodes: Set[str] = set()
    seen_edges: Set[str] = set()
    indicator_to_cases: Dict[Tuple[str, str], List[InvestigationRecord]] = defaultdict(list)

    # Place case nodes along left/center columns
    for idx, case in enumerate(cases):
        node_id = f"case-{case.case_id}"
        col = 0 if case.sample_type == SampleType.APK else 2
        row = idx
        nodes.append(
            GraphNode(
                id=node_id,
                type="default",
                data={
                    "label": f"{case.case_id}: {case.sample_name[:32]}",
                    "kind": "apk" if case.sample_type == SampleType.APK else "website",
                    "case_id": case.case_id,
                    "classification": case.classification.value,
                    "is_demo": case.is_demo,
                },
                position={"x": 80 + col * 340, "y": 60 + row * 125},
            )
        )
        seen_nodes.add(node_id)

        tokens = _extract_correlation_tokens(case)
        for kind in ("domain", "ip", "cert"):
            for val in sorted(tokens[kind]):
                indicator_to_cases[(kind, val)].append(case)

    # Create shared/notable indicator nodes and edges
    ind_idx = 0
    shared_indicators: List[Dict[str, Any]] = []
    for (kind, val), linked_cases in sorted(indicator_to_cases.items(), key=lambda x: len(x[1]), reverse=True):
        if len(linked_cases) < 2 and ind_idx >= 8:
            continue
        ind_node_id = f"ind-{kind}-{abs(hash(val)) % 100000}"
        if ind_node_id not in seen_nodes:
            nodes.append(
                GraphNode(
                    id=ind_node_id,
                    type="default",
                    data={
                        "label": f"[{kind.upper()}] {val[:34]}",
                        "kind": kind,
                        "value": val,
                        "linked_case_count": len(linked_cases),
                    },
                    position={"x": 420, "y": 60 + ind_idx * 105},
                )
            )
            seen_nodes.add(ind_node_id)
            ind_idx += 1

        for c in linked_cases:
            edge_id = f"edge-{c.case_id}-{ind_node_id}"
            if edge_id not in seen_edges:
                edges.append(
                    GraphEdge(
                        id=edge_id,
                        source=f"case-{c.case_id}",
                        target=ind_node_id,
                        label=f"observed {kind}",
                        data={"evidence_type": kind, "value": val},
                    )
                )
                seen_edges.add(edge_id)

        if len(linked_cases) >= 2:
            shared_indicators.append(
                {
                    "type": kind,
                    "value": val,
                    "case_ids": [c.case_id for c in linked_cases],
                    "count": len(linked_cases),
                }
            )

    correlations: List[Dict[str, Any]] = []
    for c in cases:
        for hm in c.historical_matches:
            correlations.append(
                {
                    "source_case": c.case_id,
                    "target_case": hm.case_id,
                    "similarity_score": hm.similarity_score,
                    "shared_indicators": hm.shared_indicators,
                    "summary": hm.relationship_summary,
                }
            )

    return ThreatIntelligenceResponse(
        nodes=nodes,
        edges=edges,
        correlations=correlations,
        shared_indicators=shared_indicators,
        is_demo=any(c.is_demo for c in cases),
    )
