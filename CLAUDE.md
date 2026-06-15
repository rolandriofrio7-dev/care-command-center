# Care Command Center — Operating Guide

## Project purpose

Care Command Center is a synthetic-data, non-diagnostic caregiver-clarity platform for a parent or family caregiver after an infant has been discharged with an existing care plan.

It is not a diagnostic tool. It does not process real patient data. All telemetry and care-plan content is synthetic demonstration data.

## Current completed phase

**UI-2** — CCC-2B caregiver action workspace. Adds four explicit caregiver-initiated mutations on top of the UI-1 read-only layer. Static landing page `/routine` (Start New Session → `POST /api/v1/routine-sessions` → redirect). Session page gains: Run Consistency Check button (`check_initiated` state only), ObservationForm with client-side validation and 1000-character limit (`consistency_assessed` state only), Close Session Record button (`observation_recorded` state only). All mutations are explicit, non-automatic, non-optimistic, and in-flight-guarded against duplicate POSTs. Post-mutation GET refetch for authoritative state. 409 conflict triggers refetch. Network uncertainty shows non-retrying message. WCAG 2.2 AA: `aria-invalid`, `aria-describedby`, `aria-live`, character count, 320 px reflow. 254 backend + 240 unit/component + 52 Playwright = 546 total tests passing. Unstaged, awaiting commit authorization.

## Mandatory reading order

1. `CLAUDE.md` (this file)
2. `docs/safety-boundaries.md`
3. `docs/architecture-decisions.md`
4. `docs/implementation-plan.md`
5. `docs/verification-plan.md`
6. `docs/product-brief.md`
7. `docs/ccc-2a-uncertain-signal.md`
8. `docs/ccc-2b-routine-signal-documentation.md`
9. `docs/ccc-2c-reference-pattern-comparison.md`
10. `README.md`

## Four-D operating rules

### Delegation

**Claude Code may lead:**
- Repository inspection
- Documentation creation
- Minimal backend scaffolding
- Virtual-environment creation
- Installation of specifically approved dependencies
- Automated testing
- Local health-endpoint verification
- Error diagnosis
- Completion reporting

**Roland owns:**
- Product purpose
- Healthcare boundaries
- Architecture approval
- Scope approval
- Manual review
- Git commit approval
- Deployment approval
- Public claims

**Collaborative:**
- Interpretation of failures
- Evaluation of test quality
- Changes to architecture
- Decisions to begin later phases

### Description

The deliverable, process, constraints, evidence, and stop gate for each phase are defined in `docs/implementation-plan.md` and `docs/verification-plan.md`. Do not broaden them.

### Discernment

Before claiming a phase is complete, verify:
- Does the backend actually run?
- Do automated tests pass with real output?
- Does the endpoint accurately describe the project?
- Are documentation and implementation consistent?
- Are there unsupported healthcare claims?
- Were unnecessary tools introduced?
- Can another model continue from the repository files?

### Diligence

- No real patient information
- No diagnostic behavior
- No fabricated clinician claims
- No medical thresholds
- No API secrets
- No hidden environment files committed
- No completed-feature claims beyond verified work
- No commit without Roland's explicit approval
- Exact command and test evidence required

## Scope and approval boundaries

Do not implement any phase beyond the current approved scope.

Do not install dependencies outside the approved list.

Do not implement scenario workflows (UI-1) until explicitly authorized.

Do not create AI provider integrations until CCC-5 is approved.

Do not add a database until CCC-4 is approved.

## Synthetic-data and non-diagnostic constraints

All data in this system is synthetic demonstration data.

This system must never:
- Process real patient or infant information
- Make diagnostic, safety, urgency, or treatment determinations
- Fabricate clinician identities
- Invent medical thresholds
- Present AI explanations as clinician-authored

## Evidence status terminology

**Verified** — command was run and exact output was observed in this session.

**Implemented** — code exists in the repository.

**Planned** — defined in the implementation plan but not yet started.

**Deferred** — excluded from the current phase by explicit decision.

Do not describe planned or deferred work as verified or implemented.

## PowerShell command notes

- Use `python -m pip` (not `pip` directly)
- Use `npm.cmd` (not `npm`) when invoking npm in PowerShell
- Use the virtual environment executable directly: `backend\.venv\Scripts\python.exe`
- Do not require PowerShell activation (`.\venv\Scripts\activate`)

## Do not treat planned work as implemented

A feature is implemented only when the code exists and automated tests verify it.

A feature is verified only when it was tested in the current session with exact output recorded.

## Do not commit without explicit approval

Do not run `git add`, `git commit`, or `git push` unless Roland explicitly approves in the same conversation turn.
