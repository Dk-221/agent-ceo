# LinkedIn Post Draft — Agent CEO

🚀 Excited to share **Agent CEO**, our submission for the **Prompt Wars × Syntax Squad Hackathon** by @Syntax Squad and @Hack2skill! *(Note: when posting on LinkedIn, type `@Syntax Squad` and `@Hack2skill` and pick their official pages from the dropdown.)*

**Tagline:** *Three AI Agents. One Perfectly Planned Event.*

### 💡 The Problem
Planning college fests, workshops, conferences, or parties manually—or even with a single AI prompt—often leads to silent budget overruns, overlapping schedules, missing setup/cleanup buffers, and forgotten operational tasks. A single LLM generates a plan quickly, but rarely catches its own arithmetic or logistical blind spots.

### 🤖 Our Multi-Agent Solution: Agent CEO
Instead of one AI prompt, we architected a centralized **3-Agent Orchestration Loop** backed by deterministic Python validators:

1️⃣ **MASTERMIND (Strategic Planner & Orchestrator)** — Analyzes the INR budget, guest count, date, and constraints, decomposes objectives, and delegates tasks.
2️⃣ **WORKHORSE (Execution Specialist)** — Generates a chronological, zero-overlap Schedule, INR Budget Allocation (with Contingency), and a 3-phase Task Checklist.
3️⃣ **DEVIL'S ADVOCATE (Independent Critic & Auditor)** — Audits the plan both semantically and against deterministic Python math/overlap validators.

🔁 **Self-Correcting Feedback Loop (Up to 3 Cycles):**
If Devil's Advocate spots a budget overrun, schedule conflict, or missing task, it rejects the draft (`NEEDS_REVISION`). Mastermind interprets the critique and delegates targeted fixes back to Workhorse until the plan passes—or explicitly flags it for **Human Review** if unresolved after 3 cycles.

### 🛠️ Tech Stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Recharts, jsPDF
- **Backend:** Python, FastAPI, Pydantic, Uvicorn (with Server-Sent Events streaming)
- **AI:** Google Gemini API (`google-genai` SDK) with structured JSON schemas + Deterministic Validators + clearly labelled Demo Mode

🔗 **GitHub Repository:** https://github.com/Dk-221/agent-ceo
🌐 **Live Demo:** https://agent-ceo-369386883110.asia-south1.run.app

#PromptWars #SyntaxSquad #VibeCoding #BuildWithAI #Hack2skill #AgenticAI #MultiAgentSystems #GoogleGemini #FastAPI #ReactJS
