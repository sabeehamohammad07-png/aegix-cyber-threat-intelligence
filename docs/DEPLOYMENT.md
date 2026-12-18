# AEGIX Deployment Guide (Vercel Frontend + Dedicated Python Backend)

AEGIX intentionally separates the **Next.js frontend** (hosted on Vercel) from the **FastAPI + Androguard backend** (hosted on a persistent Python/Docker service such as Render, Railway, or Fly.io). Static APK disassembly with Androguard requires Python system dependencies and background execution unsuitable for short-lived serverless functions.

---

## 1. Backend Deployment (Render / Railway / Docker)

The repository includes `backend/Dockerfile`, `backend/render.yaml`, and `backend/Procfile`.

### Option A: Render Blueprint (`backend/render.yaml`)
1. Connect the GitHub repository `aegix-cyber-threat-intelligence` in Render.
2. Create a Web Service with **Root Directory** = `backend`.
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Health check path: `/api/health`
6. Set environment variables on Render:
   - `AEGIX_ENV=production`
   - `AEGIX_ENABLE_DEMO_SEED=true`
   - `AEGIX_CORS_ORIGINS=https://aegix-cyber-threat-intelligence.vercel.app`
   - `AEGIX_CORS_ORIGIN_REGEX=^https://aegix-cyber-threat-intelligence.*\.vercel\.app$` (supports Vercel Preview URLs)
   - `DATABASE_URL=sqlite:///./aegix.db` (or attach managed PostgreSQL `postgresql+psycopg://...` for durable multi-instance persistence)
   - `HINDSIGHT_BASE_URL=https://api.hindsight.vectorize.io` (or your Hindsight endpoint)
   - `HINDSIGHT_API_KEY=<your-hindsight-key>`
   - `HINDSIGHT_BANK_ID=aegix-threat-intelligence`
   - `GROQ_API_KEY=<your-groq-key>`
   - `GROQ_MODEL=llama-3.3-70b-versatile`

---

## 2. Frontend Deployment (Vercel)

1. Import the GitHub repository `aegix-cyber-threat-intelligence` into Vercel.
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Next.js** (Build command: `npm run build`).
4. Set Project Name to `aegix-cyber-threat-intelligence` (preferred production URL: `https://aegix-cyber-threat-intelligence.vercel.app`).
5. Configure **Environment Variables** in Vercel (Production & Preview):
   - `NEXT_PUBLIC_API_BASE_URL=https://<your-deployed-backend-url>` (no trailing slash; **never** put `GROQ_API_KEY` or `HINDSIGHT_API_KEY` in `NEXT_PUBLIC_*`!).
6. Enable Git integration so pushes to `main` trigger Production deployments and pull requests generate Preview deployments.

---

## 3. Production Deployment Checklist

- [ ] No `.env` or secret tokens committed to GitHub.
- [ ] `backend` `/api/health` returns `200 OK` with `database_ok: true` and `androguard_available: true`.
- [ ] `AEGIX_CORS_ORIGINS` includes the exact Vercel production domain.
- [ ] `NEXT_PUBLIC_API_BASE_URL` on Vercel points to the live HTTPS backend (not `localhost`).
- [ ] Verify Hindsight Memory page (`/app/memory`) shows `Live Hindsight Connected` (if credentials configured) or honest `Demo Mode`.
- [ ] Test APK upload, URL analysis, SSRF rejection (`http://169.254.169.254`), and report export on the public Vercel URL.
