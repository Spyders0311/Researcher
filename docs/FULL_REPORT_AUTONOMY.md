# Full Report Autonomy Workflow

This document defines the practical autonomy workflow used in phase 3.

## Report Types

- `baseline`: lightweight pass, no strict completion gate.
- `targeted`: focused pass for specific objectives, lighter completion expectations.
- `full`: strict completion-oriented mode with required section coverage, gap tracking, auto-followup, and verification gate.

## Required Sections (Full Reports)

- baseline profile
- legal/entity structure
- ownership/governance/power map
- funding/financial signals
- affiliations/coalitions/partner network
- political/lobbying signals
- operations reality
- litigation/reputation
- anomaly threads
- contradiction testing
- final recommendation
- unresolved questions/known unknowns

## Section Coverage Model

Each section is tracked with:

- `status`: `missing | weak | moderate | strong | not_applicable`
- `confidence`
- notes
- unresolved reason
- last update + worker source

## Gap Tracking

For required sections under threshold, the system stores:

- reason
- recommended lane
- recommended follow-up action
- priority
- resolved state

## Auto Follow-Up

When report mode is `full` and auto-followup is enabled:

- weak/missing required sections generate follow-up recommendations
- targeted auto-followup threads are created in the relevant lane
- recommendation status moves to `accepted` once a thread is spawned

## Verification Gate

Verification checks:

- weak required sections
- unresolved contradictions
- inference-heavy claims
- skeptical reviewer challenge list

Gate result:

- `passed` or `needs_followup`

## Finalization Gate

`finalize_report` blocks in full mode unless:

1. readiness is `ready`
2. verification gate passed (if required)

## Final Report Output

Finalized report output includes:

- well-supported findings
- likely but not proven findings
- unresolved questions
- confidence by major section
