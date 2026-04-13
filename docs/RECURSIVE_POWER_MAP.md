# Recursive Power Mapping (Phase 4)

## Scope

Phase 4 upgrades the diligence system from single-entity profiling to controlled recursive influence mapping across up to 3 hops.

## Core Additions

1. Recursive expansion engine
- Starts at the inferred target entity node (depth 0)
- Expands through typed graph edges
- Tracks depth and records every follow/ignore decision
- Stops at max depth (default: 3)

2. Typed relationship graph
- Node model includes type, depth, confidence, and priority score
- Edge model includes relationship type, confidence, evidence source IDs, and influence weight
- Graph data is file-backed and inspectable in `data/cases.json`

3. Multi-hop limits and thresholds
- `maxDepth`
- `minEdgeWeightToFollow`
- `minConfidenceToFollow`
- `minNodePriorityToFollow`

4. Influence-weighted prioritization
- Node priority uses edge influence + recurrence + proximity bonuses
- Follow-up candidates ranked by priority/depth/confidence
- Expansion records explain why branches were followed or deprioritized

5. Stronger power-map summaries
- Explicitly outputs likely:
  - owners
  - funders
  - influencers
  - controllers
- Includes recurring organizations/people and meaningful 2nd/3rd-order chains

6. One-page profile report
- Route: `/profile/[caseId]`
- Summarizes target, key entities/people, influence map, top threads, gaps, and recommendation/risk

## Guardrails

- Public-source oriented and evidence-linked
- Confidence-aware; weak associations are not treated as proof
- Recursion is bounded and threshold-controlled
- Existing case/thread/evidence/hypothesis/final-report flows remain intact
