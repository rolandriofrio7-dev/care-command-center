# Care Command Center — Architecture Decisions

Each decision is recorded with its reason, alternatives considered, current status, and revisit condition.

---

## AD-1: Frontend — Next.js with TypeScript

**Decision:** The frontend will be built with Next.js and TypeScript.

**Reason:** Next.js provides server-side rendering, file-based routing, and a mature React ecosystem appropriate for a structured caregiver interface. TypeScript reduces runtime errors in a safety-sensitive UI context.

**Alternatives considered:**
- Plain React SPA: lacks built-in routing and SSR
- SvelteKit: less ecosystem maturity for this project
- Vue/Nuxt: similar capability but React is preferred

**Current status:** Deferred. No frontend files exist.

**Revisit condition:** Begin at CCC-3 after the backend scenario lifecycle is stable and verified.

---

## AD-2: Backend — FastAPI

**Decision:** The backend is implemented with FastAPI.

**Reason:** FastAPI provides automatic OpenAPI documentation, Pydantic validation, async support, and a clean developer experience for Python 3.14. It is well-suited for a structured API backing a caregiver interface.

**Alternatives considered:**
- Django REST Framework: heavier, more opinionated, better for traditional web apps
- Flask: simpler but lacks built-in validation and OpenAPI generation
- Litestar: capable but less widely adopted

**Current status:** Implemented in CCC-1.

**Revisit condition:** No planned revision. Revisit only if a strong integration reason emerges.

---

## AD-3: Python version — 3.14

**Decision:** Require Python `>=3.14,<3.15`.

**Reason:** The verified development environment runs Python 3.14. Pinning the minor version prevents accidental use of an incompatible interpreter.

**Alternatives considered:**
- Python 3.11/3.12: more mature package ecosystem but not the installed version
- Unpinned: risks interpreter drift across environments

**Current status:** Set in `backend/pyproject.toml`.

**Revisit condition:** Update the upper bound when CCC-2A begins if Python 3.15 has released and packages are compatible.

---

## AD-4: Scenario strategy — one scenario first

**Decision:** Build one complete uncertain-signal-quality scenario before adding a second.

**Reason:** Premature abstraction across multiple scenarios risks building shared infrastructure that does not fit the actual use cases. One complete lifecycle reveals the true reuse surface.

**Alternatives considered:**
- Build two scenarios simultaneously: risks duplication and inconsistency
- Define an abstract scenario interface first: risks over-engineering before the pattern is known

**Current status:** Deferred. No scenarios exist.

**Revisit condition:** Begin CCC-2B only after the CCC-2A scenario lifecycle is verified and shared abstractions are stable.

---

## AD-5: Scenario strategy — gated expansion

**Decision:** Scenario two (CCC-2B) and scenario three (CCC-2C) are added only after the previous scenario lifecycle is verified and shared abstractions are proven.

**Reason:** Consistency and reuse quality are only knowable after the first scenario is complete. Gating prevents scope creep and parallel partial implementations.

**Alternatives considered:**
- Parallel scenario development: risks inconsistent lifecycle handling
- Scenario framework first: risks over-abstraction before concrete examples exist

**Current status:** Deferred.

**Revisit condition:** CCC-2A verified and Roland approves CCC-2B scope.

---

## AD-6: Care-plan content — synthetic demonstration text

**Decision:** Care-plan text is synthetic demonstration text, clearly labeled, with no clinician attribution.

**Reason:** No reviewed clinical source is currently available. Using synthetic text avoids fabricated medical claims while allowing the interface structure to be developed.

**Alternatives considered:**
- Use AI-generated text as care-plan content: risks presenting fabricated clinical guidance
- Defer all care-plan content: makes the scenario interface non-functional

**Current status:** No care-plan content exists yet. Policy is established.

**Revisit condition:** Clinician-reviewed text may be added only when a qualified reviewer participates, the review is documented, and permission is confirmed.

---

## AD-7: Database — none in CCC-1

**Decision:** No database in CCC-1.

**Reason:** The health proof requires no persistence. Introducing a database before the scenario data model is defined wastes migration effort.

**Alternatives considered:**
- SQLite from the start: simple but premature before the data model is known
- PostgreSQL from the start: appropriate for production but excessive for a health proof

**Current status:** No database exists.

**Revisit condition:** Evaluate SQLite at CCC-4 once the scenario data model is stable. Evaluate PostgreSQL compatibility at the same point.

---

## AD-8: Scenario data transport — polling or replay preferred

**Decision:** Polling or replay is preferred for the first scenario transport model.

**Reason:** The uncertain-signal scenario is deterministic and low-frequency. Streaming infrastructure adds complexity without benefit at this stage.

**Alternatives considered:**
- WebSocket streaming: appropriate if high-frequency real-time updates are needed; not required for the first scenario
- Server-sent events: similar tradeoff to WebSockets

**Current status:** Deferred. No transport layer exists.

**Revisit condition:** Revisit if evidence from CCC-2A shows polling is inadequate for the caregiver experience.

---

## AD-9: AI provider — deferred

**Decision:** No AI provider in CCC-1 through CCC-2C.

**Reason:** The scenario lifecycle and care-plan structure must be stable before an AI explanation layer is meaningful. Introducing AI before the deterministic foundation is proven adds risk.

**Alternatives considered:**
- Integrate AI from the start: risks AI output masking a poorly structured deterministic workflow
- Use a mock AI provider: adds fake complexity before the pattern is needed

**Current status:** Deferred.

**Revisit condition:** Begin at CCC-5 after CCC-2C is verified and Roland approves.

---

## AD-10: Ring implementation — deferred

**Decision:** The caregiver ring interface is deferred.

**Reason:** The ring is a notification and acknowledgment interface worn by the caregiver. Its design depends on a stable frontend, data model, and notification pattern — none of which exist yet. The ring is not an infant-worn sensor.

**Alternatives considered:**
- Design the ring interface before the frontend: risks designing for an unknown interaction pattern
- Simulate the ring in the frontend early: premature

**Current status:** Deferred to CCC-6.

**Revisit condition:** Begin at CCC-6 after deployment infrastructure and the caregiver interface pattern are established.

---

## AD-11: Docker and deployment — deferred

**Decision:** No Docker or deployment configuration in CCC-1.

**Reason:** Containerization is irrelevant until the application layer is functional and the deployment target is known.

**Alternatives considered:**
- Docker from CCC-1: adds complexity without benefit at this stage
- Cloud deployment from CCC-1: far too early

**Current status:** Deferred.

**Revisit condition:** Begin at CCC-6 after the frontend and backend are functionally verified.

---

## AD-12: Scenario package organization

**Decision:** Keep existing CCC-2A modules in place without renaming. Future scenario modules use descriptive filename prefixes within `backend/app/scenarios/`. CCC-2B uses `routine_models.py`, `routine_rules.py`, `routine_content.py`, `routine_router.py`. Do not introduce subdirectories until at least three concrete scenarios confirm the pattern.

**Reason:** Moving or renaming CCC-2A files would require re-staging, re-committing, and updating all import paths — high churn with no behavior change. Prefixed flat modules preserve existing CCC-2A code locations while allowing incremental growth. The package boundary is not yet under pressure from a second scenario; premature reorganization would optimize for a structure whose correctness is still unconfirmed. Each scenario's state enum, session model, rules, content, and router remain separate — no shared generic engine is introduced.

**Alternatives considered:**
- Subdirectory per scenario (`scenarios/uncertain_signal/`, `scenarios/routine/`): cleaner long-term but requires moving CCC-2A files, updating all import paths, and creating a standalone commit before CCC-2B begins.
- Single shared `models.py` expanded with all scenario models: creates unacceptable coupling between scenario state machines; a CCC-2A change could inadvertently affect CCC-2B.
- Abstract base class or generic scenario engine: premature before two concrete scenarios confirm common lifecycle behavior.

**Current status:** Established for CCC-2B. CCC-2A modules remain as `models.py`, `rules.py`, `content.py`, `repository.py`, `router.py`. CCC-2B will introduce `routine_models.py`, `routine_rules.py`, `routine_content.py`, `routine_router.py`.

**Revisit condition:** After CCC-2C, when three concrete scenarios exist and the actual reuse surface is observable. If three scenarios share identical module structures, introduce subdirectories at that point as a standalone refactor commit with Roland's approval.
