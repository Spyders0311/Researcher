import {
  ActionRequest,
  CoverageGap,
  DiligenceCase,
  DiligenceStore,
  Entity,
  ExpansionRecord,
  EntityResolutionLink,
  FollowupPriority,
  FollowupRecommendation,
  GraphNodeType,
  Hypothesis,
  LaneRoutingProfile,
  OnePageProfileReport,
  PowerMapActor,
  RECOMMENDATIONS,
  REQUIRED_SECTION_KEYS,
  RelationshipType,
  RequiredSectionKey,
  RelationshipGraphEdge,
  RelationshipGraphNode,
  RecursivePowerMapSettings,
  RecursivePowerMapSummary,
  SectionCoverage,
  SectionStatus,
  SourceRecord,
  Thread,
  THREAD_STATUSES,
  WatchlistItem,
  WORKER_LANES,
  WorkerLane,
  PowerMapEdge,
} from '@/lib/types';

const TERMINAL_THREAD_STATUSES = new Set(['confirmed', 'disproven', 'exhausted', 'folded', 'deprioritized']);

const SECTION_NAME: Record<RequiredSectionKey, string> = {
  baseline_profile: 'Baseline Profile',
  legal_entity_structure: 'Legal/Entity Structure',
  ownership_governance_power_map: 'Ownership/Governance/Power Map',
  funding_financial_signals: 'Funding/Financial Signals',
  affiliations_coalitions_partners: 'Affiliations/Coalitions/Partners',
  political_lobbying_signals: 'Political/Lobbying Signals',
  operations_reality: 'Operations Reality',
  litigation_reputation: 'Litigation/Reputation',
  anomaly_threads: 'Anomaly Threads',
  contradiction_testing: 'Contradiction Testing',
  final_recommendation: 'Final Recommendation',
  unresolved_questions_known_unknowns: 'Unresolved Questions/Known Unknowns',
};

const SECTION_PRIMARY_LANE: Record<RequiredSectionKey, WorkerLane> = {
  baseline_profile: 'baseline',
  legal_entity_structure: 'baseline',
  ownership_governance_power_map: 'ownership_governance',
  funding_financial_signals: 'funding_financial',
  affiliations_coalitions_partners: 'network_relationships',
  political_lobbying_signals: 'network_relationships',
  operations_reality: 'operations_reality',
  litigation_reputation: 'litigation_reputation',
  anomaly_threads: 'thread_worker',
  contradiction_testing: 'verification',
  final_recommendation: 'verification',
  unresolved_questions_known_unknowns: 'verification',
};

const SECTION_FOLLOWUP: Record<RequiredSectionKey, { action: string; priority: FollowupPriority }> = {
  baseline_profile: {
    action: 'Run baseline worker with legal registry, official profile, and timeline normalization pass.',
    priority: 'medium',
  },
  legal_entity_structure: {
    action: 'Run filings + registry pass to confirm legal entities, aliases, and parent/sub relationships.',
    priority: 'high',
  },
  ownership_governance_power_map: {
    action: 'Run governance pass focused on officers/directors and overlap/control-right mapping.',
    priority: 'high',
  },
  funding_financial_signals: {
    action: 'Run funding + filings + lender/credit signal pass to resolve financing confidence gaps.',
    priority: 'high',
  },
  affiliations_coalitions_partners: {
    action: 'Run relationship graph pass for partner/affiliate networks and recurring counterparties.',
    priority: 'medium',
  },
  political_lobbying_signals: {
    action: 'Run political/lobbying pass only if materially relevant to the objective; otherwise document non-applicability.',
    priority: 'low',
  },
  operations_reality: {
    action: 'Run operations reality-check pass to test claims against delivery/capability evidence.',
    priority: 'medium',
  },
  litigation_reputation: {
    action: 'Run litigation/regulatory pass and reconcile allegations with docket/enforcement outcomes.',
    priority: 'high',
  },
  anomaly_threads: {
    action: 'Run thread worker to close, fold, or explicitly categorize unresolved anomaly threads.',
    priority: 'high',
  },
  contradiction_testing: {
    action: 'Run contradiction/verification worker to challenge inference-heavy claims and resolve conflicts.',
    priority: 'high',
  },
  final_recommendation: {
    action: 'Run synthesis pass to update recommendation rationale and controls grounded in evidence.',
    priority: 'high',
  },
  unresolved_questions_known_unknowns: {
    action: 'Document unresolved questions with blockers and highest-value follow-up tasks.',
    priority: 'medium',
  },
};

export const laneRoutingProfiles: LaneRoutingProfile[] = [
  {
    lane: 'baseline',
    purpose: 'Identity, footprint, timeline, and basic legitimacy checks.',
    preferredModelTier: 'cheap',
    notes: 'High-volume extraction and normalization should route to low-cost models.',
  },
  {
    lane: 'ownership_governance',
    purpose: 'Officers, directors, ownership patterns, and control structures.',
    preferredModelTier: 'balanced',
    notes: 'Cheap model pass can draft graphs before escalation only on ambiguity.',
  },
  {
    lane: 'funding_financial',
    purpose: 'Capital structure, financing signals, solvency stress indicators.',
    preferredModelTier: 'balanced',
    notes: 'Route anomaly triage to cheap models, reconciliation to stronger verifier.',
  },
  {
    lane: 'network_relationships',
    purpose: 'Counterparty networks, shared officers, and affinity clusters.',
    preferredModelTier: 'cheap',
    notes: 'Graph extraction is parallelizable and cost-sensitive.',
  },
  {
    lane: 'operations_reality',
    purpose: 'Reality-check operations against claims and narrative.',
    preferredModelTier: 'balanced',
    notes: 'Gathering signals is cheap; contradiction scoring may need stronger pass.',
  },
  {
    lane: 'litigation_reputation',
    purpose: 'Disputes, sanctions, allegations, and reputation risk.',
    preferredModelTier: 'balanced',
    notes: 'Screening and clustering are cheap, legal nuance verification is higher tier.',
  },
  {
    lane: 'thread_worker',
    purpose: 'Thread decomposition, merge/fold decisions, and dependency handling.',
    preferredModelTier: 'cheap',
    notes: 'Task routing and thread hygiene should remain low-cost.',
  },
  {
    lane: 'verification',
    purpose: 'Cross-source validation and confidence finalization.',
    preferredModelTier: 'premium',
    notes: 'Final verification is highest leverage and should use strongest model tier.',
  },
];

const DEFAULT_RECURSION_SETTINGS: RecursivePowerMapSettings = {
  maxDepth: 3,
  minEdgeWeightToFollow: 45,
  minConfidenceToFollow: 'medium',
  minNodePriorityToFollow: 30,
};

const CONFIDENCE_SCORE: Record<DiligenceCase['confidenceRatings']['overall'], number> = {
  very_low: 1,
  low: 2,
  medium: 3,
  high: 4,
  very_high: 5,
};

const RELATIONSHIP_BASE_WEIGHT: Record<RelationshipType, number> = {
  owns: 48,
  funds: 44,
  employs: 30,
  advises: 28,
  sits_on_board_of: 38,
  donated_to: 26,
  lobbied_for: 34,
  partnered_with: 22,
  affiliated_with: 16,
  family_relation: 20,
  former_executive_of: 24,
  shared_address_with: 18,
  shared_domain_with: 16,
  investor_in: 40,
};

function now(): string {
  return new Date().toISOString();
}

function id(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function requireCase(store: DiligenceStore, caseId: string): DiligenceCase {
  const found = store.cases.find((item) => item.id === caseId);
  if (!found) {
    throw new Error(`Case not found: ${caseId}`);
  }
  return found;
}

function requireThread(caseItem: DiligenceCase, threadId: string): Thread {
  const found = caseItem.threads.find((item) => item.id === threadId);
  if (!found) {
    throw new Error(`Thread not found: ${threadId}`);
  }
  return found;
}

function requireEntity(caseItem: DiligenceCase, entityId: string): Entity {
  const found = caseItem.entities.find((item) => item.id === entityId);
  if (!found) {
    throw new Error(`Entity not found: ${entityId}`);
  }
  return found;
}

function requireSource(caseItem: DiligenceCase, sourceId: string): SourceRecord {
  const found = caseItem.sources.find((item) => item.id === sourceId);
  if (!found) {
    throw new Error(`Source not found: ${sourceId}`);
  }
  return found;
}

function assertThreadUpdateValidity(nextStatus: string, nextAction: string, resolution: string): void {
  if (!THREAD_STATUSES.includes(nextStatus as never)) {
    throw new Error(`Invalid thread status: ${nextStatus}`);
  }

  if (TERMINAL_THREAD_STATUSES.has(nextStatus)) {
    if (!resolution.trim()) {
      throw new Error(`Resolution is required when status is ${nextStatus}`);
    }
  } else if (!nextAction.trim()) {
    throw new Error(`Next action is required when status is ${nextStatus}`);
  }
}

function touch(caseItem: DiligenceCase): void {
  caseItem.updatedAt = now();
}

function confidenceWeight(value: DiligenceCase['confidenceRatings']['overall']): number {
  const map = {
    very_low: 0,
    low: 1,
    medium: 2,
    high: 3,
    very_high: 4,
  };
  return map[value];
}

function fromWeight(weight: number): DiligenceCase['confidenceRatings']['overall'] {
  if (weight <= 0) return 'very_low';
  if (weight === 1) return 'low';
  if (weight === 2) return 'medium';
  if (weight === 3) return 'high';
  return 'very_high';
}

function statusWeight(status: SectionStatus): number {
  const map: Record<SectionStatus, number> = {
    missing: 0,
    weak: 1,
    moderate: 2,
    strong: 3,
    not_applicable: 3,
  };
  return map[status];
}

function confidenceFromSignals(score: number): DiligenceCase['confidenceRatings']['overall'] {
  if (score <= 0) return 'very_low';
  if (score <= 2) return 'low';
  if (score <= 4) return 'medium';
  if (score <= 6) return 'high';
  return 'very_high';
}

function isThreadOpen(thread: Thread): boolean {
  return !TERMINAL_THREAD_STATUSES.has(thread.status);
}

function computeDuplicateLinks(caseItem: DiligenceCase): EntityResolutionLink[] {
  const links: EntityResolutionLink[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < caseItem.entities.length; i += 1) {
    for (let j = i + 1; j < caseItem.entities.length; j += 1) {
      const left = caseItem.entities[i];
      const right = caseItem.entities[j];
      const leftKey = left.name.trim().toLowerCase();
      const rightKey = right.name.trim().toLowerCase();
      const sharedAddress = left.addresses.some((address) => right.addresses.includes(address));
      const sharedDomain = left.domains.some((domain) => right.domains.includes(domain));
      const aliasMatch =
        left.aliases.map((value) => value.toLowerCase()).includes(rightKey) ||
        right.aliases.map((value) => value.toLowerCase()).includes(leftKey);

      if (!sharedAddress && !sharedDomain && !aliasMatch) {
        continue;
      }

      const dedupeKey = [left.id, right.id].sort().join(':');
      if (seen.has(dedupeKey)) {
        continue;
      }
      seen.add(dedupeKey);

      const reasonParts: string[] = [];
      if (sharedAddress) reasonParts.push('shared address');
      if (sharedDomain) reasonParts.push('shared domain');
      if (aliasMatch) reasonParts.push('alias/name overlap');

      links.push({
        id: `auto_dup_${left.id}_${right.id}`,
        leftEntityId: left.id,
        rightEntityId: right.id,
        linkType: 'possible_duplicate',
        confidence: sharedAddress && sharedDomain ? 'high' : 'medium',
        notes: `Auto-generated duplicate hint: ${reasonParts.join(', ')}.`,
      });
    }
  }

  return links;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function confidenceLevelScore(value: DiligenceCase['confidenceRatings']['overall']): number {
  return CONFIDENCE_SCORE[value];
}

function confidenceFromLevelScore(value: number): DiligenceCase['confidenceRatings']['overall'] {
  if (value <= 1) return 'very_low';
  if (value <= 2) return 'low';
  if (value <= 3) return 'medium';
  if (value <= 4) return 'high';
  return 'very_high';
}

function inferTargetEntity(caseItem: DiligenceCase): Entity | null {
  const targetKey = caseItem.target.name.trim().toLowerCase();
  return (
    caseItem.entities.find((item) => item.name.trim().toLowerCase() === targetKey) ??
    caseItem.entities.find((item) => item.role.toLowerCase().includes('target')) ??
    caseItem.entities[0] ??
    null
  );
}

function graphNodeTypeFromEntity(entity: Entity): GraphNodeType {
  if (entity.type === 'company') return 'company';
  if (entity.type === 'person') return 'person';
  if (entity.type === 'organization') {
    const role = entity.role.toLowerCase();
    if (role.includes('fund')) return 'fund';
    if (role.includes('ngo')) return 'ngo';
    if (role.includes('government') || role.includes('regulator')) return 'government_entity';
    if (role.includes('politic') || role.includes('party')) return 'political_entity';
    return 'organization';
  }
  return 'other';
}

function sourceIdsByRelationshipHint(caseItem: DiligenceCase, type: RelationshipType): string[] {
  const wantedType =
    type === 'shared_address_with'
      ? 'registry'
      : type === 'shared_domain_with'
        ? 'network_index'
        : type === 'lobbied_for'
          ? 'news'
          : null;
  const sourceIds = caseItem.sources
    .filter((source) => !wantedType || source.sourceType === wantedType)
    .slice(0, 3)
    .map((source) => source.id);
  return sourceIds;
}

function edgeWeight(
  relationshipType: RelationshipType,
  confidence: DiligenceCase['confidenceRatings']['overall'],
  sourceCount: number,
  touchesTarget: boolean,
): number {
  const base = RELATIONSHIP_BASE_WEIGHT[relationshipType];
  const confidenceBonus = confidenceLevelScore(confidence) * 8;
  const sourceBonus = clamp(sourceCount, 0, 4) * 5;
  const targetBonus = touchesTarget ? 12 : 0;
  return clamp(base + confidenceBonus + sourceBonus + targetBonus, 1, 100);
}

function addGraphEdge(
  edges: RelationshipGraphEdge[],
  seen: Set<string>,
  edge: Omit<RelationshipGraphEdge, 'id' | 'influenceWeight'>,
  targetEntityId: string | null,
): void {
  const key = [edge.fromNodeId, edge.toNodeId, edge.relationshipType].join(':');
  if (seen.has(key)) return;
  seen.add(key);
  edges.push({
    id: id('edge'),
    ...edge,
    influenceWeight: edgeWeight(
      edge.relationshipType,
      edge.confidence,
      edge.sourceIds.length,
      edge.fromNodeId === targetEntityId || edge.toNodeId === targetEntityId,
    ),
  });
}

function roleDerivedRelations(
  caseItem: DiligenceCase,
  entity: Entity,
  targetEntityId: string | null,
): Array<Omit<RelationshipGraphEdge, 'id' | 'influenceWeight'>> {
  if (!targetEntityId || entity.id === targetEntityId) return [];
  const role = entity.role.toLowerCase();
  const relations: Array<Omit<RelationshipGraphEdge, 'id' | 'influenceWeight'>> = [];

  const add = (
    fromNodeId: string,
    toNodeId: string,
    relationshipType: RelationshipType,
    confidence: DiligenceCase['confidenceRatings']['overall'],
    whyItMatters: string,
  ) => {
    relations.push({
      fromNodeId,
      toNodeId,
      relationshipType,
      confidence,
      whyItMatters,
      sourceIds: sourceIdsByRelationshipHint(caseItem, relationshipType),
      notes: `Role-derived relation from entity role "${entity.role}".`,
    });
  };

  if (role.includes('owner') || role.includes('shareholder')) {
    add(entity.id, targetEntityId, 'owns', role.includes('majority') ? 'high' : 'medium', 'Ownership can imply control rights.');
  }
  if (role.includes('investor')) {
    add(entity.id, targetEntityId, 'investor_in', 'medium', 'Investor position can affect governance and incentives.');
  }
  if (role.includes('funder') || role.includes('lender') || role.includes('creditor')) {
    add(entity.id, targetEntityId, 'funds', role.includes('lead') ? 'high' : 'medium', 'Funding relationships can influence decisions.');
  }
  if (role.includes('board') || role.includes('director') || role.includes('chair')) {
    add(entity.id, targetEntityId, 'sits_on_board_of', 'high', 'Board seats can shape governance and strategic direction.');
  }
  if (role.includes('advisor') || role.includes('consult')) {
    add(entity.id, targetEntityId, 'advises', 'medium', 'Advisory roles can influence policy and operations.');
  }
  if (
    role.includes('ceo') ||
    role.includes('cfo') ||
    role.includes('coo') ||
    role.includes('executive') ||
    role.includes('officer')
  ) {
    add(targetEntityId, entity.id, 'employs', role.includes('ceo') ? 'high' : 'medium', 'Executive employment indicates operational control pathways.');
  }
  if (role.includes('former')) {
    add(entity.id, targetEntityId, 'former_executive_of', 'low', 'Former executive ties can matter for continuity of influence.');
  }
  if (role.includes('partner') || role.includes('distributor') || role.includes('supplier')) {
    add(entity.id, targetEntityId, 'partnered_with', 'medium', 'Commercial counterparties can create influence through dependence.');
    add(targetEntityId, entity.id, 'partnered_with', 'medium', 'Commercial counterparties can create influence through dependence.');
  }
  if (role.includes('lobby')) {
    add(entity.id, targetEntityId, 'lobbied_for', 'medium', 'Lobbying relationships can impact regulatory outcomes.');
  }

  return relations;
}

function buildRelationshipGraph(caseItem: DiligenceCase): {
  nodes: RelationshipGraphNode[];
  edges: RelationshipGraphEdge[];
  targetEntityId: string | null;
} {
  const targetEntity = inferTargetEntity(caseItem);
  const targetEntityId = targetEntity?.id ?? null;
  const nodes: RelationshipGraphNode[] = caseItem.entities.map((entity) => ({
    id: entity.id,
    type: graphNodeTypeFromEntity(entity),
    name: entity.name,
    aliases: entity.aliases,
    depth: null,
    priorityScore: 0,
    confidence: 'medium',
    notes: entity.notes,
  }));

  const edges: RelationshipGraphEdge[] = [];
  const seen = new Set<string>();
  const nodeIds = new Set(nodes.map((node) => node.id));

  for (const entity of caseItem.entities) {
    for (const relatedEntityId of entity.relatedEntityIds) {
      if (!nodeIds.has(relatedEntityId)) continue;
      addGraphEdge(
        edges,
        seen,
        {
          fromNodeId: entity.id,
          toNodeId: relatedEntityId,
          relationshipType: 'affiliated_with',
          confidence: 'medium',
          whyItMatters: 'Declared related entity connection from case entity record.',
          sourceIds: sourceIdsByRelationshipHint(caseItem, 'affiliated_with'),
          notes: 'Derived from entity.relatedEntityIds.',
        },
        targetEntityId,
      );
    }
  }

  for (const link of caseItem.entityResolutionLinks) {
    const relationshipType: RelationshipType =
      link.linkType === 'shares_address'
        ? 'shared_address_with'
        : link.linkType === 'shares_domain'
          ? 'shared_domain_with'
          : 'affiliated_with';
    if (!nodeIds.has(link.leftEntityId) || !nodeIds.has(link.rightEntityId)) continue;
    addGraphEdge(
      edges,
      seen,
      {
        fromNodeId: link.leftEntityId,
        toNodeId: link.rightEntityId,
        relationshipType,
        confidence: link.confidence,
        whyItMatters: link.notes || 'Entity-resolution linkage can reveal hidden overlap.',
        sourceIds: sourceIdsByRelationshipHint(caseItem, relationshipType),
        notes: `Derived from entity resolution link (${link.linkType}).`,
      },
      targetEntityId,
    );
  }

  for (const entity of caseItem.entities) {
    for (const relation of roleDerivedRelations(caseItem, entity, targetEntityId)) {
      addGraphEdge(edges, seen, relation, targetEntityId);
    }
  }

  for (const edge of caseItem.powerMap) {
    const toNodeId = edge.targetEntityId ?? targetEntityId ?? edge.subjectEntityId;
    if (!nodeIds.has(edge.subjectEntityId) || !toNodeId || !nodeIds.has(toNodeId)) continue;
    const relationshipType: RelationshipType =
      edge.role === 'owner'
        ? 'owns'
        : edge.role === 'funder'
          ? 'funds'
          : edge.role === 'controller'
            ? 'sits_on_board_of'
            : 'affiliated_with';
    addGraphEdge(
      edges,
      seen,
      {
        fromNodeId: edge.subjectEntityId,
        toNodeId,
        relationshipType,
        confidence: edge.confidence,
        whyItMatters: edge.basis.join(' '),
        sourceIds: sourceIdsByRelationshipHint(caseItem, relationshipType),
        notes: 'Backfilled from legacy power-map edge.',
      },
      targetEntityId,
    );
  }

  return { nodes, edges, targetEntityId };
}

function runRecursiveExpansion(
  nodes: RelationshipGraphNode[],
  edges: RelationshipGraphEdge[],
  targetNodeId: string | null,
  settings: RecursivePowerMapSettings,
): {
  nodes: RelationshipGraphNode[];
  expansions: ExpansionRecord[];
  followedEdgeIds: Set<string>;
  parentChain: Map<string, { parentNodeId: string; edgeId: string }>;
} {
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const adjacency = new Map<string, RelationshipGraphEdge[]>();
  for (const edge of edges) {
    adjacency.set(edge.fromNodeId, [...(adjacency.get(edge.fromNodeId) ?? []), edge]);
    adjacency.set(edge.toNodeId, [...(adjacency.get(edge.toNodeId) ?? []), edge]);
  }

  const depthByNode = new Map<string, number>();
  const parentChain = new Map<string, { parentNodeId: string; edgeId: string }>();
  const expansions: ExpansionRecord[] = [];
  const followedEdgeIds = new Set<string>();

  if (!targetNodeId || !nodeById.has(targetNodeId)) {
    return { nodes, expansions, followedEdgeIds, parentChain };
  }

  depthByNode.set(targetNodeId, 0);
  const queue: string[] = [targetNodeId];

  while (queue.length > 0) {
    const currentNodeId = queue.shift() as string;
    const currentDepth = depthByNode.get(currentNodeId) ?? 0;
    const nextDepth = currentDepth + 1;
    const candidateEdges = (adjacency.get(currentNodeId) ?? []).sort((left, right) => right.influenceWeight - left.influenceWeight);

    for (const edge of candidateEdges) {
      const childNodeId = edge.fromNodeId === currentNodeId ? edge.toNodeId : edge.fromNodeId;
      const existingDepth = depthByNode.get(childNodeId);
      const alreadyCovered = existingDepth !== undefined && existingDepth <= nextDepth;
      const meetsDepth = nextDepth <= settings.maxDepth;
      const meetsWeight = edge.influenceWeight >= settings.minEdgeWeightToFollow;
      const meetsConfidence = confidenceLevelScore(edge.confidence) >= confidenceLevelScore(settings.minConfidenceToFollow);
      const provisionalNodePriority = edge.influenceWeight + (settings.maxDepth - nextDepth) * 7;
      const meetsNodePriority = provisionalNodePriority >= settings.minNodePriorityToFollow;
      const followed = !alreadyCovered && meetsDepth && meetsWeight && meetsConfidence && meetsNodePriority;

      const deprioritizedReason = !followed
        ? !meetsDepth
          ? `Depth limit reached at hop ${nextDepth}.`
          : alreadyCovered
            ? 'Node already covered at equal or stronger depth.'
            : !meetsWeight
              ? `Edge weight ${edge.influenceWeight} is below threshold ${settings.minEdgeWeightToFollow}.`
              : !meetsConfidence
                ? `Edge confidence ${edge.confidence} is below minimum ${settings.minConfidenceToFollow}.`
                : `Node priority ${Math.round(provisionalNodePriority)} is below threshold ${settings.minNodePriorityToFollow}.`
        : '';

      const reasonFollowed = followed
        ? `Followed ${edge.relationshipType} from hop ${currentDepth} to ${nextDepth} due to weight ${edge.influenceWeight} and confidence ${edge.confidence}.`
        : '';

      expansions.push({
        id: id('expand'),
        parentNodeId: currentNodeId,
        childNodeId,
        edgeId: edge.id,
        depth: nextDepth,
        reasonFollowed,
        followed,
        deprioritizedReason,
      });

      if (!followed) {
        continue;
      }

      depthByNode.set(childNodeId, nextDepth);
      queue.push(childNodeId);
      followedEdgeIds.add(edge.id);
      if (!parentChain.has(childNodeId)) {
        parentChain.set(childNodeId, { parentNodeId: currentNodeId, edgeId: edge.id });
      }
    }
  }

  const nextNodes = nodes.map((node) => ({ ...node, depth: depthByNode.get(node.id) ?? null }));
  return { nodes: nextNodes, expansions, followedEdgeIds, parentChain };
}

function scoreNodes(
  nodes: RelationshipGraphNode[],
  edges: RelationshipGraphEdge[],
  followedEdgeIds: Set<string>,
): RelationshipGraphNode[] {
  const touchingEdges = (nodeId: string) => edges.filter((edge) => edge.fromNodeId === nodeId || edge.toNodeId === nodeId);

  return nodes.map((node) => {
    const connected = touchingEdges(node.id);
    const followed = connected.filter((edge) => followedEdgeIds.has(edge.id));
    const degreeScore = connected.length * 6;
    const followedWeight = followed.reduce((sum, edge) => sum + edge.influenceWeight, 0);
    const maxWeight = followed.reduce((max, edge) => Math.max(max, edge.influenceWeight), 0);
    const proximityBonus = node.depth === null ? 0 : Math.max(0, 3 - node.depth) * 10;
    const roleHintBonus = node.notes.toLowerCase().includes('investor') || node.notes.toLowerCase().includes('owner') ? 10 : 0;
    const priorityScore = clamp(Math.round(degreeScore + followedWeight * 0.45 + maxWeight * 0.25 + proximityBonus + roleHintBonus), 0, 100);
    const confidence =
      followed.length === 0
        ? 'low'
        : confidenceFromLevelScore(
            Math.round(followed.reduce((sum, edge) => sum + confidenceLevelScore(edge.confidence), 0) / followed.length),
          );
    return {
      ...node,
      priorityScore,
      confidence,
    };
  });
}

function topActorsByRelationship(
  nodes: RelationshipGraphNode[],
  edges: RelationshipGraphEdge[],
  targetNodeId: string | null,
  types: RelationshipType[],
): PowerMapActor[] {
  if (!targetNodeId) return [];
  const nodeById = Object.fromEntries(nodes.map((node) => [node.id, node])) as Record<string, RelationshipGraphNode>;
  const scored = edges
    .filter((edge) => edge.toNodeId === targetNodeId && types.includes(edge.relationshipType))
    .map((edge) => {
      const node = nodeById[edge.fromNodeId];
      if (!node) return null;
      return {
        nodeId: node.id,
        name: node.name,
        score: clamp(Math.round(node.priorityScore * 0.55 + edge.influenceWeight * 0.45), 0, 100),
        confidence: edge.confidence,
        why: [edge.whyItMatters, `relationship=${edge.relationshipType}`, `edge_weight=${edge.influenceWeight}`],
      };
    })
    .filter((item): item is PowerMapActor => Boolean(item))
    .sort((left, right) => right.score - left.score)
    .slice(0, 5);

  return scored;
}

function buildMeaningfulChains(
  nodes: RelationshipGraphNode[],
  edges: RelationshipGraphEdge[],
  parentChain: Map<string, { parentNodeId: string; edgeId: string }>,
): RecursivePowerMapSummary['meaningfulChains'] {
  const nodeById = Object.fromEntries(nodes.map((node) => [node.id, node])) as Record<string, RelationshipGraphNode>;
  const edgeById = Object.fromEntries(edges.map((edge) => [edge.id, edge])) as Record<string, RelationshipGraphEdge>;

  const chains: RecursivePowerMapSummary['meaningfulChains'] = [];
  for (const node of nodes.filter((item) => item.depth !== null && item.depth >= 2)) {
    const chainNodeIds: string[] = [node.id];
    const supportingEdgeIds: string[] = [];
    let cursor = node.id;
    while (parentChain.has(cursor)) {
      const parent = parentChain.get(cursor) as { parentNodeId: string; edgeId: string };
      chainNodeIds.unshift(parent.parentNodeId);
      supportingEdgeIds.unshift(parent.edgeId);
      cursor = parent.parentNodeId;
    }
    const depth = chainNodeIds.length - 1;
    const score = supportingEdgeIds.reduce((sum, edgeId) => sum + (edgeById[edgeId]?.influenceWeight ?? 0), 0);
    const chainText = chainNodeIds.map((nodeId) => nodeById[nodeId]?.name ?? nodeId).join(' -> ');
    chains.push({
      chainNodeIds,
      chainText,
      depth,
      score,
      supportingEdgeIds,
    });
  }

  return chains
    .sort((left, right) => right.score - left.score || right.depth - left.depth)
    .slice(0, 8);
}

function buildPowerMapSummary(
  caseItem: DiligenceCase,
  nodes: RelationshipGraphNode[],
  edges: RelationshipGraphEdge[],
  targetNodeId: string | null,
  parentChain: Map<string, { parentNodeId: string; edgeId: string }>,
): RecursivePowerMapSummary {
  const recurringOrganizations = nodes
    .filter((node) => ['company', 'organization', 'fund', 'ngo', 'government_entity', 'political_entity'].includes(node.type))
    .map((node) => {
      const recurrence = edges.filter((edge) => edge.fromNodeId === node.id || edge.toNodeId === node.id).length;
      return {
        nodeId: node.id,
        name: node.name,
        score: clamp(node.priorityScore + recurrence * 5, 0, 100),
        confidence: node.confidence,
        why: [`Connected edge count: ${recurrence}`],
      };
    })
    .filter((item) => item.score >= 35)
    .sort((left, right) => right.score - left.score)
    .slice(0, 6);

  const recurringPeople = nodes
    .filter((node) => node.type === 'person')
    .map((node) => {
      const recurrence = edges.filter((edge) => edge.fromNodeId === node.id || edge.toNodeId === node.id).length;
      return {
        nodeId: node.id,
        name: node.name,
        score: clamp(node.priorityScore + recurrence * 5, 0, 100),
        confidence: node.confidence,
        why: [`Connected edge count: ${recurrence}`],
      };
    })
    .filter((item) => item.score >= 35)
    .sort((left, right) => right.score - left.score)
    .slice(0, 6);

  const followupCandidates = nodes
    .filter((node) => node.depth !== null && node.depth > 0)
    .sort((left, right) => right.priorityScore - left.priorityScore)
    .slice(0, 10)
    .map((node) => ({
      nodeId: node.id,
      name: node.name,
      depth: node.depth ?? 0,
      priorityScore: node.priorityScore,
      reason: `High influence priority at depth ${node.depth}, confidence=${node.confidence}.`,
    }));

  const likelyOwners = topActorsByRelationship(nodes, edges, targetNodeId, ['owns', 'investor_in']);
  const likelyFunders = topActorsByRelationship(nodes, edges, targetNodeId, ['funds', 'investor_in', 'donated_to']);
  const likelyInfluencers = topActorsByRelationship(nodes, edges, targetNodeId, [
    'sits_on_board_of',
    'advises',
    'partnered_with',
    'lobbied_for',
    'affiliated_with',
  ]);
  const likelyControllers = topActorsByRelationship(nodes, edges, targetNodeId, ['owns', 'sits_on_board_of', 'employs']);
  const meaningfulChains = buildMeaningfulChains(nodes, edges, parentChain);

  const narrative: string[] = [
    likelyOwners[0]
      ? `Likely owner signal: ${likelyOwners[0].name} (score ${likelyOwners[0].score}).`
      : 'No strong ownership signal yet from public-source graph evidence.',
    likelyFunders[0]
      ? `Likely funding signal: ${likelyFunders[0].name} (score ${likelyFunders[0].score}).`
      : 'No strong funding signal yet from public-source graph evidence.',
    likelyInfluencers[0]
      ? `Likely influence signal: ${likelyInfluencers[0].name} (score ${likelyInfluencers[0].score}).`
      : 'No strong influencer signal yet from public-source graph evidence.',
    likelyControllers[0]
      ? `Likely control signal: ${likelyControllers[0].name} (score ${likelyControllers[0].score}).`
      : 'No strong controller signal yet from public-source graph evidence.',
    meaningfulChains[0]
      ? `Most meaningful higher-order chain: ${meaningfulChains[0].chainText}.`
      : 'No meaningful 2nd/3rd order chain has crossed thresholds yet.',
  ];

  return {
    likelyOwners,
    likelyFunders,
    likelyInfluencers,
    likelyControllers,
    recurringOrganizations,
    recurringPeople,
    meaningfulChains,
    followupCandidates,
    narrative,
    generatedAt: now(),
  };
}

function buildOnePageProfile(caseItem: DiligenceCase): OnePageProfileReport {
  const summary = caseItem.recursivePowerMapSummary;
  const topThreads = caseItem.threads
    .slice()
    .sort((left, right) => confidenceLevelScore(right.confidence) - confidenceLevelScore(left.confidence))
    .slice(0, 5)
    .map((thread) => `${thread.title} [${thread.status}] - ${thread.nextAction || thread.resolution}`);

  return {
    targetOverview: `${caseItem.target.name} (${caseItem.target.type}) | objective: ${caseItem.objective}`,
    keyEntities: caseItem.entities
      .filter((entity) => entity.type === 'company' || entity.type === 'organization')
      .slice(0, 8)
      .map((entity) => `${entity.name} (${entity.role || 'related entity'})`),
    keyPeople: caseItem.entities
      .filter((entity) => entity.type === 'person')
      .slice(0, 8)
      .map((entity) => `${entity.name} (${entity.role || 'related person'})`),
    fundingInfluenceSummary: summary.narrative,
    majorAffiliations: summary.recurringOrganizations.slice(0, 5).map((item) => `${item.name} (score ${item.score})`),
    topThreads,
    powerMapFindings: [
      ...summary.likelyOwners.slice(0, 3).map((item) => `Likely owner: ${item.name} (score ${item.score})`),
      ...summary.likelyFunders.slice(0, 3).map((item) => `Likely funder: ${item.name} (score ${item.score})`),
      ...summary.likelyControllers.slice(0, 3).map((item) => `Likely controller: ${item.name} (score ${item.score})`),
      ...summary.meaningfulChains.slice(0, 3).map((item) => `Meaningful chain: ${item.chainText}`),
    ],
    confidenceGaps: [
      ...caseItem.coverageGaps.map((gap) => `${SECTION_NAME[gap.section]}: ${gap.reason}`),
      ...summary.followupCandidates.slice(0, 4).map((candidate) => `Follow-up candidate: ${candidate.name} (${candidate.reason})`),
    ].slice(0, 12),
    recommendationRiskSummary: `${caseItem.finalAssessment.recommendation}: ${caseItem.finalAssessment.rationale || 'Recommendation rationale pending.'}`,
    generatedAt: now(),
  };
}

function refreshPowerMap(caseItem: DiligenceCase): void {
  const next: PowerMapEdge[] = [];
  const has = new Set<string>();

  for (const entity of caseItem.entities) {
    const role = entity.role.toLowerCase();
    const basis = [`Role: ${entity.role}`];
    const add = (kind: PowerMapEdge['role'], confidence: PowerMapEdge['confidence']) => {
      const key = `${kind}:${entity.id}`;
      if (has.has(key)) return;
      has.add(key);
      next.push({
        id: `pow_${kind}_${entity.id}`,
        role: kind,
        subjectEntityId: entity.id,
        targetEntityId: null,
        basis,
        confidence,
      });
    };

    if (role.includes('owner') || role.includes('shareholder') || role.includes('investor')) {
      add('owner', role.includes('majority') ? 'high' : 'medium');
    }
    if (role.includes('lender') || role.includes('funder') || role.includes('investor')) {
      add('funder', role.includes('lead') ? 'high' : 'medium');
    }
    if (role.includes('advisor') || role.includes('board') || role.includes('partner')) {
      add('influencer', 'medium');
    }
    if (role.includes('ceo') || role.includes('director') || role.includes('controller')) {
      add('controller', role.includes('ceo') ? 'high' : 'medium');
    }
  }

  caseItem.powerMap = next;
}

function recomputeRecursivePowerMap(caseItem: DiligenceCase): void {
  const settings = caseItem.relationshipGraph.settings ?? DEFAULT_RECURSION_SETTINGS;
  const { nodes: rawNodes, edges, targetEntityId } = buildRelationshipGraph(caseItem);
  const expansion = runRecursiveExpansion(rawNodes, edges, targetEntityId, settings);
  const scoredNodes = scoreNodes(expansion.nodes, edges, expansion.followedEdgeIds);
  const summary = buildPowerMapSummary(caseItem, scoredNodes, edges, targetEntityId, expansion.parentChain);
  caseItem.relationshipGraph = {
    nodes: scoredNodes,
    edges,
    expansions: expansion.expansions,
    settings,
    generatedAt: now(),
  };
  caseItem.recursivePowerMapSummary = summary;
  caseItem.onePageProfileReport = buildOnePageProfile(caseItem);
}

function recalcCaseConfidence(caseItem: DiligenceCase): void {
  const laneConfidence = { ...caseItem.confidenceRatings.byLane };

  for (const lane of WORKER_LANES) {
    const laneThreads = caseItem.threads.filter((thread) => thread.lane === lane);
    const laneHypothesis = caseItem.hypotheses.filter((hypothesis) => hypothesis.lane === lane);
    const laneEvidence = caseItem.evidenceLog.filter((evidence) => evidence.lane === lane);
    const weakensCount = laneHypothesis.reduce((count, hypothesis) => count + hypothesis.weakens.length, 0);

    if (laneHypothesis.some((item) => item.confidence === 'very_high') || laneThreads.some((item) => item.confidence === 'very_high')) {
      laneConfidence[lane] = 'very_high';
    } else if (laneHypothesis.some((item) => item.confidence === 'high') || laneThreads.some((item) => item.confidence === 'high')) {
      laneConfidence[lane] = 'high';
    } else if (laneEvidence.length > 0 || laneThreads.length > 0 || laneHypothesis.length > 0) {
      laneConfidence[lane] = 'medium';
    } else {
      laneConfidence[lane] = 'low';
    }

    if (weakensCount > 0) {
      laneConfidence[lane] = fromWeight(Math.max(0, confidenceWeight(laneConfidence[lane]) - 1));
    }
  }

  const laneValues = Object.values(laneConfidence);
  if (laneValues.includes('very_low')) {
    caseItem.confidenceRatings.overall = 'very_low';
  } else if (laneValues.includes('low')) {
    caseItem.confidenceRatings.overall = 'low';
  } else if (laneValues.includes('medium')) {
    caseItem.confidenceRatings.overall = 'medium';
  } else if (laneValues.includes('high')) {
    caseItem.confidenceRatings.overall = 'high';
  } else {
    caseItem.confidenceRatings.overall = 'very_high';
  }

  caseItem.confidenceRatings.byLane = laneConfidence;
}

function coverageFromSignals(
  key: RequiredSectionKey,
  score: number,
  lane: WorkerLane | 'case_manager',
  notes: string,
  existing?: SectionCoverage,
): SectionCoverage {
  let status: SectionStatus = 'missing';
  if (score <= 0) status = 'missing';
  if (score >= 1) status = 'weak';
  if (score >= 3) status = 'moderate';
  if (score >= 6) status = 'strong';

  return {
    key,
    name: SECTION_NAME[key],
    status,
    confidence: confidenceFromSignals(score),
    notes,
    unresolvedReason: existing?.unresolvedReason ?? '',
    lastUpdatedAt: now(),
    lastWorkerType: lane,
  };
}

function deriveSectionCoverage(caseItem: DiligenceCase): SectionCoverage[] {
  const existingByKey = Object.fromEntries(caseItem.sectionCoverage.map((item) => [item.key, item])) as Record<
    RequiredSectionKey,
    SectionCoverage | undefined
  >;

  const directEvidence = (lane: WorkerLane) =>
    caseItem.evidenceLog.filter((evidence) => evidence.lane === lane && evidence.kind === 'direct').length;
  const evidence = (lane: WorkerLane) => caseItem.evidenceLog.filter((entry) => entry.lane === lane).length;
  const hypotheses = (lane: WorkerLane) => caseItem.hypotheses.filter((item) => item.lane === lane).length;
  const resolvedThreads = (lane: WorkerLane) =>
    caseItem.threads.filter((thread) => thread.lane === lane && TERMINAL_THREAD_STATUSES.has(thread.status)).length;
  const openThreads = (lane: WorkerLane) =>
    caseItem.threads.filter((thread) => thread.lane === lane && !TERMINAL_THREAD_STATUSES.has(thread.status)).length;

  const coverage: SectionCoverage[] = [];

  const baselineScore =
    directEvidence('baseline') + evidence('baseline') + (caseItem.entities.length > 0 ? 1 : 0) + (caseItem.sources.length > 0 ? 1 : 0);
  coverage.push(
    coverageFromSignals(
      'baseline_profile',
      baselineScore,
      'baseline',
      'Identity and baseline profile confidence based on baseline lane evidence and foundational entity/source records.',
      existingByKey.baseline_profile,
    ),
  );

  const legalScore =
    caseItem.entities.length + caseItem.entityResolutionLinks.length + caseItem.sources.filter((item) => item.sourceType === 'registry').length;
  coverage.push(
    coverageFromSignals(
      'legal_entity_structure',
      legalScore,
      'baseline',
      'Legal/entity structure confidence based on entities, links, and registry sources.',
      existingByKey.legal_entity_structure,
    ),
  );

  const governanceScore =
    evidence('ownership_governance') +
    hypotheses('ownership_governance') +
    caseItem.powerMap.length +
    caseItem.relationshipGraph.edges.filter((edge) => edge.relationshipType === 'owns' || edge.relationshipType === 'sits_on_board_of').length;
  coverage.push(
    coverageFromSignals(
      'ownership_governance_power_map',
      governanceScore,
      'ownership_governance',
      'Governance/power confidence based on governance lane evidence plus computed power-map edges.',
      existingByKey.ownership_governance_power_map,
    ),
  );

  const fundingScore =
    directEvidence('funding_financial') * 2 +
    evidence('funding_financial') +
    hypotheses('funding_financial') +
    resolvedThreads('funding_financial') -
    openThreads('funding_financial');
  coverage.push(
    coverageFromSignals(
      'funding_financial_signals',
      Math.max(0, fundingScore),
      'funding_financial',
      'Funding confidence weights direct evidence and resolved funding anomalies.',
      existingByKey.funding_financial_signals,
    ),
  );

  const affiliationScore =
    evidence('network_relationships') +
    hypotheses('network_relationships') +
    caseItem.entityResolutionLinks.length +
    caseItem.powerMap.length +
    caseItem.relationshipGraph.edges.length;
  coverage.push(
    coverageFromSignals(
      'affiliations_coalitions_partners',
      affiliationScore,
      'network_relationships',
      'Affiliation confidence based on relationship lane evidence and entity linkage signals.',
      existingByKey.affiliations_coalitions_partners,
    ),
  );

  const politicalSources = caseItem.sources.filter(
    (item) => item.title.toLowerCase().includes('lobby') || item.title.toLowerCase().includes('politic') || item.sourceType === 'news',
  ).length;
  const politicalExisting = existingByKey.political_lobbying_signals;
  if (politicalSources === 0 && politicalExisting?.unresolvedReason.toLowerCase().includes('not relevant')) {
    coverage.push({
      key: 'political_lobbying_signals',
      name: SECTION_NAME.political_lobbying_signals,
      status: 'not_applicable',
      confidence: 'medium',
      notes: 'Political/lobbying section marked not applicable based on documented relevance decision.',
      unresolvedReason: politicalExisting.unresolvedReason,
      lastUpdatedAt: now(),
      lastWorkerType: 'case_manager',
    });
  } else {
    coverage.push(
      coverageFromSignals(
        'political_lobbying_signals',
        politicalSources,
        'network_relationships',
        'Political/lobbying confidence based on explicit source coverage or documented non-applicability.',
        politicalExisting,
      ),
    );
  }

  const operationsScore = directEvidence('operations_reality') * 2 + evidence('operations_reality') + hypotheses('operations_reality');
  coverage.push(
    coverageFromSignals(
      'operations_reality',
      operationsScore,
      'operations_reality',
      'Operations confidence based on reality-check evidence and operations hypotheses.',
      existingByKey.operations_reality,
    ),
  );

  const litigationScore =
    directEvidence('litigation_reputation') * 2 +
    evidence('litigation_reputation') +
    hypotheses('litigation_reputation') +
    resolvedThreads('litigation_reputation') -
    openThreads('litigation_reputation');
  coverage.push(
    coverageFromSignals(
      'litigation_reputation',
      Math.max(0, litigationScore),
      'litigation_reputation',
      'Litigation confidence based on direct court/regulatory signals and thread resolution.',
      existingByKey.litigation_reputation,
    ),
  );

  const anomalyScore = caseItem.threads.length + resolvedThreads('thread_worker') - openThreads('thread_worker');
  coverage.push(
    coverageFromSignals(
      'anomaly_threads',
      Math.max(0, anomalyScore),
      'thread_worker',
      'Anomaly-thread confidence based on thread volume and resolution progress.',
      existingByKey.anomaly_threads,
    ),
  );

  const contradictionScore =
    caseItem.hypotheses.reduce((total, hypothesis) => total + hypothesis.contradictions.length + hypothesis.contradictionEvidenceIds.length, 0) +
    evidence('verification') +
    hypotheses('verification');
  coverage.push(
    coverageFromSignals(
      'contradiction_testing',
      contradictionScore,
      'verification',
      'Contradiction testing confidence based on explicit contradiction tracking and verification-lane evidence.',
      existingByKey.contradiction_testing,
    ),
  );

  const finalRecommendationScore =
    caseItem.finalAssessment.rationale.trim().length > 0 ? 4 + caseItem.finalAssessment.controls.length : 0;
  coverage.push(
    coverageFromSignals(
      'final_recommendation',
      finalRecommendationScore,
      'case_manager',
      'Final recommendation confidence based on rationale completeness and controls articulation.',
      existingByKey.final_recommendation,
    ),
  );

  const unresolvedCount =
    caseItem.hypotheses.reduce((total, item) => total + item.unresolvedGaps.length, 0) +
    caseItem.threads.filter(isThreadOpen).length +
    caseItem.finalAssessment.openRisks.length;
  coverage.push(
    coverageFromSignals(
      'unresolved_questions_known_unknowns',
      unresolvedCount > 0 ? 3 : 0,
      'case_manager',
      'Unresolved question section is considered covered when known unknowns and open threads are explicitly captured.',
      existingByKey.unresolved_questions_known_unknowns,
    ),
  );

  return coverage;
}

function computeCoverageGaps(caseItem: DiligenceCase): CoverageGap[] {
  const required = caseItem.completionDefinition.requiredSections;
  const existingBySection = Object.fromEntries(caseItem.coverageGaps.map((gap) => [gap.section, gap])) as Record<
    RequiredSectionKey,
    CoverageGap | undefined
  >;

  const next: CoverageGap[] = [];
  for (const section of required) {
    const coverage = caseItem.sectionCoverage.find((item) => item.key === section);
    if (!coverage) continue;
    if (coverage.status === 'not_applicable') continue;

    const belowThreshold = statusWeight(coverage.status) < statusWeight(caseItem.coverageThreshold);
    if (!belowThreshold) continue;

    const rule = SECTION_FOLLOWUP[section];
    const existing = existingBySection[section];
    next.push({
      id: existing?.id ?? id('gap'),
      section,
      reason: `Section is ${coverage.status} (${coverage.confidence}) and below ${caseItem.coverageThreshold}.`,
      recommendedFollowup: rule.action,
      recommendedLane: SECTION_PRIMARY_LANE[section],
      priority: rule.priority,
      resolved: false,
      createdAt: existing?.createdAt ?? now(),
      resolvedAt: null,
    });
  }

  return next;
}

function computeFollowupRecommendations(caseItem: DiligenceCase): FollowupRecommendation[] {
  const existingBySection = Object.fromEntries(caseItem.followupRecommendations.map((item) => [item.section, item])) as Record<
    RequiredSectionKey,
    FollowupRecommendation | undefined
  >;
  return caseItem.coverageGaps.map((gap) => {
    const existing = existingBySection[gap.section];
    return {
      id: existing?.id ?? id('followup'),
      section: gap.section,
      lane: gap.recommendedLane,
      reason: gap.reason,
      recommendedAction: gap.recommendedFollowup,
      priority: gap.priority,
      createdAt: existing?.createdAt ?? now(),
      status: existing?.status === 'dismissed' ? 'dismissed' : 'pending',
    };
  });
}

function runVerificationGate(caseItem: DiligenceCase): void {
  const weakSections = caseItem.completionDefinition.requiredSections.filter((section) => {
    const coverage = caseItem.sectionCoverage.find((item) => item.key === section);
    if (!coverage) return true;
    if (coverage.status === 'not_applicable') return false;
    return statusWeight(coverage.status) < statusWeight(caseItem.coverageThreshold);
  });

  const unresolvedContradictions = caseItem.hypotheses
    .filter((item) => item.contradictions.length > item.contradictionEvidenceIds.length)
    .map((item) => `${item.title}: unresolved contradiction evidence.`);

  const inferenceHeavyClaims = caseItem.hypotheses
    .filter((item) => item.supportEvidenceIds.length === 0 || item.confidence === 'low' || item.confidence === 'very_low')
    .map((item) => `${item.title}: relies on limited direct support evidence.`);

  const skepticalChallenges = [
    ...weakSections.map((section) => `Coverage is weak for ${SECTION_NAME[section]}.`),
    ...unresolvedContradictions.slice(0, 4).map((item) => `Skeptical reviewer challenge: ${item}`),
    ...inferenceHeavyClaims.slice(0, 4).map((item) => `Inference-heavy claim challenge: ${item}`),
  ];

  const passed = weakSections.length === 0 && unresolvedContradictions.length === 0;
  caseItem.verificationGate = {
    status: passed ? 'passed' : 'needs_followup',
    summary: passed
      ? 'Verification gate passed. Required sections meet threshold and contradiction review is acceptable.'
      : 'Verification gate failed. Follow-up required for weak sections or unresolved contradictions.',
    skepticalChallenges,
    unresolvedContradictions,
    inferenceHeavyClaims,
    weakSections,
    lastRunAt: now(),
  };
}

function ensureAutoFollowupThreads(caseItem: DiligenceCase): void {
  if (caseItem.reportType !== 'full' || !caseItem.autoFollowupAllowed) return;
  for (const recommendation of caseItem.followupRecommendations) {
    if (recommendation.status === 'dismissed') continue;
    const marker = `[AUTO-FOLLOWUP:${recommendation.section}]`;
    const exists = caseItem.threads.some(
      (thread) => thread.lane === recommendation.lane && thread.title.includes(marker) && !TERMINAL_THREAD_STATUSES.has(thread.status),
    );
    if (exists) continue;

    const stamp = now();
    caseItem.threads.push({
      id: id('thread'),
      parentThreadId: null,
      childThreadIds: [],
      lane: recommendation.lane,
      title: `${marker} ${SECTION_NAME[recommendation.section]}`,
      anomaly: `Coverage gap detected: ${recommendation.reason}`,
      status: 'open',
      nextAction: recommendation.recommendedAction,
      resolution: '',
      confidence: 'low',
      createdAt: stamp,
      updatedAt: stamp,
      resolvedAt: null,
    });
    recommendation.status = 'accepted';
  }
}

function recomputeReadiness(caseItem: DiligenceCase): void {
  if (caseItem.reportType !== 'full') {
    caseItem.readyForFinalization = 'ready';
    return;
  }

  if (caseItem.coverageGaps.length > 0) {
    caseItem.readyForFinalization = 'pending_followup';
    return;
  }

  if (caseItem.verificationRequired && caseItem.verificationGate.status !== 'passed') {
    caseItem.readyForFinalization = 'pending_verification';
    return;
  }

  caseItem.readyForFinalization = 'ready';
}

function generateFinalReportOutput(caseItem: DiligenceCase): void {
  const wellSupportedFindings = caseItem.hypotheses
    .filter((item) => (item.confidence === 'high' || item.confidence === 'very_high') && item.supportEvidenceIds.length > 0)
    .map((item) => item.statement);

  const likelyButNotProven = caseItem.hypotheses
    .filter((item) => item.confidence === 'medium' || item.confidence === 'low')
    .map((item) => item.statement);

  const unresolvedQuestions = [
    ...caseItem.hypotheses.flatMap((item) => item.unresolvedGaps.map((gap) => `${item.title}: ${gap}`)),
    ...caseItem.threads.filter(isThreadOpen).map((thread) => `${thread.title}: ${thread.nextAction || 'follow-up needed'}`),
    ...caseItem.coverageGaps.map((gap) => `${SECTION_NAME[gap.section]}: ${gap.reason}`),
    ...caseItem.recursivePowerMapSummary.followupCandidates.slice(0, 5).map((item) => `${item.name}: ${item.reason}`),
  ];

  caseItem.finalReportOutput = {
    wellSupportedFindings: Array.from(
      new Set([
        ...wellSupportedFindings,
        ...caseItem.recursivePowerMapSummary.narrative,
        ...caseItem.recursivePowerMapSummary.meaningfulChains.slice(0, 3).map((item) => `Chain: ${item.chainText}`),
      ]),
    ),
    likelyButNotProven: Array.from(new Set(likelyButNotProven)),
    unresolvedQuestions: Array.from(new Set(unresolvedQuestions)),
    confidenceBySection: caseItem.sectionCoverage.map((section) => ({
      section: section.key,
      status: section.status,
      confidence: section.confidence,
    })),
    generatedAt: now(),
  };
}

function recomputeAutonomy(caseItem: DiligenceCase, options?: { runAutoFollowup?: boolean }): void {
  caseItem.sectionCoverage = deriveSectionCoverage(caseItem);
  caseItem.coverageGaps = computeCoverageGaps(caseItem);
  caseItem.followupRecommendations = computeFollowupRecommendations(caseItem);

  if (options?.runAutoFollowup) {
    ensureAutoFollowupThreads(caseItem);
    caseItem.sectionCoverage = deriveSectionCoverage(caseItem);
    caseItem.coverageGaps = computeCoverageGaps(caseItem);
    caseItem.followupRecommendations = computeFollowupRecommendations(caseItem);
  }

  recomputeReadiness(caseItem);
}

function createNewCase(name: string, objective: string, target: DiligenceCase['target']): DiligenceCase {
  const stamp = now();
  return {
    id: id('case'),
    name,
    objective,
    target,
    entities: [],
    entityResolutionLinks: [],
    sources: [],
    threads: [],
    evidenceLog: [],
    hypotheses: [],
    watchlist: [],
    powerMap: [],
    relationshipGraph: {
      nodes: [],
      edges: [],
      expansions: [],
      settings: { ...DEFAULT_RECURSION_SETTINGS },
      generatedAt: null,
    },
    recursivePowerMapSummary: {
      likelyOwners: [],
      likelyFunders: [],
      likelyInfluencers: [],
      likelyControllers: [],
      recurringOrganizations: [],
      recurringPeople: [],
      meaningfulChains: [],
      followupCandidates: [],
      narrative: [],
      generatedAt: null,
    },
    onePageProfileReport: {
      targetOverview: '',
      keyEntities: [],
      keyPeople: [],
      fundingInfluenceSummary: [],
      majorAffiliations: [],
      topThreads: [],
      powerMapFindings: [],
      confidenceGaps: [],
      recommendationRiskSummary: '',
      generatedAt: null,
    },
    confidenceRatings: {
      overall: 'low',
      byLane: {
        baseline: 'low',
        ownership_governance: 'low',
        funding_financial: 'low',
        network_relationships: 'low',
        operations_reality: 'low',
        litigation_reputation: 'low',
        thread_worker: 'low',
        verification: 'low',
      },
    },
    finalAssessment: {
      recommendation: 'proceed_with_caution',
      rationale: '',
      controls: [],
      openRisks: [],
      updatedAt: stamp,
    },
    reportType: 'baseline',
    completionDefinition: {
      requiredSections: [...REQUIRED_SECTION_KEYS],
      minimumStatusForCompletion: 'moderate',
    },
    autoFollowupAllowed: true,
    verificationRequired: true,
    coverageThreshold: 'moderate',
    readyForFinalization: 'not_ready',
    sectionCoverage: [],
    coverageGaps: [],
    followupRecommendations: [],
    verificationGate: {
      status: 'not_started',
      summary: '',
      skepticalChallenges: [],
      unresolvedContradictions: [],
      inferenceHeavyClaims: [],
      weakSections: [],
      lastRunAt: null,
    },
    finalReportOutput: {
      wellSupportedFindings: [],
      likelyButNotProven: [],
      unresolvedQuestions: [],
      confidenceBySection: [],
      generatedAt: null,
    },
    createdAt: stamp,
    updatedAt: stamp,
  };
}

function recalcAfterMutation(caseItem: DiligenceCase, options?: { runAutoFollowup?: boolean }): void {
  refreshPowerMap(caseItem);
  recomputeRecursivePowerMap(caseItem);
  recalcCaseConfidence(caseItem);
  recomputeAutonomy(caseItem, options);
}

export function runAction(store: DiligenceStore, action: ActionRequest): DiligenceStore {
  if (action.type === 'create_case') {
    const nextCase = createNewCase(action.payload.name, action.payload.objective, action.payload.target);
    recalcAfterMutation(nextCase);
    store.cases.unshift(nextCase);
    return store;
  }

  if (action.type === 'set_report_type') {
    const caseItem = requireCase(store, action.payload.caseId);
    caseItem.reportType = action.payload.reportType;
    caseItem.verificationRequired = action.payload.reportType === 'full';
    caseItem.autoFollowupAllowed = action.payload.reportType === 'full';
    caseItem.coverageThreshold = 'moderate';
    touch(caseItem);
    recalcAfterMutation(caseItem, { runAutoFollowup: action.payload.reportType === 'full' });
    return store;
  }

  if (action.type === 'run_auto_followup') {
    const caseItem = requireCase(store, action.payload.caseId);
    recomputeAutonomy(caseItem, { runAutoFollowup: true });
    touch(caseItem);
    return store;
  }

  if (action.type === 'run_verification_gate') {
    const caseItem = requireCase(store, action.payload.caseId);
    recomputeAutonomy(caseItem);
    runVerificationGate(caseItem);
    recomputeReadiness(caseItem);
    touch(caseItem);
    return store;
  }

  if (action.type === 'finalize_report') {
    const caseItem = requireCase(store, action.payload.caseId);
    recomputeAutonomy(caseItem);
    if (caseItem.reportType === 'full') {
      if (caseItem.verificationRequired && caseItem.verificationGate.status !== 'passed') {
        throw new Error('Full report finalization blocked: verification gate has not passed.');
      }
      if (caseItem.readyForFinalization !== 'ready') {
        throw new Error('Full report finalization blocked: required section coverage is incomplete.');
      }
    }
    generateFinalReportOutput(caseItem);
    touch(caseItem);
    return store;
  }

  if (action.type === 'add_entity') {
    const caseItem = requireCase(store, action.payload.caseId);
    const next: Entity = {
      id: id('entity'),
      name: action.payload.name,
      type: action.payload.entityType,
      role: action.payload.role,
      notes: action.payload.notes,
      aliases: action.payload.aliases ?? [],
      relatedEntityIds: action.payload.relatedEntityIds ?? [],
      addresses: action.payload.addresses ?? [],
      domains: action.payload.domains ?? [],
    };
    caseItem.entities.push(next);
    caseItem.entityResolutionLinks = [
      ...caseItem.entityResolutionLinks.filter((item) => !item.id.startsWith('auto_dup_')),
      ...computeDuplicateLinks(caseItem),
    ];
    refreshPowerMap(caseItem);
    touch(caseItem);
    recalcAfterMutation(caseItem, { runAutoFollowup: caseItem.reportType === 'full' && caseItem.autoFollowupAllowed });
    return store;
  }

  if (action.type === 'upsert_entity_resolution_link') {
    const caseItem = requireCase(store, action.payload.caseId);
    requireEntity(caseItem, action.payload.leftEntityId);
    requireEntity(caseItem, action.payload.rightEntityId);

    if (!action.payload.linkId) {
      caseItem.entityResolutionLinks.push({
        id: id('link'),
        leftEntityId: action.payload.leftEntityId,
        rightEntityId: action.payload.rightEntityId,
        linkType: action.payload.linkType,
        confidence: action.payload.confidence,
        notes: action.payload.notes,
      });
    } else {
      const existing = caseItem.entityResolutionLinks.find((item) => item.id === action.payload.linkId);
      if (!existing) {
        throw new Error(`Resolution link not found: ${action.payload.linkId}`);
      }
      existing.leftEntityId = action.payload.leftEntityId;
      existing.rightEntityId = action.payload.rightEntityId;
      existing.linkType = action.payload.linkType;
      existing.confidence = action.payload.confidence;
      existing.notes = action.payload.notes;
    }

    refreshPowerMap(caseItem);
    touch(caseItem);
    recalcAfterMutation(caseItem, { runAutoFollowup: caseItem.reportType === 'full' && caseItem.autoFollowupAllowed });
    return store;
  }

  if (action.type === 'register_source') {
    const caseItem = requireCase(store, action.payload.caseId);
    const stamp = now();

    if (!action.payload.sourceId) {
      caseItem.sources.push({
        id: id('source'),
        title: action.payload.title,
        sourceType: action.payload.sourceType,
        citation: action.payload.citation,
        sourceDate: action.payload.sourceDate,
        reliability: action.payload.reliability,
        freshness: action.payload.freshness,
        defaultKind: action.payload.defaultKind,
        notes: action.payload.notes,
        createdAt: stamp,
        updatedAt: stamp,
      });
    } else {
      const existing = caseItem.sources.find((item) => item.id === action.payload.sourceId);
      if (!existing) {
        throw new Error(`Source not found: ${action.payload.sourceId}`);
      }
      existing.title = action.payload.title;
      existing.sourceType = action.payload.sourceType;
      existing.citation = action.payload.citation;
      existing.sourceDate = action.payload.sourceDate;
      existing.reliability = action.payload.reliability;
      existing.freshness = action.payload.freshness;
      existing.defaultKind = action.payload.defaultKind;
      existing.notes = action.payload.notes;
      existing.updatedAt = stamp;
    }

    touch(caseItem);
    recalcAfterMutation(caseItem, { runAutoFollowup: caseItem.reportType === 'full' && caseItem.autoFollowupAllowed });
    return store;
  }

  if (action.type === 'anomaly_to_thread') {
    const caseItem = requireCase(store, action.payload.caseId);
    const stamp = now();

    if (!action.payload.anomaly.trim()) {
      throw new Error('Anomaly is required to open a thread');
    }

    if (!action.payload.nextAction.trim()) {
      throw new Error('Next action is required when opening a thread');
    }

    const thread: Thread = {
      id: id('thread'),
      parentThreadId: action.payload.parentThreadId ?? null,
      childThreadIds: [],
      lane: action.payload.lane,
      title: action.payload.title,
      anomaly: action.payload.anomaly,
      status: 'open',
      nextAction: action.payload.nextAction,
      resolution: '',
      confidence: 'low',
      createdAt: stamp,
      updatedAt: stamp,
      resolvedAt: null,
    };

    if (thread.parentThreadId) {
      const parent = requireThread(caseItem, thread.parentThreadId);
      parent.childThreadIds.push(thread.id);
      parent.updatedAt = stamp;
    }

    caseItem.threads.push(thread);
    touch(caseItem);
    recalcAfterMutation(caseItem, { runAutoFollowup: caseItem.reportType === 'full' && caseItem.autoFollowupAllowed });
    return store;
  }

  if (action.type === 'update_thread') {
    const caseItem = requireCase(store, action.payload.caseId);
    const thread = requireThread(caseItem, action.payload.threadId);
    assertThreadUpdateValidity(action.payload.status, action.payload.nextAction, action.payload.resolution);

    thread.status = action.payload.status;
    thread.nextAction = action.payload.nextAction;
    thread.resolution = action.payload.resolution;
    thread.confidence = action.payload.confidence;
    thread.updatedAt = now();
    thread.resolvedAt = TERMINAL_THREAD_STATUSES.has(thread.status) ? thread.updatedAt : null;

    touch(caseItem);
    recalcAfterMutation(caseItem, { runAutoFollowup: caseItem.reportType === 'full' && caseItem.autoFollowupAllowed });
    return store;
  }

  if (action.type === 'log_evidence') {
    const caseItem = requireCase(store, action.payload.caseId);
    const stamp = now();
    const source = requireSource(caseItem, action.payload.sourceId);

    if (action.payload.threadId) {
      requireThread(caseItem, action.payload.threadId);
    }

    caseItem.evidenceLog.push({
      id: id('evidence'),
      lane: action.payload.lane,
      threadId: action.payload.threadId ?? null,
      sourceId: action.payload.sourceId,
      source: source.title,
      sourceDate: source.sourceDate,
      confidence: action.payload.confidence,
      kind: action.payload.kind,
      notes: action.payload.notes,
      createdAt: stamp,
    });

    touch(caseItem);
    recalcAfterMutation(caseItem, { runAutoFollowup: caseItem.reportType === 'full' && caseItem.autoFollowupAllowed });
    return store;
  }

  if (action.type === 'upsert_hypothesis') {
    const caseItem = requireCase(store, action.payload.caseId);
    const stamp = now();

    if (!action.payload.title.trim() || !action.payload.statement.trim()) {
      throw new Error('Hypothesis title and statement are required');
    }

    const supportEvidenceIds = action.payload.supportEvidenceIds ?? [];
    const contradictionEvidenceIds = action.payload.contradictionEvidenceIds ?? [];
    const weakeningEvidenceIds = action.payload.weakeningEvidenceIds ?? [];

    for (const evidenceId of [...supportEvidenceIds, ...contradictionEvidenceIds, ...weakeningEvidenceIds]) {
      const found = caseItem.evidenceLog.find((item) => item.id === evidenceId);
      if (!found) {
        throw new Error(`Evidence not found: ${evidenceId}`);
      }
    }

    if (!action.payload.hypothesisId) {
      const next: Hypothesis = {
        id: id('hypothesis'),
        lane: action.payload.lane,
        title: action.payload.title,
        statement: action.payload.statement,
        supportFor: action.payload.supportFor,
        supportEvidenceIds,
        contradictions: action.payload.contradictions,
        contradictionEvidenceIds,
        weakens: action.payload.weakens ?? [],
        weakeningEvidenceIds,
        unresolvedGaps: action.payload.unresolvedGaps,
        confidence: action.payload.confidence,
        updatedAt: stamp,
      };
      caseItem.hypotheses.push(next);
    } else {
      const existing = caseItem.hypotheses.find((item) => item.id === action.payload.hypothesisId);
      if (!existing) {
        throw new Error(`Hypothesis not found: ${action.payload.hypothesisId}`);
      }
      existing.lane = action.payload.lane;
      existing.title = action.payload.title;
      existing.statement = action.payload.statement;
      existing.supportFor = action.payload.supportFor;
      existing.supportEvidenceIds = supportEvidenceIds;
      existing.contradictions = action.payload.contradictions;
      existing.contradictionEvidenceIds = contradictionEvidenceIds;
      existing.weakens = action.payload.weakens ?? [];
      existing.weakeningEvidenceIds = weakeningEvidenceIds;
      existing.unresolvedGaps = action.payload.unresolvedGaps;
      existing.confidence = action.payload.confidence;
      existing.updatedAt = stamp;
    }

    touch(caseItem);
    recalcAfterMutation(caseItem, { runAutoFollowup: caseItem.reportType === 'full' && caseItem.autoFollowupAllowed });
    return store;
  }

  if (action.type === 'upsert_watchlist_item') {
    const caseItem = requireCase(store, action.payload.caseId);
    const stamp = now();

    if (!action.payload.watchlistId) {
      const next: WatchlistItem = {
        id: id('watch'),
        targetType: action.payload.targetType,
        targetId: action.payload.targetId ?? null,
        label: action.payload.label,
        status: action.payload.status,
        priority: action.payload.priority,
        triggerNote: action.payload.triggerNote,
        lastCheckedAt: action.payload.lastCheckedAt ?? null,
        nextCheckAt: action.payload.nextCheckAt ?? null,
        notes: action.payload.notes,
        createdAt: stamp,
        updatedAt: stamp,
      };
      caseItem.watchlist.push(next);
    } else {
      const existing = caseItem.watchlist.find((item) => item.id === action.payload.watchlistId);
      if (!existing) {
        throw new Error(`Watchlist item not found: ${action.payload.watchlistId}`);
      }
      existing.targetType = action.payload.targetType;
      existing.targetId = action.payload.targetId ?? null;
      existing.label = action.payload.label;
      existing.status = action.payload.status;
      existing.priority = action.payload.priority;
      existing.triggerNote = action.payload.triggerNote;
      existing.lastCheckedAt = action.payload.lastCheckedAt ?? null;
      existing.nextCheckAt = action.payload.nextCheckAt ?? null;
      existing.notes = action.payload.notes;
      existing.updatedAt = stamp;
    }

    touch(caseItem);
    recalcAfterMutation(caseItem);
    return store;
  }

  if (action.type === 'set_assessment') {
    const caseItem = requireCase(store, action.payload.caseId);

    if (!RECOMMENDATIONS.includes(action.payload.recommendation)) {
      throw new Error(`Invalid recommendation: ${action.payload.recommendation}`);
    }

    caseItem.finalAssessment = {
      recommendation: action.payload.recommendation,
      rationale: action.payload.rationale,
      controls: action.payload.controls,
      openRisks: action.payload.openRisks,
      updatedAt: now(),
    };

    touch(caseItem);
    recalcAfterMutation(caseItem, { runAutoFollowup: caseItem.reportType === 'full' && caseItem.autoFollowupAllowed });
    return store;
  }

  throw new Error('Unsupported action type');
}
