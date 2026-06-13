# Care Command Center — Product Brief

## Target caregiver

A parent or family caregiver who has received a care plan at the time of infant hospital discharge and is managing follow-up care at home.

## Problem being explored

After discharge, caregivers face a gap between the structured clinical environment and home care. They must monitor a baby's condition, follow a care plan, and recognize when to contact a healthcare professional — often without clinical training and with limited real-time support.

This project explores whether a structured, clarity-focused interface backed by synthetic telemetry and demonstration care-plan content can help a caregiver answer the right questions at the right time.

## Five caregiver questions

1. What changed in the simulated telemetry?
2. Is the simulated signal reliable?
3. What observation or placement check should I document?
4. Which existing care-plan information is relevant to what I am seeing?
5. What information should I prepare for my next contact with a healthcare professional?

## Caregiver-clarity purpose

The platform does not diagnose, prescribe, or replace clinical judgment.

Its purpose is clarity: helping a caregiver interpret synthetic signal changes, locate relevant demonstration care-plan guidance, and organize information for a professional conversation.

## Ring concept and deferred status

A future caregiver ring is a parent- or caregiver-worn notification and acknowledgment interface.

It is intended to provide gentle ambient notification of simulated signal changes and a simple acknowledgment gesture, reducing the need to check a screen continuously.

**The ring is not an infant-worn sensor.**

The ring is deferred until the core scenario lifecycle, frontend interface, and data model are stable. See `docs/architecture-decisions.md` AD-10.

## Current MVP boundary

CCC-1 establishes the backend foundation only:
- A running FastAPI server
- A `/health` endpoint that accurately describes the system state
- A verified test suite
- Documentation that a future model or engineer can read and continue from

No caregiver workflow exists yet.

## Explicit non-goals

- Not a diagnostic tool
- Not a medical device
- Not a real-time patient monitoring system
- Not a replacement for professional medical advice
- Not a fabricated clinician recommendation system
- Not a real infant telemetry system — all data is synthetic
- Not a consumer product at this stage
