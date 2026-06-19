<div align="center">

<img src="assets/io-logo.png" alt="IO logo" width="120" />

# IO — Caregiver Coordination

**A non-diagnostic caregiver coordination prototype, built from real clinical experience.**

![Status](https://img.shields.io/badge/status-active%20prototype-a73918)
![Backend](https://img.shields.io/badge/backend-FastAPI-1b1c19)
![Frontend](https://img.shields.io/badge/frontend-Next.js-1b1c19)
![Data](https://img.shields.io/badge/data-synthetic%20only-444748)
![License](https://img.shields.io/badge/license-MIT-blue)

*Surface drift. Keep the human in charge.*

</div>

---

## What IO is

IO is an intuitive, **non-diagnostic** caregiver coordination prototype. It tracks whether care-plan tasks happened on time, surfaces drift when they don't, and keeps a human in charge of every judgment. It came directly out of real clinical experience — watching how care responsibility fragments after discharge, and how the people holding it together often have the fewest tools.

## What IO is not

- **Not a medical device.** It makes no clinical decisions.
- **Not diagnostic.** It never scores, rates, or interprets a person's health.
- **Not a real-data system.** It runs on synthetic data only — no real patient information.

It is a working prototype that demonstrates a pattern, not a deployed product.

## The pattern it demonstrates

When a discharge plan says "feeding every 3 hours" or "follow up by Friday," that plan defines expectations. IO tracks observations against those expectations and surfaces *drift* — for example, that a scheduled task hasn't been logged within its window — and hands the moment to a human to interpret. It reports a clerical fact, never a clinical conclusion. The caregiver always decides what it means.

## Why it matters

Care coordination breaks down after discharge, and the breakdown falls hardest on under-resourced and rural settings, where the caregivers doing the work have the least support. IO is an open prototype of a coordination pattern. If you work on healthcare access and this pattern is useful to you, the code is here to study, fork, and adapt.

## What's inside

| Layer | Stack |
|-------|-------|
| Backend | Python / FastAPI, deterministic state machine, full action-level provenance, synthetic-only |
| Frontend | Next.js / React / TypeScript |
| Tests | Automated coverage across backend, component, and end-to-end suites |

## Status

Active, in-progress prototype. Built end-to-end as a self-directed project.

---

<div align="center">
<sub>Built from clinical experience. Non-diagnostic by design.</sub>
</div>
