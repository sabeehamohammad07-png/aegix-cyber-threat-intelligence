"""AI contextual reasoning layer using Groq structured outputs with honest deterministic fallback."""

from __future__ import annotations

import json
from typing import Any, Dict, List, Tuple

from app.core.config import get_settings
from app.models.schemas import HistoricalMatch, IndicatorItem, RiskClassification, SampleType

try:
    from groq import Groq
    GROQ_SDK_AVAILABLE = True
except Exception:
    Groq = None  # type: ignore[assignment]
    GROQ_SDK_AVAILABLE = False


def generate_contextual_reasoning(
    case_id: str,
    sample_type: SampleType,
    sample_name: str,
    classification: RiskClassification,
    indicators: List[IndicatorItem],
    historical_matches: List[HistoricalMatch],
    hindsight_memories: List[Dict[str, Any]],
    reflect_summary: str,
) -> Tuple[str, Dict[str, List[str]], List[str], List[str], str]:
    """
    Generate evidence-grounded explanation, similarities/differences, limitations, and actions.

    Returns (explanation, similarities_and_differences, limitations, recommended_actions, engine_name).
    """
    settings = get_settings()

    if settings.groq_configured and GROQ_SDK_AVAILABLE and Groq is not None:
        try:
            client = Groq(api_key=settings.groq_api_key.strip(), timeout=20.0)
            prompt_payload = {
                "case_id": case_id,
                "sample_type": sample_type.value,
                "sample_name": sample_name,
                "preliminary_classification": classification.value,
                "observed_indicators": [
                    {"type": i.type, "value": i.value, "severity": i.severity, "description": i.description}
                    for i in indicators[:15]
                ],
                "historical_matches": [
                    {
                        "case_id": m.case_id,
                        "sample_type": m.sample_type.value,
                        "shared_indicators": m.shared_indicators,
                        "similarity_score": m.similarity_score,
                    }
                    for m in historical_matches[:5]
                ],
                "hindsight_memories": hindsight_memories[:5],
                "hindsight_reflect_summary": reflect_summary,
            }
            system_msg = (
                "You are AEGIX's evidence-grounded cybersecurity analyst assistant. "
                "STRICT RULES: Only reference facts present in the JSON payload. "
                "Never invent malware family names, threat actor names, or undetected indicators. "
                "Clearly separate observed facts, historical matches, and unverified hypotheses. "
                "Respond ONLY with valid JSON matching keys: "
                "explanation (string), similarities (list of strings), differences (list of strings), "
                "limitations (list of strings), recommended_actions (list of strings)."
            )
            completion = client.chat.completions.create(
                model=settings.groq_model,
                messages=[
                    {"role": "system", "content": system_msg},
                    {"role": "user", "content": json.dumps(prompt_payload)},
                ],
                response_format={"type": "json_object"},
                temperature=0.2,
                max_tokens=700,
            )
            raw = completion.choices[0].message.content or "{}"
            parsed = json.loads(raw)
            return (
                str(parsed.get("explanation") or reflect_summary),
                {
                    "similarities": [str(x) for x in parsed.get("similarities", [])][:6],
                    "differences": [str(x) for x in parsed.get("differences", [])][:6],
                },
                [str(x) for x in parsed.get("limitations", [])][:6],
                [str(x) for x in parsed.get("recommended_actions", [])][:6],
                f"groq:{settings.groq_model}",
            )
        except Exception:
            # Fall back transparently to deterministic evidence engine if Groq fails
            pass

    # Deterministic evidence-grounded fallback (never pretends to be Groq)
    obs_count = len(indicators)
    hist_count = len(historical_matches)
    high_count = sum(1 for i in indicators if i.severity == "high")

    if hist_count > 0:
        linked_ids = ", ".join(m.case_id for m in historical_matches[:3])
        shared_flat = []
        for m in historical_matches[:3]:
            shared_flat.extend(m.shared_indicators)
        shared_preview = ", ".join(sorted(set(shared_flat))[:4])
        explanation = (
            f"Static inspection extracted {obs_count} technical indicator(s) ({high_count} high-severity) for {sample_name}. "
            f"Cross-investigation recall linked this sample to {hist_count} prior case(s) ({linked_ids}) via shared indicator(s): {shared_preview}. "
            f"{reflect_summary}"
        )
        similarities = [
            f"Shared indicators with {m.case_id}: {', '.join(m.shared_indicators[:3])}"
            for m in historical_matches[:3]
        ]
        differences = [
            f"Current case is {sample_type.value.upper()} ({sample_name}); compare artifact scope before attributing.",
        ]
    else:
        explanation = (
            f"Inspection of {sample_name} extracted {obs_count} directly observed indicator(s) ({high_count} high-severity). "
            f"No overlapping prior investigations were recalled from memory, so assessment '{classification.value}' is based solely on current static evidence."
        )
        similarities = ["No direct indicator overlap with prior retained cases."]
        differences = ["Unique technical footprint relative to currently retained memory records."]

    limitations = [
        "Static analysis does not execute binaries or render untrusted pages dynamically.",
        "AI contextual synthesis ran in deterministic evidence mode (configure GROQ_API_KEY for Groq LLM reasoning)."
        if not settings.groq_configured
        else "Groq fallback triggered; review raw indicators directly.",
    ]
    if classification == RiskClassification.BENIGN_INDICATORS:
        limitations.append("Absence of detected malicious indicators never proves a sample or website is definitively safe.")

    actions = [
        "Review all directly observed indicators and confirm provenance before containment.",
        "Retain verified analyst feedback to strengthen future Hindsight recall accuracy.",
    ]
    if classification in {RiskClassification.HIGH_RISK, RiskClassification.SUSPICIOUS}:
        actions.insert(0, "Quarantine or block extracted network/certificate indicators in defensive controls pending triage.")

    return (
        explanation,
        {"similarities": similarities, "differences": differences},
        limitations,
        actions,
        "deterministic_evidence_engine",
    )
