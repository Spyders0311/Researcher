export const WORKER_LANES = [
  'baseline',
  'ownership_governance',
  'funding_financial',
  'network_relationships',
  'operations_reality',
  'litigation_reputation',
  'thread_worker',
  'verification',
] as const;

export type WorkerLane = (typeof WORKER_LANES)[number];

export const THREAD_STATUSES = [
  'open',
  'active',
  'blocked',
  'confirmed',
  'disproven',
  'exhausted',
  'folded',
  'deprioritized',
] as const;

export type ThreadStatus = (typeof THREAD_STATUSES)[number];

export const RECOMMENDATIONS = [
  'safe_to_proceed',
  'proceed_with_caution',
  'proceed_only_with_controls',
  'do_not_proceed',
] as const;

export type FinalRecommendation = (typeof RECOMMENDATIONS)[number];

export const REPORT_TYPES = ['baseline', 'targeted', 'full'] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

export const SECTION_STATUSES = ['missing', 'weak', 'moderate', 'strong', 'not_applicable'] as const;
export type SectionStatus = (typeof SECTION_STATUSES)[number];

export const FINALIZATION_READINESS = ['not_ready', 'pending_followup', 'pending_verification', 'ready'] as const;
export type FinalizationReadiness = (typeof FINALIZATION_READINESS)[number];

export const VERIFICATION_STATUSES = ['not_started', 'needs_followup', 'passed'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const REQUIRED_SECTION_KEYS = [
  'baseline_profile',
  'legal_entity_structure',
  'ownership_governance_power_map',
  'funding_financial_signals',
  'affiliations_coalitions_partners',
  'political_lobbying_signals',
  'operations_reality',
  'litigation_reputation',
  'anomaly_threads',
  'contradiction_testing',
  'final_recommendation',
  'unresolved_questions_known_unknowns',
] as const;

export type RequiredSectionKey = (typeof REQUIRED_SECTION_KEYS)[number];

export type FollowupPriority = 'high' | 'medium' | 'low';

export type ConfidenceLevel = 'very_low' | 'low' | 'medium' | 'high' | 'very_high';

export type EvidenceKind = 'direct' | 'inferred';

export type TargetType = 'company' | 'person' | 'organization' | 'other';

export type Target = {
  type: TargetType;
  name: string;
};

export type Entity = {
  id: string;
  name: string;
  type: 'person' | 'company' | 'organization' | 'asset' | 'location' | 'other';
  role: string;
  notes: string;
  aliases: string[];
  relatedEntityIds: string[];
  addresses: string[];
  domains: string[];
};

export type ResolutionLinkType = 'related_entity' | 'shares_address' | 'shares_domain' | 'possible_duplicate';

export type EntityResolutionLink = {
  id: string;
  leftEntityId: string;
  rightEntityId: string;
  linkType: ResolutionLinkType;
  confidence: ConfidenceLevel;
  notes: string;
};

export type SourceType =
  | 'registry'
  | 'court_record'
  | 'sanctions_list'
  | 'company_disclosure'
  | 'news'
  | 'network_index'
  | 'other';

export type SourceFreshness = 'current' | 'aging' | 'stale' | 'unknown';

export type SourceRecord = {
  id: string;
  title: string;
  sourceType: SourceType;
  citation: string;
  sourceDate: string;
  reliability: ConfidenceLevel;
  freshness: SourceFreshness;
  defaultKind: EvidenceKind;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type Thread = {
  id: string;
  parentThreadId: string | null;
  childThreadIds: string[];
  lane: WorkerLane;
  title: string;
  anomaly: string;
  status: ThreadStatus;
  nextAction: string;
  resolution: string;
  confidence: ConfidenceLevel;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
};

export type EvidenceItem = {
  id: string;
  lane: WorkerLane;
  threadId: string | null;
  sourceId: string;
  source: string;
  sourceDate: string;
  confidence: ConfidenceLevel;
  kind: EvidenceKind;
  notes: string;
  createdAt: string;
};

export type Hypothesis = {
  id: string;
  lane: WorkerLane;
  title: string;
  statement: string;
  supportFor: string[];
  supportEvidenceIds: string[];
  contradictions: string[];
  contradictionEvidenceIds: string[];
  weakens: string[];
  weakeningEvidenceIds: string[];
  unresolvedGaps: string[];
  confidence: ConfidenceLevel;
  updatedAt: string;
};

export type WatchTargetType = 'entity' | 'domain' | 'person' | 'company' | 'case' | 'thread';

export type WatchStatus = 'watching' | 'changed' | 'needs_review' | 'cleared' | 'paused';

export type WatchlistItem = {
  id: string;
  targetType: WatchTargetType;
  targetId: string | null;
  label: string;
  status: WatchStatus;
  priority: ConfidenceLevel;
  triggerNote: string;
  lastCheckedAt: string | null;
  nextCheckAt: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type PowerRole = 'owner' | 'funder' | 'influencer' | 'controller';

export type PowerMapEdge = {
  id: string;
  role: PowerRole;
  subjectEntityId: string;
  targetEntityId: string | null;
  basis: string[];
  confidence: ConfidenceLevel;
};

export const GRAPH_NODE_TYPES = [
  'company',
  'person',
  'fund',
  'organization',
  'ngo',
  'political_entity',
  'government_entity',
  'address',
  'domain',
  'other',
] as const;

export type GraphNodeType = (typeof GRAPH_NODE_TYPES)[number];

export const RELATIONSHIP_TYPES = [
  'owns',
  'funds',
  'employs',
  'advises',
  'sits_on_board_of',
  'donated_to',
  'lobbied_for',
  'partnered_with',
  'affiliated_with',
  'family_relation',
  'former_executive_of',
  'shared_address_with',
  'shared_domain_with',
  'investor_in',
] as const;

export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export type RelationshipGraphNode = {
  id: string;
  type: GraphNodeType;
  name: string;
  aliases: string[];
  depth: number | null;
  priorityScore: number;
  confidence: ConfidenceLevel;
  notes: string;
};

export type RelationshipGraphEdge = {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  relationshipType: RelationshipType;
  confidence: ConfidenceLevel;
  whyItMatters: string;
  sourceIds: string[];
  notes: string;
  influenceWeight: number;
};

export type ExpansionRecord = {
  id: string;
  parentNodeId: string;
  childNodeId: string;
  edgeId: string;
  depth: number;
  reasonFollowed: string;
  followed: boolean;
  deprioritizedReason: string;
};

export type RecursivePowerMapSettings = {
  maxDepth: 1 | 2 | 3;
  minEdgeWeightToFollow: number;
  minConfidenceToFollow: ConfidenceLevel;
  minNodePriorityToFollow: number;
};

export type PowerMapActor = {
  nodeId: string;
  name: string;
  score: number;
  confidence: ConfidenceLevel;
  why: string[];
};

export type MeaningfulRelationshipChain = {
  chainNodeIds: string[];
  chainText: string;
  depth: number;
  score: number;
  supportingEdgeIds: string[];
};

export type PowerMapFollowupCandidate = {
  nodeId: string;
  name: string;
  depth: number;
  priorityScore: number;
  reason: string;
};

export type RecursivePowerMapSummary = {
  likelyOwners: PowerMapActor[];
  likelyFunders: PowerMapActor[];
  likelyInfluencers: PowerMapActor[];
  likelyControllers: PowerMapActor[];
  recurringOrganizations: PowerMapActor[];
  recurringPeople: PowerMapActor[];
  meaningfulChains: MeaningfulRelationshipChain[];
  followupCandidates: PowerMapFollowupCandidate[];
  narrative: string[];
  generatedAt: string | null;
};

export type OnePageProfileReport = {
  targetOverview: string;
  keyEntities: string[];
  keyPeople: string[];
  fundingInfluenceSummary: string[];
  majorAffiliations: string[];
  topThreads: string[];
  powerMapFindings: string[];
  confidenceGaps: string[];
  recommendationRiskSummary: string;
  generatedAt: string | null;
};

export type RelationshipGraph = {
  nodes: RelationshipGraphNode[];
  edges: RelationshipGraphEdge[];
  expansions: ExpansionRecord[];
  settings: RecursivePowerMapSettings;
  generatedAt: string | null;
};

export type SectionCoverage = {
  key: RequiredSectionKey;
  name: string;
  status: SectionStatus;
  confidence: ConfidenceLevel;
  notes: string;
  unresolvedReason: string;
  lastUpdatedAt: string;
  lastWorkerType: WorkerLane | 'case_manager';
};

export type CoverageGap = {
  id: string;
  section: RequiredSectionKey;
  reason: string;
  recommendedFollowup: string;
  recommendedLane: WorkerLane;
  priority: FollowupPriority;
  resolved: boolean;
  createdAt: string;
  resolvedAt: string | null;
};

export type FollowupRecommendation = {
  id: string;
  section: RequiredSectionKey;
  lane: WorkerLane;
  reason: string;
  recommendedAction: string;
  priority: FollowupPriority;
  createdAt: string;
  status: 'pending' | 'accepted' | 'dismissed';
};

export type CaseCompletionDefinition = {
  requiredSections: RequiredSectionKey[];
  minimumStatusForCompletion: 'moderate' | 'strong';
};

export type VerificationGate = {
  status: VerificationStatus;
  summary: string;
  skepticalChallenges: string[];
  unresolvedContradictions: string[];
  inferenceHeavyClaims: string[];
  weakSections: RequiredSectionKey[];
  lastRunAt: string | null;
};

export type FinalReportOutput = {
  wellSupportedFindings: string[];
  likelyButNotProven: string[];
  unresolvedQuestions: string[];
  confidenceBySection: Array<{
    section: RequiredSectionKey;
    status: SectionStatus;
    confidence: ConfidenceLevel;
  }>;
  generatedAt: string | null;
};

export type CaseConfidence = {
  overall: ConfidenceLevel;
  byLane: Record<WorkerLane, ConfidenceLevel>;
};

export type FinalAssessment = {
  recommendation: FinalRecommendation;
  rationale: string;
  controls: string[];
  openRisks: string[];
  updatedAt: string;
};

export type DiligenceCase = {
  id: string;
  name: string;
  objective: string;
  target: Target;
  entities: Entity[];
  entityResolutionLinks: EntityResolutionLink[];
  sources: SourceRecord[];
  threads: Thread[];
  evidenceLog: EvidenceItem[];
  hypotheses: Hypothesis[];
  watchlist: WatchlistItem[];
  powerMap: PowerMapEdge[];
  relationshipGraph: RelationshipGraph;
  recursivePowerMapSummary: RecursivePowerMapSummary;
  onePageProfileReport: OnePageProfileReport;
  confidenceRatings: CaseConfidence;
  finalAssessment: FinalAssessment;
  reportType: ReportType;
  completionDefinition: CaseCompletionDefinition;
  autoFollowupAllowed: boolean;
  verificationRequired: boolean;
  coverageThreshold: 'moderate' | 'strong';
  readyForFinalization: FinalizationReadiness;
  sectionCoverage: SectionCoverage[];
  coverageGaps: CoverageGap[];
  followupRecommendations: FollowupRecommendation[];
  verificationGate: VerificationGate;
  finalReportOutput: FinalReportOutput;
  createdAt: string;
  updatedAt: string;
};

export type DiligenceStore = {
  cases: DiligenceCase[];
};

export type LaneRoutingProfile = {
  lane: WorkerLane;
  purpose: string;
  preferredModelTier: 'cheap' | 'balanced' | 'premium';
  notes: string;
};

export type ActionRequest =
  | {
      type: 'create_case';
      payload: {
        name: string;
        objective: string;
        target: Target;
      };
    }
  | {
      type: 'set_report_type';
      payload: {
        caseId: string;
        reportType: ReportType;
      };
    }
  | {
      type: 'run_auto_followup';
      payload: {
        caseId: string;
      };
    }
  | {
      type: 'run_verification_gate';
      payload: {
        caseId: string;
      };
    }
  | {
      type: 'finalize_report';
      payload: {
        caseId: string;
      };
    }
  | {
      type: 'add_entity';
      payload: {
        caseId: string;
        name: string;
        entityType: Entity['type'];
        role: string;
        notes: string;
        aliases?: string[];
        relatedEntityIds?: string[];
        addresses?: string[];
        domains?: string[];
      };
    }
  | {
      type: 'upsert_entity_resolution_link';
      payload: {
        caseId: string;
        linkId?: string;
        leftEntityId: string;
        rightEntityId: string;
        linkType: ResolutionLinkType;
        confidence: ConfidenceLevel;
        notes: string;
      };
    }
  | {
      type: 'register_source';
      payload: {
        caseId: string;
        sourceId?: string;
        title: string;
        sourceType: SourceType;
        citation: string;
        sourceDate: string;
        reliability: ConfidenceLevel;
        freshness: SourceFreshness;
        defaultKind: EvidenceKind;
        notes: string;
      };
    }
  | {
      type: 'anomaly_to_thread';
      payload: {
        caseId: string;
        lane: WorkerLane;
        title: string;
        anomaly: string;
        parentThreadId?: string;
        nextAction: string;
      };
    }
  | {
      type: 'update_thread';
      payload: {
        caseId: string;
        threadId: string;
        status: ThreadStatus;
        nextAction: string;
        resolution: string;
        confidence: ConfidenceLevel;
      };
    }
  | {
      type: 'log_evidence';
      payload: {
        caseId: string;
        lane: WorkerLane;
        threadId?: string;
        sourceId: string;
        confidence: ConfidenceLevel;
        kind: EvidenceKind;
        notes: string;
      };
    }
  | {
      type: 'upsert_hypothesis';
      payload: {
        caseId: string;
        hypothesisId?: string;
        lane: WorkerLane;
        title: string;
        statement: string;
        supportFor: string[];
        supportEvidenceIds?: string[];
        contradictions: string[];
        contradictionEvidenceIds?: string[];
        weakens?: string[];
        weakeningEvidenceIds?: string[];
        unresolvedGaps: string[];
        confidence: ConfidenceLevel;
      };
    }
  | {
      type: 'upsert_watchlist_item';
      payload: {
        caseId: string;
        watchlistId?: string;
        targetType: WatchTargetType;
        targetId?: string;
        label: string;
        status: WatchStatus;
        priority: ConfidenceLevel;
        triggerNote: string;
        lastCheckedAt?: string;
        nextCheckAt?: string;
        notes: string;
      };
    }
  | {
      type: 'set_assessment';
      payload: {
        caseId: string;
        recommendation: FinalRecommendation;
        rationale: string;
        controls: string[];
        openRisks: string[];
      };
    };
