"""Security controls: file validation, SHA-256 hashing, SSRF guard, and rate limiting."""

from __future__ import annotations

import hashlib
import ipaddress
import os
import re
import socket
import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict, List, Optional, Tuple
from urllib.parse import urlparse


class SecurityValidationError(ValueError):
    """Raised when input fails security validation (file type, size, or SSRF guard)."""


SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]+")
BLOCKED_HOSTNAMES = {
    "localhost",
    "localhost.localdomain",
    "metadata.google.internal",
    "metadata",
    "169.254.169.254",
    "0.0.0.0",
    "::1",
    "::",
}
BLOCKED_SUFFIXES = (".local", ".internal", ".localhost", ".lan", ".home", ".corp")


def compute_sha256(data: bytes) -> str:
    """Compute lowercase hexadecimal SHA-256 digest of bytes."""
    return hashlib.sha256(data).hexdigest()


def sanitize_filename(filename: str) -> str:
    """Strip directory traversal components and unsafe characters."""
    base = os.path.basename(filename or "sample.apk")
    cleaned = SAFE_FILENAME_RE.sub("_", base).strip("._")
    if not cleaned:
        cleaned = "sample.apk"
    if not cleaned.lower().endswith(".apk"):
        cleaned = f"{cleaned}.apk"
    return cleaned[:120]


def validate_apk_upload(filename: str, data: bytes, max_size_mb: int = 25) -> str:
    """Validate uploaded APK extension, size limits, and ZIP container signature."""
    if not filename or not filename.lower().endswith(".apk"):
        raise SecurityValidationError("Only .apk files are permitted for static analysis.")
    if not data:
        raise SecurityValidationError("Uploaded APK file is empty.")

    max_bytes = max_size_mb * 1024 * 1024
    if len(data) > max_bytes:
        raise SecurityValidationError(
            f"Uploaded APK exceeds maximum allowed size of {max_size_mb} MB."
        )

    # APK packages are ZIP archives starting with PK\x03\x04 (or empty/spanned ZIP signatures).
    if len(data) < 4 or data[:2] != b"PK":
        raise SecurityValidationError(
            "Invalid APK structure: file does not have a valid ZIP/APK header."
        )

    return sanitize_filename(filename)


def is_ip_restricted(ip_str: str) -> bool:
    """Return True if IP address is loopback, private, link-local, multicast, or reserved."""
    try:
        ip_obj = ipaddress.ip_address(ip_str.strip("[]"))
    except ValueError:
        return False

    if (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    ):
        return True

    # Carrier-grade NAT 100.64.0.0/10
    if isinstance(ip_obj, ipaddress.IPv4Address):
        cgnat = ipaddress.ip_network("100.64.0.0/10")
        if ip_obj in cgnat:
            return True
    return False


def validate_and_normalize_url(
    raw_url: str, resolve_dns: bool = False
) -> Tuple[str, str, Optional[str], List[str]]:
    """
    Validate a URL against SSRF and scheme rules.

    Returns (normalized_url, host, resolved_ip_if_available, security_notes).
    Raises SecurityValidationError if the URL is malformed or targets a restricted host.
    """
    candidate = (raw_url or "").strip()
    if not candidate:
        raise SecurityValidationError("URL cannot be empty.")
    if len(candidate) > 2048:
        raise SecurityValidationError("URL exceeds maximum allowed length of 2048 characters.")
    if any(ch in candidate for ch in ("\r", "\n", "\x00")):
        raise SecurityValidationError("URL contains invalid control characters.")

    if "://" not in candidate:
        candidate = f"https://{candidate}"

    parsed = urlparse(candidate)
    scheme = (parsed.scheme or "").lower()
    if scheme not in {"http", "https"}:
        raise SecurityValidationError(
            f"Unsupported URL scheme '{scheme}'. Only http and https are allowed."
        )

    if parsed.username or parsed.password:
        raise SecurityValidationError(
            "Embedded credentials in URLs are rejected for security."
        )

    host = (parsed.hostname or "").strip().lower().rstrip(".")
    if not host:
        raise SecurityValidationError("URL must contain a valid hostname or IP address.")

    if host in BLOCKED_HOSTNAMES or any(host.endswith(suffix) for suffix in BLOCKED_SUFFIXES):
        raise SecurityValidationError(
            f"SSRF protection blocked access to restricted internal/metadata host '{host}'."
        )

    if is_ip_restricted(host):
        raise SecurityValidationError(
            f"SSRF protection blocked restricted/private IP target '{host}'."
        )

    notes: List[str] = []
    resolved_ip: Optional[str] = None

    # Check if host is a public IP literal
    try:
        ipaddress.ip_address(host.strip("[]"))
        resolved_ip = host.strip("[]")
    except ValueError:
        if resolve_dns:
            try:
                infos = socket.getaddrinfo(host, parsed.port or (443 if scheme == "https" else 80))
                ips = []
                for info in infos:
                    ip_val = info[4][0]
                    if is_ip_restricted(ip_val):
                        raise SecurityValidationError(
                            f"SSRF protection blocked '{host}' because DNS resolved to restricted IP '{ip_val}'."
                        )
                    if ip_val not in ips:
                        ips.append(ip_val)
                if ips:
                    resolved_ip = ips[0]
            except SecurityValidationError:
                raise
            except socket.gaierror:
                notes.append("DNS resolution unavailable or domain did not resolve; running static URL inspection.")
            except Exception:
                notes.append("DNS lookup skipped due to network constraints; running static URL inspection.")

    # Normalize URL cleanly
    port_part = f":{parsed.port}" if parsed.port else ""
    path_part = parsed.path or "/"
    query_part = f"?{parsed.query}" if parsed.query else ""
    normalized_url = f"{scheme}://{host}{port_part}{path_part}{query_part}"

    return normalized_url, host, resolved_ip, notes


class InMemoryRateLimiter:
    """Thread-safe sliding-window per-client rate limiter."""

    def __init__(self, max_requests_per_minute: int = 60) -> None:
        self.max_requests = max(1, max_requests_per_minute)
        self._buckets: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def allow(self, client_key: str) -> bool:
        now = time.monotonic()
        cutoff = now - 60.0
        with self._lock:
            q = self._buckets[client_key]
            while q and q[0] < cutoff:
                q.popleft()
            if len(q) >= self.max_requests:
                return False
            q.append(now)
            return True
