# AEGIX — AI-Driven Cyber Threat Intelligence & Persistent Memory System

> **Threat Intelligence That Remembers.**  
> *Investigate Today. Remember Tomorrow. Detect Smarter.*

AEGIX is a full-stack cybersecurity threat intelligence prototype that analyzes **Android APK packages** and **suspicious websites/URLs**, correlates technical indicators across investigations, and integrates **Hindsight** persistent memory (`retain`, `recall`, `reflect`) so historical findings actively inform future security assessments.

---

## Problem Statement

Conventional malware and URL scanners treat every submission in isolation. Once a scan finishes, analysts lose the context linking yesterday's APK signing certificate, embedded endpoint, or phishing domain to today's new submission.

## Proposed Solution

AEGIX pairs safe static cybersecurity analysis with **Hindsight persistent memory** and structured AI reasoning:

1. **Non-Executing APK Static Analysis (Androguard):** Extracts SHA-256 hashes, package/version metadata, permissions (with combined-risk evaluation), activities/services/receivers, signing certificates, and embedded network indicators without ever installing or running the binary.
2. **SSRF-Guarded Website & URL Analysis:** Validates URL structure, detects IP-literal URLs, punycode (`xn--`), misleading characters, and brand-impersonation lures while blocking loopback, private networks, link-local, and cloud metadata endpoints (`169.254.169.254`).
3. **Hindsight Persistent Memory (`aegix-threat-intelligence`):** Implements separate **Retain**, **Recall**, and **Reflect** operations via the official `hindsight-client` SDK (with an explicitly labeled Demo Memory fallback when unconfigured).
4. **Shared Threat Intelligence Graph:** Connects APK samples, websites, IP indicators, and signing certificates in an interactive React Flow graph backed strictly by observed/retrieved evidence.
5. **11-Section Evidence-Grounded Reports:** Clearly separates **Directly Observed Facts**, **Historical Observations**, **AI Interpretations** (Groq structured outputs or deterministic fallback), and **Unverified Hypotheses**.

---

## System Architecture

```mermaid
flowchart LR
    User["Analyst / Browser UI (Next.js App Router)"] -->|"HTTPS REST"| API["FastAPI Backend (Python 3.12)"]
    API -->|"Static Inspection"| APK["Androguard APK Analyzer"]
    API -->|"SSRF-Guarded Checks"| URL["URL & Domain Analyzer"]
    API -->|"Persist Cases & Ops"| DB[("SQLite / PostgreSQL")]
    API -->|"Retain / Recall / Reflect"| HS["Hindsight Memory Bank (aegix-threat-intelligence)"]
    API -->|"Structured JSON Reasoning"| GROQ["Groq LLM API"]
    APK --> CORR["Shared Intelligence & Graph Engine"]
    URL --> CORR
    HS --> CORR
```

---

## Repository Structure

```text
aegix-cyber-threat-intelligence/
├── frontend/                  # Next.js App Router + TypeScript + Tailwind CSS
│   ├── src/app/               # Public pages (/, /features, /how-it-works, /technology, /about, /contact, /get-started)
│   │                          # Workspace pages (/app, /app/apk, /app/website, /app/intelligence, /app/history, /app/memory, /app/reports, /app/settings)
│   ├── src/components/        # Brand logo, AppShell, Landing sections, Badges
│   ├── src/services/          # Typed REST client + honest offline demo fallback
│   └── src/types/             # TypeScript contracts mirroring Pydantic schemas
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI entrypoint, CORS, lifespan seeding
│   │   ├── api/routes.py      # Modular REST endpoints (/api/*)
│   │   ├── analyzers/         # Androguard static APK analyzer & SSRF-guarded URL analyzer
│   │   ├── intelligence/      # Cross-sample correlation & React Flow graph builder
│   │   ├── memory/            # Official Hindsight SDK integration + Demo fallback
│   │   ├── models/schemas.py  # Pydantic v2 request/response contracts
│   │   ├── reports/           # 11-section investigation report builder
│   │   ├── services/          # Async APK job queue, dashboard aggregation, Groq reasoning
│   │   └── database/          # SQLAlchemy SQLite/PostgreSQL persistence & demo seeder
│   ├── tests/test_aegix.py    # Pytest suite (API, SSRF, APK, Hindsight, DB)
│   ├── Dockerfile             # Container image for Python backend hosting
│   ├── render.yaml            # Render web service blueprint
│   └── requirements.txt
├── datasets/                  # Generator for safe synthetic .apk test files
├── docs/                      # API and Deployment documentation
├── .env.example               # Placeholder environment variables
└── .gitignore
```

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons, Framer Motion, Recharts, React Flow (`@xyflow/react`), React Hook Form, Zod |
| **Backend** | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy (SQLite default, PostgreSQL upgrade path), Androguard, `httpx` |
| **Memory** | Hindsight (`hindsight-client` SDK — `retain`, `recall`, `reflect`) |
| **AI Reasoning** | Groq Python SDK (`llama-3.3-70b-versatile` configurable via env) with deterministic evidence fallback |
| **Hosting** | Frontend on **Vercel** · Backend on **Render / Railway / Fly.io** · Memory on **Hindsight Cloud / Self-hosted** |

---

## Hindsight Integration

AEGIX maintains a dedicated memory bank (`HINDSIGHT_BANK_ID=aegix-threat-intelligence`) via `backend/app/memory/hindsight_service.py`:

- **Retain (`POST /api/memory/retain`):** Stores normalized case summaries, SHA-256 hashes, extracted domains/IPs/certificates, assessments, provenance, and analyst feedback—never raw APK binaries or PII.
- **Recall (`POST /api/memory/recall`):** Queries Hindsight semantic + entity retrieval when new APKs or URLs are analyzed to surface historical overlaps.
- **Reflect (`POST /api/memory/reflect`):** Synthesizes similarities, differences, and remaining uncertainty across retained investigations.

If `HINDSIGHT_BASE_URL` is not configured, AEGIX transparently enters **Demo Memory Mode** using local SQLite persistence and labels every operation as `demo_simulated`—never faking a live Hindsight connection.

---

## Running Locally

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

FastAPI Swagger docs: `http://127.0.0.1:8000/api/docs`

### 2. Frontend (Next.js)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

### 3. Running Tests

```powershell
# Backend tests
cd backend
.\.venv\Scripts\python.exe -m pytest -v

# Frontend checks
cd frontend
npm run typecheck
npm run lint
npm run build
```

---

## Security & Reliability Controls

- **Zero APK Execution:** Uploaded APKs are validated by `.apk` extension, 25 MB size cap, and ZIP magic header before static inspection.
- **SSRF Protection:** Blocks `localhost`, loopback (`127.0.0.1`, `::1`), RFC 1918 private ranges, carrier-grade NAT (`100.64.0.0/10`), and cloud metadata IPs (`169.254.169.254`), including DNS resolution and redirect hop checks.
- **Rate Limiting & CORS:** Sliding-window per-client rate limiting and explicit origin allowlists.
- **Secret Hygiene:** `.env.example` contains placeholders only; API keys (`GROQ_API_KEY`, `HINDSIGHT_API_KEY`) stay strictly server-side and are never placed in `NEXT_PUBLIC_*` variables.

---

## Deployment

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for step-by-step instructions to deploy the frontend to **Vercel** (`aegix-cyber-threat-intelligence.vercel.app`) and host the FastAPI backend separately on **Render** or **Railway**, plus [`docs/API.md`](docs/API.md) for endpoint contracts.

---

## Future Enhancements

- PostgreSQL (`pgvector`) + Redis worker queue for multi-tenant high-volume APK analysis.
- Optional analyst authentication (OAuth/OIDC) and role-based case confirmation workflows.
- Enrichment adapters (VirusTotal, URLScan, AbuseIPDB) behind explicit user-configured API keys.
