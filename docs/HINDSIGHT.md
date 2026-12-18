# Hindsight Persistent Memory Architecture in AEGIX

AEGIX integrates **Hindsight** (`hindsight-client`) as its persistent institutional memory layer for cyber threat intelligence, enabling investigations to remember technical indicators and analyst context across sessions.

---

## Memory Bank

- **Environment Variable:** `HINDSIGHT_BANK_ID` (default: `aegix-threat-intelligence`)
- **Initialization:** `HindsightMemoryService._ensure_bank()` calls `client.create_bank(...)` with skepticism/literalism tuning suitable for security triage (`disposition_skepticism=4`, `disposition_literalism=5`, `enable_observations=True`).

---

## Separate Memory Operations

### 1. Retain (`client.retain(...)` / `POST /api/memory/retain`)
- Stores **only normalized technical evidence** (Case ID, sample type, SHA-256 hash, package/domain, extracted indicators, risk assessment, provenance, timestamp, analyst feedback, and confirmation status).
- **Never** sends raw uploaded `.apk` binaries or sensitive personal data to Hindsight.

### 2. Recall (`client.recall(...)` / `POST /api/memory/recall`)
- Executed automatically during every new APK and Website/URL investigation.
- Searches `aegix-threat-intelligence` using semantic + entity retrieval (`include_entities=True`) to surface prior cases sharing domains, IPs, signing certificates, or brand-impersonation lures while preserving source Case IDs.

### 3. Reflect (`client.reflect(...)` / `POST /api/memory/reflect`)
- Synthesizes similarities, differences, historical patterns, evidence strength, and remaining uncertainty across recalled facts without fabricating threat attribution.

---

## Honest Demonstration Mode

When `HINDSIGHT_BASE_URL` is unconfigured:
- `/api/memory/status` reports `connected: false`, `mode: "demo_mode"`.
- Retain/Recall/Reflect operations fall back to local SQLite investigation records and are explicitly logged as `status: "demo_simulated"`, `mode: "demo_mode"`.
- If `HINDSIGHT_BASE_URL` is configured but unreachable or returns an authentication error, AEGIX reports `mode: "error"` with the real error string.
