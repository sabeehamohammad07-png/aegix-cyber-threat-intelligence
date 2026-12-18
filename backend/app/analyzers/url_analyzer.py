"""Safe Website and URL threat analyzer with strict SSRF controls."""

from __future__ import annotations

import ipaddress
import re
import socket
import ssl
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import unquote, urlparse

import httpx

from app.core.security import SecurityValidationError, validate_and_normalize_url
from app.models.schemas import (
    EvidenceProvenance,
    IndicatorItem,
    RiskClassification,
    UrlTechnicalMetadata,
)

SUSPICIOUS_TLDS = {
    "xyz", "top", "click", "zip", "mov", "tk", "ml", "ga", "cf", "gq", "work", "support",
}
BRAND_TOKENS = [
    "securebank", "paypal", "microsoft", "google", "apple", "amazon",
    "binance", "coinbase", "chase", "wellsfargo", "metamask", "netflix",
]
LURE_TOKENS = [
    "verify", "login", "signin", "update", "secure", "account", "session",
    "auth", "wallet", "confirm", "unlock", "billing", "support", "patch",
]
RFC_RESERVED_TEST_TLDS = {"test", "example", "invalid"}


def _count_encoding_depth(raw: str) -> int:
    depth = 0
    current = raw
    for _ in range(4):
        decoded = unquote(current)
        if decoded == current:
            break
        depth += 1
        current = decoded
    return depth


def _safe_network_probe(normalized_url: str, host: str) -> Tuple[Optional[bool], Dict[str, Any], List[str], List[str], List[str]]:
    """
    Perform bounded, SSRF-checked TLS and redirect header inspection.
    Never downloads large payloads or executes content.
    """
    tls_info: Dict[str, Any] = {}
    redirects: List[str] = []
    external_resources: List[str] = []
    notes: List[str] = []
    https_ok: Optional[bool] = None

    parsed = urlparse(normalized_url)
    tld = host.split(".")[-1] if "." in host else ""
    if tld in RFC_RESERVED_TEST_TLDS:
        notes.append(f"Skipped live network probe for RFC 2606 reserved domain '.{tld}'.")
        return None, tls_info, redirects, external_resources, notes

    if parsed.scheme == "https":
        try:
            ctx = ssl.create_default_context()
            with socket.create_connection((host, parsed.port or 443), timeout=3.0) as sock:
                with ctx.wrap_socket(sock, server_hostname=host) as ssock:
                    cert = ssock.getpeercert()
                    https_ok = True
                    if cert:
                        issuer = dict(x[0] for x in cert.get("issuer", ()))
                        tls_info = {
                            "issuer": issuer.get("organizationName") or issuer.get("commonName") or "Unknown",
                            "not_after": cert.get("notAfter", ""),
                            "version": ssock.version() or "TLS",
                        }
        except Exception as exc:
            https_ok = False
            notes.append(f"TLS handshake check did not complete ({type(exc).__name__}).")

    # Safe HEAD / bounded GET with manual SSRF-validated redirects (max 3 hops)
    current_url = normalized_url
    try:
        with httpx.Client(timeout=3.5, follow_redirects=False) as client:
            for _ in range(3):
                resp = client.head(current_url, headers={"User-Agent": "AEGIX-ThreatIntel/1.0"})
                if resp.status_code in (301, 302, 303, 307, 308):
                    loc = resp.headers.get("location")
                    if not loc:
                        break
                    # Resolve relative redirect safely against current_url
                    next_url = str(httpx.URL(current_url).join(loc))
                    # Validate redirect target against SSRF before following!
                    validated_next, _, _, _ = validate_and_normalize_url(next_url, resolve_dns=True)
                    redirects.append(validated_next)
                    current_url = validated_next
                else:
                    break
    except SecurityValidationError as ssrf_exc:
        notes.append(f"Redirect blocked by SSRF policy: {ssrf_exc}")
    except Exception as exc:
        notes.append(f"Bounded HTTP header probe unavailable ({type(exc).__name__}); using static URL analysis.")

    return https_ok, tls_info, redirects, external_resources, notes


def analyze_url_target(
    raw_url: str, perform_network_checks: bool = False
) -> Tuple[UrlTechnicalMetadata, List[IndicatorItem], RiskClassification, float]:
    """Analyze a website/URL safely using static heuristics and optional SSRF-guarded metadata checks."""
    normalized_url, host, resolved_ip, ssrf_notes = validate_and_normalize_url(
        raw_url, resolve_dns=perform_network_checks
    )
    parsed = urlparse(normalized_url)
    scheme = parsed.scheme.lower()
    path_and_query = f"{parsed.path}?{parsed.query}".lower()

    is_ip_based = False
    try:
        ipaddress.ip_address(host.strip("[]"))
        is_ip_based = True
    except ValueError:
        is_ip_based = False

    labels = host.split(".") if not is_ip_based else []
    tld = labels[-1] if len(labels) >= 2 else None
    subdomain = ".".join(labels[:-2]) if len(labels) > 2 else None
    is_punycode = any(lbl.startswith("xn--") for lbl in labels)
    has_misleading_chars = any(ord(ch) > 127 for ch in raw_url) or bool(re.search(r"[01]|\-\-", host))
    encoding_depth = _count_encoding_depth(raw_url)

    brand_signals: List[str] = []
    suspicious_patterns: List[str] = []

    matched_brands = [b for b in BRAND_TOKENS if b in host or b in path_and_query]
    matched_lures = [l for l in LURE_TOKENS if l in host or l in path_and_query]

    if matched_brands and matched_lures:
        brand_signals.append(
            f"Brand keyword(s) ({', '.join(matched_brands)}) paired with verification/lure term(s) ({', '.join(matched_lures)})"
        )
    elif matched_brands and tld in SUSPICIOUS_TLDS:
        brand_signals.append(
            f"Brand keyword(s) ({', '.join(matched_brands)}) hosted on higher-abuse TLD '.{tld}'"
        )

    if is_ip_based:
        suspicious_patterns.append("Direct IP-literal URL instead of registered domain name")
    if is_punycode:
        suspicious_patterns.append("Internationalized punycode ('xn--') label detected (possible IDN homograph)")
    if subdomain and len(subdomain.split(".")) >= 2:
        suspicious_patterns.append(f"Deeply nested subdomain structure ({subdomain})")
    if tld and tld in SUSPICIOUS_TLDS:
        suspicious_patterns.append(f"Higher-risk or disposable TLD '.{tld}'")
    if encoding_depth >= 2 or "%40" in raw_url.lower():
        suspicious_patterns.append("Multi-layer URL percent-encoding detected")
    if scheme == "http" and matched_lures:
        suspicious_patterns.append("Unencrypted HTTP transport combined with credential/lure keywords")
    if len(normalized_url) > 120:
        suspicious_patterns.append("Unusually long URL path/query string")
    if not brand_signals and matched_lures and len(matched_lures) >= 2:
        suspicious_patterns.append(f"Multiple credential-lure keywords in URL ({', '.join(matched_lures)})")

    https_available: Optional[bool] = True if scheme == "https" else False
    tls_info: Dict[str, Any] = {}
    redirects: List[str] = []
    external_resources: List[str] = []
    inspection_mode = "static_url_analysis"

    if perform_network_checks:
        inspection_mode = "static_plus_safe_network_checks"
        probe_https, tls_info, redirects, external_resources, probe_notes = _safe_network_probe(
            normalized_url, host
        )
        if probe_https is not None:
            https_available = probe_https
        ssrf_notes.extend(probe_notes)
        if len(redirects) >= 2:
            suspicious_patterns.append(f"Multi-hop HTTP redirect chain observed ({len(redirects)} hops)")

    # Build normalized indicators
    indicators: List[IndicatorItem] = [
        IndicatorItem(
            type="domain" if not is_ip_based else "ip",
            value=host,
            severity="medium" if (brand_signals or is_ip_based or is_punycode) else "info",
            description="Target host extracted from normalized URL.",
            provenance=EvidenceProvenance.OBSERVED,
        )
    ]
    if resolved_ip and resolved_ip != host:
        indicators.append(
            IndicatorItem(
                type="ip",
                value=resolved_ip,
                severity="info",
                description="DNS-resolved public IPv4/IPv6 address.",
                provenance=EvidenceProvenance.OBSERVED,
            )
        )
    for sig in brand_signals:
        indicators.append(
            IndicatorItem(
                type="pattern",
                value=sig,
                severity="high",
                description="Potential brand impersonation pattern in domain/path.",
                provenance=EvidenceProvenance.OBSERVED,
            )
        )
    for pat in suspicious_patterns:
        indicators.append(
            IndicatorItem(
                type="pattern",
                value=pat,
                severity="medium",
                description="Structural URL anomaly indicator.",
                provenance=EvidenceProvenance.OBSERVED,
            )
        )

    # Risk scoring
    score = 0.0
    if brand_signals:
        score += 0.45
    if is_punycode or is_ip_based:
        score += 0.30
    score += min(0.40, len(suspicious_patterns) * 0.14)

    if score >= 0.65:
        classification = RiskClassification.HIGH_RISK
        confidence = min(0.92, round(0.65 + score * 0.25, 2))
    elif score >= 0.28:
        classification = RiskClassification.SUSPICIOUS
        confidence = round(0.58 + score * 0.28, 2)
    else:
        classification = RiskClassification.BENIGN_INDICATORS
        confidence = 0.64  # Explicitly restrained; static syntax never proves safety

    metadata = UrlTechnicalMetadata(
        submitted_url=raw_url,
        normalized_url=normalized_url,
        scheme=scheme,
        domain=host,
        subdomain=subdomain,
        tld=tld,
        is_ip_based=is_ip_based,
        is_punycode=is_punycode,
        has_misleading_chars=has_misleading_chars,
        url_encoding_depth=encoding_depth,
        brand_impersonation_signals=brand_signals,
        suspicious_patterns=suspicious_patterns,
        resolved_ip=resolved_ip,
        https_available=https_available,
        tls_info=tls_info,
        redirect_chain=redirects,
        external_resources=external_resources,
        inspection_mode=inspection_mode,
        ssrf_notes=ssrf_notes,
    )
    return metadata, indicators, classification, confidence
