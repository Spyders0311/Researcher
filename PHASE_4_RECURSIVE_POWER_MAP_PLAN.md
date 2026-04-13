# Phase 4 Plan — Recursive Power Mapping, 3-Hop Expansion, and One-Page Profile Output

## Goal
Extend the case-driven diligence system so it can investigate beyond the initial target and build a **3-level-deep influence map**.

Examples:
- Company A -> Company B -> Company C
- Company A -> Person B -> Company C
- Company A -> Funder B -> Board Member C

The point is to trace meaningful influence chains, not just profile one surface entity.

This phase should also generate a **simple one-page profile website/report view** summarizing what was found.

---

## Core Idea
Move from single-target diligence to **recursive power mapping**.

The system should:
- start from a target
- expand outward through meaningful relationships
- track each hop explicitly
- stop at 3 levels deep by default
- prioritize high-signal relationships
- build a readable power map and profile output

---

## Objectives

### Objective 1 — Recursive Expansion Rules
Add a formal expansion engine that can traverse relationships from the starting target.

#### Requirements
- expansion should support up to **3 levels deep**
- each node should track its depth from the original target
- expansion should be selective, not blind
- every new node should be tied back to the parent relationship that introduced it

#### Example
- depth 0 = target company/person
- depth 1 = funders, board, executives, parent orgs, key partners
- depth 2 = the important people/orgs behind those nodes
- depth 3 = the next meaningful layer, if high-signal

---

### Objective 2 — Typed Relationship Graph
Add a graph-style relationship model with explicit edge types.

#### Relationship examples
- owns
- funds
- employs
- advises
- sits_on_board_of
- donated_to
- lobbied_for
- partnered_with
- affiliated_with
- family_relation
- former_executive_of
- shared_address_with
- shared_domain_with
- investor_in

#### Requirements
- nodes = entities/people/companies/funds/orgs
- edges = typed relationships
- edges should have source/supporting evidence and confidence
- graph should remain inspectable and file-backed

---

### Objective 3 — Multi-Hop Limits and Thresholds
Do not recurse infinitely.

#### Rules
- default maximum depth = 3
- only expand if relationship importance is above threshold
- only expand if evidence/confidence is at least minimally credible
- allow deprioritization of weak branches

#### Output
- every thread/expansion should know why it was followed or ignored

---

### Objective 4 — Influence-Weighted Prioritization
Not every node is equally important.

Add a simple prioritization model that weighs nodes/edges based on factors like:
- ownership/control relevance
- funding relevance
- governance relevance
- political influence relevance
- repeated recurrence across threads
- directness of evidence
- proximity to the original target

This should help the system focus on:
- funders
- owners
- board members
- controlling executives
- legal/government/political influence nodes

rather than random low-signal associations.

---

### Objective 5 — Stronger Power-Map Summaries
Add summary logic that answers:
- who appears to control the target?
- who funds it?
- who influences it?
- what organizations recur?
- what political/NGO/corporate/institutional ties matter most?
- what 2nd and 3rd order relationships appear meaningful?

This should be an explicit product output, not just an implied result from raw notes.

---

### Objective 6 — One-Page Profile Website / Report View
Generate a clean one-page profile view for the case.

The page should summarize:
- target overview
- key entities
- key people
- funding/influence map summary
- major affiliations
- top threads
- power-map findings
- confidence / unresolved gaps
- recommendation / risk summary

This should be a concise executive-facing view of the case.

---

## Data Model Additions

### Node
- `id`
- `type` (company, person, fund, ngo, political_entity, government_entity, address, domain, etc.)
- `name`
- `aliases`
- `depth`
- `priorityScore`
- `confidence`
- `notes`

### Edge
- `id`
- `fromNodeId`
- `toNodeId`
- `relationshipType`
- `confidence`
- `whyItMatters`
- `sourceIds`
- `notes`

### Expansion Record
- `id`
- `parentNodeId`
- `childNodeId`
- `depth`
- `reasonFollowed`
- `followed` (true/false)
- `deprioritizedReason`

---

## UI Additions

### 1. Graph / Relationship View
A practical graph or network view showing nodes and typed edges.

### 2. Expansion View
Show what was explored at each hop level.

### 3. Power Map Panel
Highlight:
- likely controllers
- likely funders
- likely influence nodes
- recurring organizations/people

### 4. One-Page Profile
A polished single-page profile/report summary for the target case.

---

## Guardrails
- keep it public-source and lawful
- do not treat weak association as proof
- family/government links should only appear when publicly documented and relevant
- do not recurse forever
- prioritize relevance over trivia

---

## Success Criteria
This phase is successful if:
- cases can expand 3 levels deep
- entities and relationships are stored as a typed graph
- the system can prioritize which threads/nodes deserve expansion
- the final output includes a strong power-map summary
- a one-page profile/report view exists
- the system remains practical and inspectable
