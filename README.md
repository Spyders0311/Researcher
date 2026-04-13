# Company Diligence System (Phase 4 Recursive Power Mapping)

Practical case-driven diligence system with a file-backed orchestrator that now supports autonomous full-report completion plus recursive 3-hop power mapping.

## What Changed in Phase 4

- Added typed relationship graph (`nodes`, typed `edges`, and expansion records).
- Added recursive expansion with explicit depth tracking and guardrails:
  - max depth (default `3`)
  - min edge influence weight
  - min edge confidence
  - min node priority
- Added influence-weighted prioritization for nodes/edges/threads worth follow-up.
- Added stronger power-map summaries that explicitly call out likely owners, funders, influencers, and controllers.
- Added meaningful 2nd/3rd-order chain extraction.
- Added one-page case profile route: `/profile/[caseId]`.
- Preserved the existing case/threads/evidence/hypothesis/final-report workflow.

## Architecture

- `src/lib/types.ts`: canonical model including recursive graph types, expansion records, and one-page profile output.
- `src/lib/orchestrator.ts`: action execution + autonomy logic + recursive graph build/expansion/prioritization/summaries.
- `src/lib/store.ts`: file-backed persistence plus migration/backfill for phase-4 fields.
- `src/lib/seed.ts`: seeded case expanded with extra relationships for multi-hop tracing.
- `src/app/api/actions/route.ts`: mutation endpoint for orchestrator actions.
- `src/app/api/cases/route.ts`: read endpoint for dashboard state.
- `src/app/page.tsx`: dashboard UI with graph panel, expansion decisions, follow-up prioritization, and power-map outputs.
- `src/app/profile/[caseId]/page.tsx`: one-page executive profile/report view.

## New Orchestrator Actions

- `set_report_type`
- `run_auto_followup`
- `run_verification_gate`
- `finalize_report`

## Full Report Completion Rule

A `full` report can finalize only when:

1. required sections meet threshold (default: at least `moderate`, unless `not_applicable`)
2. verification gate has passed (when verification is required)
3. readiness is `ready`

## Dashboard Additions

- Full report mode selector + apply action
- Coverage map (status + confidence per section)
- Coverage gaps panel (reason + recommended lane/action)
- Verification summary panel
- Finalization readiness indicator
- Final report output panel

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.
One-page profile view: `http://localhost:3000/profile/case_harborline`

## Build / Lint

```bash
npm run lint
npm run build
```

## Data

All state remains file-backed and inspectable at:

- `data/cases.json`

Additional phase notes:

- `docs/RECURSIVE_POWER_MAP.md`
