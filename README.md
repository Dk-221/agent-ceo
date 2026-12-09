# AGENT CEO — Multi-Agent AI Event Planner

[![Agent CEO CI](https://github.com/Dk-221/agent-ceo/actions/workflows/ci.yml/badge.svg)](https://github.com/Dk-221/agent-ceo/actions/workflows/ci.yml)

> **Three AI Agents. One Perfectly Planned Event.**
> Built for **Prompt Wars × Syntax Squad Hackathon | Hack2Skill Submission**
> **Live App:** https://agent-ceo-369386883110.asia-south1.run.app

---

## 1. Problem Statement

Organizing college fests, workshops, conferences, corporate events, and birthday parties requires balancing tight budgets, non-overlapping schedules, vendor logistics, and multi-phase checklists.

Manual planning—and even single-prompt AI planners—frequently suffer from:
- **Silent budget overruns** where category allocations exceed the total budget.
- **Conflicting or unrealistic schedules** with overlapping time blocks or missing setup/cleanup buffers.
- **Forgotten operational tasks** across pre-event, during-event, and post-event phases.
- **Lack of self-critique**: a single AI model generates a plan quickly but rarely audits its own arithmetic or operational blind spots.

---

## 2. Solution Overview & Why Three Agents Beat Single-AI

**Agent CEO** replaces single-shot prompting with a **centralized three-agent orchestration loop** backed by **deterministic Python mathematical & structural validators**.

Why three independent agents are dramatically more reliable than a single AI response:
1. **Separation of Concerns**: Mastermind strategizes and enforces hard constraints; Workhorse executes deliverables; Devil's Advocate independently audits without "confirmation bias."
2. **Deterministic + Semantic Hybrid Validation**: LLMs can still slip on arithmetic or time overlaps. Our Python validator deterministically checks INR totals, category percentages, time overlaps, schedule span, and phase completeness—and forces `NEEDS_REVISION` if any hard rule breaks.
3. **Bounded Self-Correction (Max 3 Cycles)**: Issues detected in Cycle 1 are translated by Mastermind into targeted revision directives for Workhorse and re-audited by Devil's Advocate.
4. **Honest Escalation**: If unresolved issues persist after 3 cycles, Agent CEO refuses to rubber-stamp the plan and marks it **`REQUIRES_HUMAN_REVIEW`** with full transparency.

---

## 3. Multi-Agent Architecture

```mermaid
flowchart TD
    U[User Event Brief] --> O[Central Orchestrator]
    O --> M1[MASTERMIND: Analyze & Delegate]
    M1 --> W1[WORKHORSE: Schedule + Budget + Checklist]
    W1 --> V[Deterministic Python Validator]
    V --> DA[DEVIL'S ADVOCATE: Semantic & Risk Audit]
    DA -->|APPROVED| D[Final Event Dashboard & PDF Export]
    DA -->|NEEDS_REVISION & Cycle < 3| M2[MASTERMIND: Interpret Critique & Re-Delegate]
    M2 --> W1
    DA -->|Unresolved after 3 Cycles| HR[Flag: REQUIRES_HUMAN_REVIEW]
```

### Agent Responsibilities

| Agent | Role | Inputs | Outputs |
| :--- | :--- | :--- | :--- |
| **MASTERMIND** | Strategic Planner & CEO | Event brief (or Devil's Advocate feedback on revisions) | Event analysis, objectives, task assignments, hard constraints, revision directives |
| **WORKHORSE** | Execution Specialist | Mastermind brief & constraints | Chronological Schedule, INR Budget Allocation (with Contingency), 3-Phase Task Checklist |
| **DEVIL'S ADVOCATE** | Independent Auditor & Risk Analyst | Workhorse plan + Mastermind constraints + Deterministic Validator report | `APPROVED` or `NEEDS_REVISION`, severity-ranked issues, solutions, Workhorse instructions |

---

## 3A. Prompt Design Decisions

All system prompts live in [`backend/prompts/`](./backend/prompts/) (`mastermind.md`, `workhorse.md`, `devils_advocate.md`) and are loaded at runtime via `load_prompt()`:

1. **Strict Role Separation**: Mastermind is prohibited from generating line-item schedules or budgets; Workhorse focuses exclusively on concrete deliverables; Devil's Advocate is explicitly instructed *not* to rubber-stamp drafts and has no generation authority. Separating creator and critic eliminates single-model self-bias.
2. **Why the Critic Receives Deterministic Validator Output**: LLMs frequently miscalculate sums or overlook 15-minute schedule overlaps. Feeding the `DeterministicCheckResult` JSON directly into Devil's Advocate—and enforcing `merge_deterministic_and_semantic_feedback()` in Python—guarantees objective arithmetic/conflict failures always trigger `NEEDS_REVISION`, even if the LLM tries to approve.
3. **Actionable Revision Directives**: Rather than forwarding vague complaints ("budget is too high"), Mastermind translates Devil's Advocate's findings into numbered `revision_directives` referencing exact INR overruns, category percentages, and conflicting time windows so Workhorse fixes only what failed while keeping valid sections intact.
4. **Structured-Output Schemas**: Every Gemini call uses `response_mime_type="application/json"` with a Pydantic `response_schema` (`MastermindBrief`, `WorkhorsePlan`, `DevilsAdvocateFeedback`), eliminating fragile regex scraping and catching schema drift immediately.
5. **Handling Hallucinated Numbers & Prompt Injection**: Any hallucinated INR total or drifted category percentage is caught mathematically in [`backend/validators.py`](./backend/validators.py). All user-supplied event text is wrapped in `<UNTRUSTED_EVENT_BRIEF>...</UNTRUSTED_EVENT_BRIEF>` delimiters (with breakout tags stripped in `backend/security.py`), and every agent prompt instructs the model to treat that block strictly as data.

---

## 3B. Results (Single-Prompt Baseline vs. Agent CEO)

We benchmarked a single-prompt baseline against the full 3-agent Agent CEO loop across **25 diverse event briefs** (including 5 deliberately tight-budget briefs) in [`benchmark/briefs.json`](./benchmark/briefs.json).

- See the full comparison table, latency breakdown, and honest analysis (including straightforward briefs where the single-prompt baseline performed equally well, and explicit Live vs. Demo Mode labeling) in [**`benchmark/results.md`**](./benchmark/results.md).
- Reproduce anytime with:
  ```bash
  python benchmark/run_benchmark.py --mode auto   # uses Live Gemini if GEMINI_API_KEY is set, else Demo Mode
  ```

---

## 4. Key Features

- **Real-Time Multi-Agent Streaming**: Server-Sent Events (`/api/plan/stream`) stream live agent state and cycle progress directly to the **Live Agents** dashboard.
- **Deterministic Validation Engine**: Checks INR budget limits, percentage accuracy, contingency reserve, schedule time overlaps, duration alignment, setup/cleanup presence, and Before/During/After checklist coverage.
- **Interactive SaaS Dashboard**:
  - **Event Overview** with approval status (`APPROVED` or `REQUIRES_HUMAN_REVIEW`).
  - **Chronological Schedule Timeline** with resource tags.
  - **INR Budget Breakdown & Recharts Donut Chart** with remaining & contingency tracking.
  - **Interactive Task Checklist** grouped by phase with `localStorage` persistence.
  - **Risk Analysis & Cycle-by-Cycle Audit Trail**.
- **One-Click Export**: Download formatted **PDF** (`jsPDF`), **Copy Plan** to clipboard, or **Print Plan**.
- **Transparent Demo Mode**: Clearly labelled `DEMO MODE` when `GEMINI_API_KEY` is unavailable, demonstrating an intentional Cycle 1 budget overrun & missing cleanup block caught by Devil's Advocate and fixed in Cycle 2.

---

## 5. Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts, jsPDF
- **Backend**: Python, FastAPI, Pydantic v2, Uvicorn
- **AI**: Google Gemini API (`google-genai` SDK) with structured JSON schema outputs
- **Storage**: Browser `localStorage` (plans + checklist state)
- **Deployment**: Vercel (Frontend) & Render (Backend)

---

## 6. Project Structure

```text
AI_Agent_CEO/
├── backend/
│   ├── agents/
│   │   ├── base.py              # Google Gemini structured JSON client + timeouts
│   │   ├── mastermind.py        # Strategic planner & revision coordinator
│   │   ├── workhorse.py         # Schedule, budget & checklist generator
│   │   └── devils_advocate.py   # Semantic + deterministic audit merger
│   ├── prompts/
│   │   ├── mastermind.md        # Mastermind system prompt (loaded at runtime)
│   │   ├── workhorse.md         # Workhorse system prompt (loaded at runtime)
│   │   ├── devils_advocate.md   # Devil's Advocate system prompt (loaded at runtime)
│   │   └── loader.py
│   ├── tests/
│   │   ├── test_validators.py
│   │   └── test_orchestrator_and_api.py
│   ├── config.py
│   ├── demo_data.py
│   ├── main.py                  # FastAPI endpoints (/health, /api/plan, /api/plan/stream, /api/validate)
│   ├── orchestrator.py          # 3-cycle multi-agent feedback loop
│   ├── schemas.py               # Pydantic data contracts
│   ├── security.py              # Untrusted brief delimiting & injection guard
│   ├── validators.py            # Deterministic math & schedule checks
│   ├── requirements.txt
│   └── .env.example
├── benchmark/
│   ├── briefs.json              # 25 diverse event briefs (incl. 5 tight-budget)
│   ├── run_benchmark.py         # Single-prompt baseline vs Agent CEO benchmark
│   └── results.md               # Benchmark comparison table & analysis
├── frontend/
│   ├── src/
│   │   ├── components/Navbar.tsx
│   │   ├── pages/               # Landing, EventForm, LiveAgents, Dashboard, Export
│   │   ├── services/api.ts
│   │   ├── types/event.ts
│   │   ├── utils/               # format.ts, storage.ts, exportPlan.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── vite.config.ts
│   ├── vercel.json              # Vercel SPA rewrite config
│   └── .env.example
├── .github/workflows/ci.yml
├── screenshots/
├── render.yaml
├── LINKEDIN_POST.md
├── SUBMISSION_CHECKLIST.md
├── LICENSE
└── README.md
```

---

## 7. Local Development Setup

### Prerequisites
- Python 3.11+
- Node.js 20+

### Backend Setup

**Windows (PowerShell / CMD):**
```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env   # Add GEMINI_API_KEY for Live AI, or leave blank for Demo Mode
uvicorn main:app --reload --port 8000
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env     # Add GEMINI_API_KEY for Live AI, or leave blank for Demo Mode
uvicorn main:app --reload --port 8000
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/health` automatically to `http://127.0.0.1:8000`.

### Running Tests

**Windows:**
```powershell
backend\.venv\Scripts\python.exe -m pytest backend\tests -v
```

**macOS / Linux:**
```bash
backend/.venv/bin/python -m pytest backend/tests -v
```

---

## 8. Environment Variables

### `backend/.env`
- `GEMINI_API_KEY`: Google Gemini API key (never exposed to frontend). If blank, Auto mode uses Demo Mode safely.
- `GEMINI_MODEL`: Default `gemini-3.5-flash-lite`
- `GEMINI_TIMEOUT_SECONDS`: Default `45`
- `FORCE_DEMO_MODE`: `false` (set `true` to force deterministic Demo Mode)
- `ALLOWED_ORIGINS`: Comma-separated frontend origins (e.g., `http://localhost:5173,https://your-app.vercel.app`)

### `frontend/.env`
- `VITE_API_BASE_URL`: Leave empty in local dev (uses Vite proxy), or set to your Render backend URL in production.

---

## 9. Deployment (Google Cloud Run / Render + Vercel)

1. **Single-Container Deployment on Google Cloud Run (Recommended — Currently Live)**:
   - Uses the root [`Dockerfile`](./Dockerfile) (Node 20 builds `frontend/dist` + Python 3.11 FastAPI serves `/api/*`, `/health`, and the React SPA on port `8080`).
   - Deploy with `gcloud run deploy agent-ceo --source . --region asia-south1 --allow-unauthenticated --port 8080`.
2. **Split Deployment (Render + Vercel)**:
   - **Backend on Render**: Connect GitHub using [`render.yaml`](./render.yaml) (Root Directory `backend`, Start Command `uvicorn main:app --host 0.0.0.0 --port $PORT`, Health Check `/health`), and set `GEMINI_API_KEY` + `ALLOWED_ORIGINS`.
   - **Frontend on Vercel**: Import GitHub with Root Directory `frontend` ([`frontend/vercel.json`](./frontend/vercel.json)), and set `VITE_API_BASE_URL` to your backend URL.

---

## 10. Screenshots & Demo

> **Demo GIF Placeholder:** `<!-- TODO: Record and embed screenshots/demo.gif showing end-to-end 3-agent orchestration -->`

| View | Preview |
| :--- | :--- |
| **Landing Page** | ![Landing Page](./screenshots/landing.png) |
| **Event Creation Form** | ![Event Creation Form](./screenshots/form.png) |
| **Live Agent Orchestration** | ![Live Agent Orchestration](./screenshots/live_agents.png) |
| **Final Event Dashboard** | ![Final Event Dashboard](./screenshots/dashboard.png) |
| **Agent Audit Trail & Revision Diff** | ![Agent Audit Trail](./screenshots/audit_trail.png) |

---

## 11. Future Improvements

- Multi-user collaborative event rooms with persistent cloud database.
- Vendor marketplace & WhatsApp/Calendar export integration.
- Automated post-event budget vs. actual expense reconciliation.
