<div align="center">

<img src="assets/io-logo.png" alt="IO" width="120" />

# IO — Caregiver Coordination

**A non-diagnostic caregiver coordination prototype, built from real clinical experience.**

![Status](https://img.shields.io/badge/status-active%20prototype-a73918)
![Tests](https://img.shields.io/badge/tests-546%20passing-2f9e6e)
![Backend](https://img.shields.io/badge/backend-FastAPI-009688)
![Frontend](https://img.shields.io/badge/frontend-Next.js-000000)
![Data](https://img.shields.io/badge/data-synthetic%20only-444748)
![License](https://img.shields.io/badge/license-MIT-blue)

*Surface drift. Keep the human in charge.*

</div>

---

## What IO is

IO is a caregiver coordination prototype built from problems I saw during a clinical internship. It tracks whether care-plan tasks happened on time, surfaces drift when they don't, and hands every judgment to a human. It reports clerical facts — never clinical conclusions.

## What IO is **not**

- **Not a medical device.** It makes no clinical decisions.
- **Not diagnostic.** It never scores, rates, or interprets anyone's health.
- **Not a real-data system.** It runs on synthetic data only — no real patient information.

It is a working prototype that demonstrates a pattern, not a deployed product.

---

## How it works

A discharge plan defines named dimensions and baselines — for example, *"feeding, expected 12:00, 30-minute window."* IO compares observations against those baselines and surfaces drift: it reports that a scheduled task hasn't been logged within its window, then offers the caregiver non-clinical choices (log it, or note a routine change). The caregiver always decides what it means.

Every state-changing action is deliberate and traceable. System-generated content and caregiver-authored content stay visibly separate, with full provenance and an ordered audit history.

## What currently works

- Start a synthetic demonstration session
- Run an explicit consistency check
- Record a caregiver observation in their own words
- Review a synthetic care-plan reference
- Inspect authorship, provenance, state transitions, and audit history
- Close the session record

## What is not implemented

Real patient data · production persistence · authentication · multi-user workflows · clinical validation · hospital integration · live telemetry · deployed production environment · generative-AI layer · proprietary hardware. These are future questions, not claims I make today.

---

## Tech

| Layer | Stack |
|-------|-------|
| Backend | Python / FastAPI, deterministic state machine, full action-level provenance, in-memory, synthetic-only |
| Frontend | Next.js / React / TypeScript |
| Tests | 546 automated — 254 backend, 240 frontend, 52 Playwright (browser + accessibility) |

## Running it locally

```bash
# Backend
cd backend
python -m venv .venv && .venv/Scripts/activate   # Windows
pip install -e .
uvicorn app.main:app --reload

# Frontend (in a second terminal)
cd frontend
npm install
npm run dev
```

The frontend expects the backend at the URL set in `frontend/.env.local` (see `.env.local.example`).

---

## How I built it

Developed through an AI-assisted workflow: I defined the product, safety boundaries, workflow behavior, and acceptance criteria; AI helped inspect the repo, propose approaches, write and revise code, and produce tests. Every phase was bounded by an explicit file manifest and stop gate, reviewed through automated tests, browser walkthroughs, accessibility checks, and Git-diff inspection, with separate authorization for staging, committing, and pushing. The history is small, verified milestones — not one unreviewed generation pass.

---

<div align="center">
<sub>Built from clinical experience. Non-diagnostic by design.</sub>
</div>
