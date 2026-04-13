# Phase 3 Autonomy Plan — Full Report Workflow, Coverage Gaps, Auto-Followup, and Verification

## Goal
Turn the case-driven diligence system from a good first-pass research app into a more autonomous report engine that can complete a **full report** without Kyle having to repeatedly tell Gary to go deeper.

The core behavior change is:
- Gary should not stop at a merely decent first pass.
- Gary should continue through required lanes until a report is sufficiently covered or clearly marked with unresolved gaps.

---

## Problem Being Solved
Current risk:
- first-pass results are useful but incomplete
- weak sections may still be inference-heavy
- unresolved threads may remain open
- Gary may stop too early and force Kyle to say “dig deeper”

Desired behavior:
- Kyle requests a **full report**
- Gary owns the case end-to-end
- Gary launches lane passes as needed
- Gary detects weak or missing report sections
- Gary launches targeted follow-up workers automatically
- Gary runs contradiction/verification checks
- Gary only stops when the report meets completion criteria or a real blocker exists

---

## New Core Concepts

### 1. Report Type
Add explicit report types:
- `baseline`
- `targeted`
- `full`

`full` is the important one here.

A full report should imply mandatory section coverage and automatic follow-up on weak areas.

---

### 2. Required Sections
A full report is not complete unless it has coverage for these sections:
- baseline profile
- legal/entity structure
- ownership / governance / power map
- funding / financial signals
- affiliations / coalitions / partner network
- political / lobbying signals (if relevant)
- operations reality
- litigation / reputation
- anomaly threads
- contradiction testing
- final recommendation
- unresolved questions / known unknowns

Each section should have a status and confidence level.

---

### 3. Coverage Gap Tracking
The system should explicitly track weak/missing sections.

Example statuses:
- `missing`
- `weak`
- `moderate`
- `strong`
- `not_applicable`

A report should not finalize while required sections remain `missing` or `weak` unless a blocker or explicit unresolved-note is recorded.

---

### 4. Auto-Followup Rules
If a required section is weak or missing, Gary should automatically trigger targeted follow-up work.

Examples:
- funding weak -> funding pass + filings pass + public donor/sponsor pass
- governance weak -> board/officer overlap pass
- affiliations weak -> relationship/coalition pass
- unresolved anomaly -> thread worker
- contradictory evidence unclear -> verification worker

This is the most important behavioral upgrade.

---

### 5. Verification Gate
Before finalizing a full report, run a verification pass that asks:
- which sections are still weak?
- which claims rely too heavily on inference?
- what contradictions remain unresolved?
- what would a skeptical reviewer challenge first?

The verification pass should either:
- approve finalization
- or force additional follow-up

---

## Data Model Additions

### Case-level additions
- `reportType`
- `completionDefinition`
- `autoFollowupAllowed`
- `verificationRequired`
- `coverageThreshold`
- `readyForFinalization`

### Section coverage model
For each required section:
- `name`
- `status`
- `confidence`
- `notes`
- `lastUpdatedAt`
- `lastWorkerType`

### Coverage gap model
- `section`
- `reason`
- `recommendedFollowup`
- `priority`
- `resolved`

---

## Worker/Orchestration Behavior

### Gary
Gary remains the owner of the case.
Gary should:
- monitor section coverage
- trigger follow-up work automatically
- decide when unresolved items are acceptable vs blocking
- initiate final verification
- synthesize the final report

### Workers
Workers remain narrow and scoped.
They should not decide that the report is complete.
They should only improve one lane/section or follow one thread.

---

## UI Additions
The diligence dashboard should add:

### 1. Coverage Map
A visible matrix or list showing required sections and their status:
- strong
- moderate
- weak
- missing

### 2. Gaps Panel
A panel showing:
- unresolved gaps
- why they matter
- what follow-up is recommended

### 3. Full Report Mode Indicator
A clear label that this case is in `full report` mode and therefore must meet stronger standards.

### 4. Finalization Readiness
Show whether the report is:
- not ready
- pending follow-up
- pending verification
- ready for final synthesis

---

## Completion Rule
A `full` report can only finalize when:
- all required sections are at least `moderate`
- or unresolved sections are explicitly documented with reason
- contradiction review has run
- major threads are resolved or explicitly categorized
- verification has passed

---

## Final Report Output Improvements
A final full report should now include:
- what is well-supported
- what is likely but not proven
- what remains unresolved
- what follow-up would matter most if deeper diligence is needed
- confidence per major section

This ensures the report is honest but still complete.

---

## Success Criteria
This phase is successful if:
- the system supports `full report` mode
- required sections are explicitly tracked
- weak/missing sections trigger auto-follow-up
- verification can block premature completion
- final reports are materially more complete without Kyle needing to say “go deeper”

---

## Non-Goals
Do not build:
- speculative autonomous scraping swarms
- uncontrolled recursive research loops
- endless investigation without completion thresholds
- giant workflow bureaucracy

Keep it practical and decision-focused.
