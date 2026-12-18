"""Safe static Android APK analyzer using Androguard with structured ZIP fallback."""

from __future__ import annotations

import hashlib
import os
import re
import tempfile
import zipfile
from typing import Dict, List, Tuple

from app.core.security import compute_sha256
from app.models.schemas import (
    ApkTechnicalMetadata,
    EvidenceProvenance,
    IndicatorItem,
    PermissionAnalysisItem,
    RiskClassification,
)

try:
    from androguard.core.apk import APK as AndroguardAPK
    from androguard.core.dex import DEX as AndroguardDEX
    from androguard.core.analysis.analysis import Analysis as AndroguardAnalysis
    ANDROGUARD_AVAILABLE = True
except Exception:
    AndroguardAPK = None  # type: ignore[assignment]
    AndroguardDEX = None  # type: ignore[assignment]
    AndroguardAnalysis = None  # type: ignore[assignment]
    ANDROGUARD_AVAILABLE = False

URL_RE = re.compile(r"https?://[A-Za-z0-9.\-_/:?=&%#~+]+")
IPV4_RE = re.compile(r"\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b")
DOMAIN_RE = re.compile(r"\b[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+){1,4}\.(?:com|net|org|io|info|xyz|top|test|app|ru|cn|biz|uk)\b")

SUSPICIOUS_STRING_MARKERS = [
    "AccessibilityEvent",
    "BIND_ACCESSIBILITY_SERVICE",
    "SmsManager",
    "DexClassLoader",
    "Runtime.getRuntime().exec",
    "su ",
    "/system/bin/su",
    "overlay",
    "otp",
    "keylog",
    "phish",
    "DeviceAdminReceiver",
]

PERMISSION_KNOWLEDGE: Dict[str, Tuple[str, str, str, str]] = {
    "android.permission.READ_SMS": (
        "READ_SMS",
        "Messaging",
        "sensitive",
        "Grants read access to SMS inbox; legitimate in messaging apps, high scrutiny in utility/updater APKs.",
    ),
    "android.permission.RECEIVE_SMS": (
        "RECEIVE_SMS",
        "Messaging",
        "sensitive",
        "Intercepts incoming SMS broadcasts; often monitored when combined with network permissions.",
    ),
    "android.permission.SEND_SMS": (
        "SEND_SMS",
        "Messaging",
        "sensitive",
        "Allows sending SMS messages; warrants verification to rule out premium-rate or worm behavior.",
    ),
    "android.permission.BIND_ACCESSIBILITY_SERVICE": (
        "BIND_ACCESSIBILITY_SERVICE",
        "Accessibility",
        "critical_combination",
        "Provides screen-reading and UI automation capabilities; dangerous only when misused or paired with covert exfiltration.",
    ),
    "android.permission.SYSTEM_ALERT_WINDOW": (
        "SYSTEM_ALERT_WINDOW",
        "Display Overlay",
        "elevated",
        "Allows drawing overlays over other applications; legitimate in chat heads/screen tools, risky in phishing overlays.",
    ),
    "android.permission.REQUEST_INSTALL_PACKAGES": (
        "REQUEST_INSTALL_PACKAGES",
        "Package Management",
        "elevated",
        "Enables prompting installation of additional APKs (dropper indicator when unexplained).",
    ),
    "android.permission.READ_CONTACTS": (
        "READ_CONTACTS",
        "Personal Data",
        "elevated",
        "Accesses address book entries.",
    ),
    "android.permission.RECORD_AUDIO": (
        "RECORD_AUDIO",
        "Microphone",
        "elevated",
        "Accesses device microphone.",
    ),
    "android.permission.CAMERA": (
        "CAMERA",
        "Camera",
        "normal",
        "Standard camera access; context-dependent.",
    ),
    "android.permission.INTERNET": (
        "INTERNET",
        "Network",
        "normal",
        "Standard network access permission used by most Android apps.",
    ),
    "android.permission.ACCESS_NETWORK_STATE": (
        "ACCESS_NETWORK_STATE",
        "Network",
        "normal",
        "Checks connectivity status.",
    ),
}


def classify_permissions(permissions: List[str]) -> List[PermissionAnalysisItem]:
    items: List[PermissionAnalysisItem] = []
    for perm in sorted(set(permissions)):
        if perm in PERMISSION_KNOWLEDGE:
            short, cat, level, rationale = PERMISSION_KNOWLEDGE[perm]
        else:
            short = perm.split(".")[-1]
            cat = "Other"
            level = "normal"
            rationale = "Standard or vendor-specific Android permission; presence alone does not imply malice."
        items.append(
            PermissionAnalysisItem(
                name=perm,
                short_name=short,
                category=cat,
                risk_level=level,
                rationale=rationale,
            )
        )
    return items


def _extract_ascii_strings_from_zip(apk_path: str, max_bytes_per_entry: int = 2_000_000) -> List[str]:
    strings: List[str] = []
    printable_re = re.compile(rb"[\x20-\x7e]{5,240}")
    with zipfile.ZipFile(apk_path, "r") as zf:
        for info in zf.infolist():
            if info.file_size > max_bytes_per_entry or info.is_dir():
                continue
            name_lower = info.filename.lower()
            if name_lower.endswith((".png", ".jpg", ".jpeg", ".webp", ".ogg", ".mp3", ".ttf")):
                continue
            try:
                raw = zf.read(info.filename)
                for match in printable_re.findall(raw):
                    strings.append(match.decode("ascii", errors="ignore"))
            except Exception:
                continue
    return strings


def analyze_apk_bytes(filename: str, data: bytes) -> Tuple[ApkTechnicalMetadata, List[IndicatorItem], RiskClassification, float]:
    """
    Perform non-executing static analysis on APK bytes.

    Uses Androguard when valid DEX/Manifest binary tables are present, and falls back
    gracefully to ZIP/manifest string inspection if an archive is partial or synthetic.
    """
    sha256 = compute_sha256(data)
    file_size = len(data)

    package_name = None
    app_name = None
    version_name = None
    version_code = None
    min_sdk = None
    target_sdk = None
    permissions: List[str] = []
    activities: List[str] = []
    services: List[str] = []
    receivers: List[str] = []
    certs: List[Dict[str, str]] = []
    raw_strings: List[str] = []
    engine_used = "zip_static_fallback"
    manifest_summary: Dict[str, object] = {}

    tmp_path = ""
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=".apk") as tmp:
            tmp.write(data)
            tmp_path = tmp.name

        if ANDROGUARD_AVAILABLE and AndroguardAPK is not None:
            try:
                a = AndroguardAPK(tmp_path)
                engine_used = "androguard"
                package_name = a.get_package() or None
                app_name = a.get_app_name() or None
                version_name = str(a.get_androidversion_name() or "") or None
                version_code = str(a.get_androidversion_code() or "") or None
                min_sdk = str(a.get_min_sdk_version() or "") or None
                target_sdk = str(a.get_target_sdk_version() or "") or None
                permissions = list(a.get_permissions() or [])
                activities = list(a.get_activities() or [])
                services = list(a.get_services() or [])
                receivers = list(a.get_receivers() or [])

                try:
                    for cert in a.get_certificates() or []:
                        fp = hashlib.sha256(cert.dump()).hexdigest()[:24].upper()
                        subject = getattr(cert, "subject", None)
                        certs.append(
                            {
                                "subject": str(subject.human_friendly) if subject else "Certificate",
                                "fingerprint_sha256": fp,
                            }
                        )
                except Exception:
                    pass

                if AndroguardDEX is not None and AndroguardAnalysis is not None:
                    try:
                        dx = AndroguardAnalysis()
                        for dex_bytes in a.get_all_dex():
                            dx.add(AndroguardDEX(dex_bytes))
                        for s_obj in dx.get_strings():
                            val = s_obj.get_value()
                            if val:
                                raw_strings.append(str(val))
                    except Exception:
                        pass

                manifest_summary = {
                    "activities_count": len(activities),
                    "services_count": len(services),
                    "receivers_count": len(receivers),
                    "permissions_count": len(permissions),
                }
            except Exception:
                # Fall back to safe ZIP inspection if Androguard encounters non-standard/partial APK
                engine_used = "zip_static_fallback"

        # Always supplement with ZIP string scan (safe for synthetic/minimal APKs too)
        zip_strings = _extract_ascii_strings_from_zip(tmp_path)
        raw_strings.extend(zip_strings)

        # Parse JSON or XML metadata if present in synthetic/test APK
        with zipfile.ZipFile(tmp_path, "r") as zf:
            names = zf.namelist()
            manifest_summary["archive_entries"] = len(names)
            if "aegix-manifest.json" in names and not package_name:
                import json

                try:
                    meta = json.loads(zf.read("aegix-manifest.json").decode("utf-8"))
                    package_name = meta.get("package_name") or package_name
                    app_name = meta.get("app_name") or app_name
                    version_name = meta.get("version_name") or version_name
                    version_code = str(meta.get("version_code") or "") or version_code
                    min_sdk = str(meta.get("min_sdk") or "") or min_sdk
                    target_sdk = str(meta.get("target_sdk") or "") or target_sdk
                    permissions.extend(meta.get("permissions", []))
                    activities.extend(meta.get("activities", []))
                    services.extend(meta.get("services", []))
                    receivers.extend(meta.get("receivers", []))
                    if meta.get("signing_certificate"):
                        certs.append(
                            {
                                "subject": meta.get("cert_subject", "Embedded Certificate"),
                                "fingerprint_sha256": str(meta["signing_certificate"]),
                            }
                        )
                    engine_used = f"{engine_used}+manifest_metadata"
                except Exception:
                    pass
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass

    joined_blob = "\n".join(raw_strings)

    # Extract indicators safely
    urls = sorted({u.rstrip(".,;)") for u in URL_RE.findall(joined_blob) if not u.startswith("http://schemas.android.com")})[:30]
    ips = sorted({ip for ip in IPV4_RE.findall(joined_blob) if not ip.startswith(("0.", "127."))})[:20]
    domains = sorted(
        {
            d.lower()
            for d in DOMAIN_RE.findall(joined_blob)
            if "android.com" not in d.lower() and "w3.org" not in d.lower()
        }
    )[:25]
    network_indicators = sorted(set(domains + ips))

    suspicious_strings: List[str] = []
    for marker in SUSPICIOUS_STRING_MARKERS:
        if marker.lower() in joined_blob.lower():
            suspicious_strings.append(marker)

    code_patterns: List[str] = []
    perm_set = set(permissions)
    if "android.permission.READ_SMS" in perm_set and "android.permission.INTERNET" in perm_set:
        code_patterns.append("SMS read capability combined with network egress permission")
    if "android.permission.BIND_ACCESSIBILITY_SERVICE" in perm_set and "android.permission.SYSTEM_ALERT_WINDOW" in perm_set:
        code_patterns.append("Accessibility service combined with screen overlay permission")
    if "DexClassLoader" in suspicious_strings:
        code_patterns.append("Dynamic DEX code loading indicator (DexClassLoader)")
    if "Runtime.getRuntime().exec" in suspicious_strings:
        code_patterns.append("Shell command execution string marker")

    perm_analysis = classify_permissions(permissions)

    # Build normalized indicators
    indicators: List[IndicatorItem] = []
    for u in urls[:10]:
        indicators.append(
            IndicatorItem(
                type="url",
                value=u,
                severity="medium" if "http://" in u or ".test" in u else "info",
                description="Embedded URL extracted from static APK string inspection.",
                provenance=EvidenceProvenance.OBSERVED,
            )
        )
    for ip in ips[:8]:
        indicators.append(
            IndicatorItem(
                type="ip",
                value=ip,
                severity="medium",
                description="Hardcoded IPv4 literal found in APK strings.",
                provenance=EvidenceProvenance.OBSERVED,
            )
        )
    for cert in certs[:3]:
        fp = cert.get("fingerprint_sha256", "")
        if fp:
            indicators.append(
                IndicatorItem(
                    type="cert",
                    value=fp,
                    severity="info",
                    description=f"Signing certificate fingerprint ({cert.get('subject', 'Unknown')}).",
                    provenance=EvidenceProvenance.OBSERVED,
                )
            )
    for pattern in code_patterns:
        indicators.append(
            IndicatorItem(
                type="pattern",
                value=pattern,
                severity="high" if "Accessibility" in pattern or "SMS" in pattern else "medium",
                description="Combined static indicator pattern requiring analyst context.",
                provenance=EvidenceProvenance.OBSERVED,
            )
        )

    # Evidence-backed risk scoring (never based on a single benign permission)
    score = 0.0
    if len(code_patterns) >= 2:
        score += 0.45
    elif len(code_patterns) == 1:
        score += 0.25

    sensitive_count = sum(1 for p in perm_analysis if p.risk_level in {"sensitive", "critical_combination"})
    if sensitive_count >= 2:
        score += 0.25
    elif sensitive_count == 1:
        score += 0.10

    if len(suspicious_strings) >= 3:
        score += 0.20
    elif suspicious_strings:
        score += 0.10

    if urls or ips:
        score += 0.10

    if not package_name and not permissions and not urls and not ips:
        classification = RiskClassification.INCONCLUSIVE
        confidence = 0.35
    elif score >= 0.65:
        classification = RiskClassification.HIGH_RISK
        confidence = min(0.95, round(0.65 + score * 0.28, 2))
    elif score >= 0.30:
        classification = RiskClassification.SUSPICIOUS
        confidence = round(0.55 + score * 0.30, 2)
    else:
        classification = RiskClassification.BENIGN_INDICATORS
        confidence = 0.68

    metadata = ApkTechnicalMetadata(
        file_name=filename,
        file_size_bytes=file_size,
        sha256=sha256,
        package_name=package_name,
        app_name=app_name,
        version_name=version_name,
        version_code=version_code,
        min_sdk=min_sdk,
        target_sdk=target_sdk,
        permissions=sorted(set(permissions)),
        permission_analysis=perm_analysis,
        activities=sorted(set(activities)),
        services=sorted(set(services)),
        receivers=sorted(set(receivers)),
        signing_certificates=certs,
        embedded_urls=urls,
        network_indicators=network_indicators,
        suspicious_strings=suspicious_strings,
        code_patterns=code_patterns,
        analyzer_engine=engine_used,
        manifest_summary=manifest_summary,
    )
    return metadata, indicators, classification, confidence
