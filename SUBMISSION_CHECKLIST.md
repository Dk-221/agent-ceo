# GitHub & Hack2Skill Submission Checklist

## 1. Repository & Code Hygiene
- [x] `.gitignore` excludes `node_modules/`, `.venv/`, `dist/`, `__pycache__/`, `.pytest_cache/`, `.env`, and logs.
- [x] `backend/.env.example` and `frontend/.env.example` included; zero real API keys committed.
- [x] `LICENSE` (MIT) and `README.md` with Mermaid architecture diagram included.
- [x] `screenshots/` directory initialized with capture guide (capture live browser screenshots before final upload).
- [ ] Verify clean ZIP archive is strictly below 20 MB.

## 2. Functional Verification
- [x] `GET /health` returns service and Live/Demo status.
- [x] `POST /api/plan` and `POST /api/plan/stream` execute Mastermind -> Workhorse -> Deterministic Validator -> Devil's Advocate loop.
- [x] Demo Mode clearly labelled (`DEMO MODE`) and demonstrates issue detection + Cycle 2 revision + approval.
- [x] Live Mode uses Google Gemini API with structured Pydantic validation, timeouts, and missing-key error handling.
- [x] Tested Workshop (₹20,000 / 100 guests), College Fest (₹1,00,000 / 500 guests), Birthday Party (₹10,000 / 30 guests), and deliberate budget overrun revision.
- [x] Frontend interactive checklist persists in `localStorage`; PDF download, Copy, and Print work.

## 3. Public Deployment Steps (Manual)
- [ ] Push repository to a public GitHub repository.
- [ ] Deploy `backend/` to **Render** using `render.yaml` (set `GEMINI_API_KEY` and `ALLOWED_ORIGINS` env vars).
- [ ] Deploy `frontend/` to **Vercel** (Root Directory: `frontend`, set `VITE_API_BASE_URL` to your Render backend URL).
- [ ] Update `<INSERT_GITHUB_REPO_URL>` and `<INSERT_LIVE_VERCEL_URL>` in `README.md` and `LINKEDIN_POST.md`.
- [ ] Publish LinkedIn post manually and submit GitHub + Live URL + ZIP on **Hack2Skill**.
