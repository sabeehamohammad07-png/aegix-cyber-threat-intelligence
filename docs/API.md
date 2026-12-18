# AEGIX REST API Reference

Interactive Swagger documentation is available on the running FastAPI backend at `/api/docs`.

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health, SQLite/PostgreSQL dialect, Androguard availability, Hindsight & Groq status |
| `GET` | `/api/dashboard/summary` | KPI totals, 4 chart datasets, and recent investigations |
| `POST` | `/api/analyze/apk` | Multipart `.apk` upload or `demo_variant` form field; returns `202 Accepted` with `case_id` for polling |
| `POST` | `/api/analyze/url` | SSRF-guarded URL analysis (`url`, `perform_network_checks`, `analyst_note`) |
| `GET` | `/api/investigations` | List & filter cases (`sample_type`, `classification`, `search`, `date_from`, `date_to`) |
| `GET` | `/api/investigations/{case_id}` | Full case status, progress, extracted metadata, matches, and report |
| `GET` | `/api/reports/{case_id}` | Structured 11-section report payload |
| `GET` | `/api/threat-intelligence` | React Flow graph nodes/edges, shared indicators, and case correlations |
| `GET` | `/api/memory/status` | Live vs Demo status of Hindsight bank (`aegix-threat-intelligence`) |
| `GET` | `/api/memory/activity` | Chronological log of `retain`, `recall`, and `reflect` operations |
| `POST` | `/api/memory/retain` | Retain or update analyst feedback for a case in Hindsight |
| `POST` | `/api/memory/recall` | Search historical memories using Hindsight `recall()` |
| `POST` | `/api/memory/reflect` | Synthesize reasoning across retained memories using Hindsight `reflect()` |
| `POST` | `/api/demo/reseed` | Restore baseline synthetic demonstration cases |
