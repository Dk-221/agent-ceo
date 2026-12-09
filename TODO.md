# Remaining Submission TODOs (Environment-Dependent)

No GitHub repository URL, Render backend URL, or Vercel frontend URL was present in environment variables or config, so the following placeholders were intentionally preserved:

1. **`README.md` (line 3)**: Replace `<OWNER>/<REPO>` in the GitHub Actions CI badge URL with your GitHub username and repository name after pushing.
2. **`LINKEDIN_POST.md`**:
   - Replace `<INSERT_GITHUB_REPO_URL>` with your public GitHub repository URL.
   - Replace `<INSERT_LIVE_VERCEL_URL>` with your deployed Vercel frontend URL.
3. **`README.md` (Section 10 — Demo GIF)**: Record a short animated walkthrough (`screenshots/demo.gif`, kept well under repo size limits) and embed it in place of the demo GIF placeholder.
4. **Cloud Deployment & Live Gemini Benchmarking**:
   - Set `GEMINI_API_KEY` and `ALLOWED_ORIGINS` on Render and deploy `backend/` via `render.yaml`.
   - Set `VITE_API_BASE_URL` on Vercel and deploy `frontend/` (uses `frontend/vercel.json`).
   - Optionally re-run `python benchmark/run_benchmark.py --mode live` with a live `GEMINI_API_KEY` to publish live LLM benchmark numbers alongside the Demo Mode baseline.
