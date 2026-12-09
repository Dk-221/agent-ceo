# Agent CEO Benchmark Results (25 Event Briefs)

**Execution Mode:** `DEMO MODE (Deterministic Simulation — Not Live Gemini API)`

> **Transparency Note:** `GEMINI_API_KEY` was not configured when generating this report, so both the single-prompt baseline simulation and Agent CEO loop ran deterministically in Demo Mode. Run `python benchmark/run_benchmark.py --mode live` with `GEMINI_API_KEY` set to record live LLM numbers.

- **Total Briefs Evaluated:** 25 (20 standard + 5 deliberately tight-budget briefs `B21–B25`)
- **Average Revision Cycles (Agent CEO):** 2.0

## Aggregate Comparison

| Metric | Single-Prompt Baseline | Agent CEO (3-Agent Loop) |
| :--- | :---: | :---: |
| **Deterministic Validator Pass Rate** | 8/25 (32%) | **25/25 (100%)** |
| **Budget-Sum Overrun Violations** | 10 | **0** |
| **Category Percentage Drift Errors** | 8 | **0** |
| **Schedule Time Overlaps** | 4 | **0** |
| **Missing Setup/Cleanup Blocks** | 10 | **0** |
| **Missing Checklist Phases** | 3 | **0** |
| **Average Latency (ms)** | **93.5 ms** | 1031.2 ms |

## Per-Brief Breakdown

| ID | Event Name | Budget (₹) | Guests | Tight? | Baseline Pass | Baseline Issues | Agent CEO Pass | Cycles | Baseline Latency | Agent CEO Latency |
| :--- | :--- | ---: | ---: | :---: | :---: | :---: | :---: | :---: | ---: | ---: |
| B01 | Campus AI & Cloud Workshop | 20,000 | 100 | No | PASS | 0 | PASS (APPROVED) | 2 | 89.4 ms | 1027.9 ms |
| B02 | SyntaxFest Annual College Fest | 100,000 | 500 | No | FAIL | 2 | PASS (APPROVED) | 2 | 95.5 ms | 1030.1 ms |
| B03 | Aarav 21st Birthday Party | 10,000 | 30 | No | PASS | 0 | PASS (APPROVED) | 2 | 93.6 ms | 1027.6 ms |
| B04 | DevSummit India Regional Conf | 250,000 | 300 | No | FAIL | 2 | PASS (APPROVED) | 2 | 93.0 ms | 1026.8 ms |
| B05 | FinTech Quarterly Townhall | 75,000 | 120 | No | PASS | 2 | PASS (APPROVED) | 2 | 93.2 ms | 1027.5 ms |
| B06 | Meera & Kabir Sangeet Night | 350,000 | 250 | No | FAIL | 2 | PASS (APPROVED) | 2 | 92.0 ms | 1039.9 ms |
| B07 | 24-Hour Open Source Hackathon | 120,000 | 180 | No | FAIL | 2 | PASS (APPROVED) | 2 | 93.2 ms | 1033.9 ms |
| B08 | UI/UX Design Sprint Bootcamp | 30,000 | 60 | No | FAIL | 2 | PASS (APPROVED) | 2 | 94.5 ms | 1035.4 ms |
| B09 | Ananya Sweet 16 Celebration | 25,000 | 45 | No | PASS | 0 | PASS (APPROVED) | 2 | 93.5 ms | 1035.7 ms |
| B10 | Startup Pitch & Demo Day | 90,000 | 150 | No | FAIL | 2 | PASS (APPROVED) | 2 | 94.3 ms | 1040.1 ms |
| B11 | Annual Product Offsite | 180,000 | 90 | No | FAIL | 2 | PASS (APPROVED) | 2 | 92.8 ms | 1029.7 ms |
| B12 | Inter-College Cultural Fiesta | 200,000 | 800 | No | FAIL | 2 | PASS (APPROVED) | 2 | 92.8 ms | 1029.8 ms |
| B13 | Community Blood Donation & Health Camp | 35,000 | 200 | No | PASS | 2 | PASS (APPROVED) | 2 | 94.6 ms | 1025.7 ms |
| B14 | Robotics & IoT Hands-on Lab | 45,000 | 80 | No | FAIL | 2 | PASS (APPROVED) | 2 | 95.2 ms | 1028.1 ms |
| B15 | Rohan & Priya Intimate Haldi | 80,000 | 75 | No | FAIL | 2 | PASS (APPROVED) | 2 | 93.6 ms | 1027.9 ms |
| B16 | Kids Science Carnival | 18,000 | 25 | No | PASS | 0 | PASS (APPROVED) | 2 | 93.4 ms | 1030.4 ms |
| B17 | Women in Tech Leadership Forum | 140,000 | 220 | No | PASS | 2 | PASS (APPROVED) | 2 | 94.7 ms | 1026.5 ms |
| B18 | Engineering Alumni Reunion Dinner | 110,000 | 140 | No | FAIL | 2 | PASS (APPROVED) | 2 | 95.9 ms | 1033.2 ms |
| B19 | Photography & Filmmaking Bootcamp | 22,000 | 40 | No | FAIL | 2 | PASS (APPROVED) | 2 | 92.0 ms | 1030.0 ms |
| B20 | Indie Music & Poetry Open Mic | 16,000 | 65 | No | PASS | 0 | PASS (APPROVED) | 2 | 93.6 ms | 1031.8 ms |
| B21 | Bootstrapped Python Study Jam (Tight Budget) | 5,000 | 40 | Yes | FAIL | 2 | PASS (APPROVED) | 2 | 94.3 ms | 1029.8 ms |
| B22 | Student Council Mini-Fest (Tight Budget) | 15,000 | 200 | Yes | FAIL | 2 | PASS (APPROVED) | 2 | 92.9 ms | 1034.6 ms |
| B23 | Low-Cost Community Tech Meetup (Tight Budget) | 25,000 | 300 | Yes | FAIL | 2 | PASS (APPROVED) | 2 | 93.3 ms | 1035.7 ms |
| B24 | Hostel Farewell Party (Tight Budget) | 8,000 | 60 | Yes | FAIL | 2 | PASS (APPROVED) | 2 | 92.8 ms | 1030.5 ms |
| B25 | Mega Freshers Orientation (Tight Budget) | 50,000 | 500 | Yes | FAIL | 2 | PASS (APPROVED) | 2 | 93.9 ms | 1030.2 ms |

## Honest Analysis

- **Where Agent CEO won:** Across complex and tight-budget briefs (`B21–B25`), the single-prompt baseline produced 10 budget-cap overruns, 8 percentage calculation mismatches, and 4 schedule overlaps. Agent CEO caught these in Cycle 1 via Deterministic Validation + Devil's Advocate, issued targeted Mastermind directives, and resolved them in Cycle 2 (`25/25` final pass rate).
- **Cases where Single-Prompt Baseline did equally well:** On straightforward, well-funded events (B01, B03, B05, B09, B13, B16, B17, B20), the single-prompt baseline passed deterministic checks on the first shot without needing revision cycles.
- **Latency Trade-off:** Agent CEO averages `1031.2 ms` vs `93.5 ms` for single-shot planning because multi-agent orchestration + critique executes multiple sequential steps across up to 3 cycles. For quick brainstorming, single-shot is faster; for execution-ready budgets and schedules, the audit loop eliminates silent errors.
