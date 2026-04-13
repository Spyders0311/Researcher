'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ConfidenceLevel,
  DiligenceCase,
  FINALIZATION_READINESS,
  FinalRecommendation,
  LaneRoutingProfile,
  RECOMMENDATIONS,
  REPORT_TYPES,
  ReportType,
  RequiredSectionKey,
  ResolutionLinkType,
  SectionStatus,
  SourceFreshness,
  SourceType,
  THREAD_STATUSES,
  ThreadStatus,
  WORKER_LANES,
  WatchStatus,
  WatchTargetType,
  WorkerLane,
} from '@/lib/types';

type ApiState = {
  cases: DiligenceCase[];
  laneRoutingProfiles: LaneRoutingProfile[];
};

const CONFIDENCE_LEVELS: ConfidenceLevel[] = ['very_low', 'low', 'medium', 'high', 'very_high'];
const SOURCE_TYPES: SourceType[] = ['registry', 'court_record', 'sanctions_list', 'company_disclosure', 'news', 'network_index', 'other'];
const SOURCE_FRESHNESS: SourceFreshness[] = ['current', 'aging', 'stale', 'unknown'];
const LINK_TYPES: ResolutionLinkType[] = ['related_entity', 'shares_address', 'shares_domain', 'possible_duplicate'];
const WATCH_TARGET_TYPES: WatchTargetType[] = ['entity', 'domain', 'person', 'company', 'case', 'thread'];
const WATCH_STATUSES: WatchStatus[] = ['watching', 'changed', 'needs_review', 'cleared', 'paused'];
const REPORT_TYPE_OPTIONS: ReportType[] = [...REPORT_TYPES];

const SECTION_STATUS_COLOR: Record<SectionStatus, string> = {
  missing: 'status-missing',
  weak: 'status-weak',
  moderate: 'status-moderate',
  strong: 'status-strong',
  not_applicable: 'status-na',
};

const READINESS_LABEL: Record<(typeof FINALIZATION_READINESS)[number], string> = {
  not_ready: 'Not Ready',
  pending_followup: 'Pending Follow-Up',
  pending_verification: 'Pending Verification',
  ready: 'Ready for Final Synthesis',
};

function asLines(value: string): string[] {
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parsePipeList(value: string): string[] {
  return value
    .split('|')
    .map((item) => item.trim())
    .filter(Boolean);
}

function confidenceScore(value: ConfidenceLevel): number {
  const map: Record<ConfidenceLevel, number> = {
    very_low: 1,
    low: 2,
    medium: 3,
    high: 4,
    very_high: 5,
  };
  return map[value];
}

function sourceScore(source: DiligenceCase['sources'][number]): number {
  const freshnessBonus: Record<SourceFreshness, number> = {
    current: 20,
    aging: 10,
    stale: 0,
    unknown: 5,
  };
  const directBonus = source.defaultKind === 'direct' ? 10 : 0;
  return confidenceScore(source.reliability) * 14 + freshnessBonus[source.freshness] + directBonus;
}

function recommendationLabel(value: FinalRecommendation): string {
  const labelMap: Record<FinalRecommendation, string> = {
    safe_to_proceed: 'Safe to Proceed',
    proceed_with_caution: 'Proceed with Caution',
    proceed_only_with_controls: 'Proceed Only with Controls',
    do_not_proceed: 'Do Not Proceed',
  };
  return labelMap[value];
}

function sectionLabel(key: RequiredSectionKey): string {
  return key.replaceAll('_', ' ');
}

async function getState(): Promise<ApiState> {
  const response = await fetch('/api/cases', { cache: 'no-store' });
  if (!response.ok) throw new Error('Failed to load cases');
  return response.json();
}

async function postAction(payload: unknown): Promise<void> {
  const response = await fetch('/api/actions', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const details = (await response.json().catch(() => ({ message: 'Request failed' }))) as { message: string };
    throw new Error(details.message || 'Request failed');
  }
}

export default function Home() {
  const [data, setData] = useState<ApiState | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeCaseId, setActiveCaseId] = useState('');

  const [threadTitle, setThreadTitle] = useState('');
  const [threadAnomaly, setThreadAnomaly] = useState('');
  const [threadLane, setThreadLane] = useState<WorkerLane>('baseline');
  const [threadParentId, setThreadParentId] = useState('');
  const [threadNextAction, setThreadNextAction] = useState('');

  const [sourceTitle, setSourceTitle] = useState('');
  const [sourceType, setSourceType] = useState<SourceType>('registry');
  const [sourceCitation, setSourceCitation] = useState('');
  const [sourceDate, setSourceDate] = useState('');
  const [sourceReliability, setSourceReliability] = useState<ConfidenceLevel>('medium');
  const [sourceFreshness, setSourceFreshness] = useState<SourceFreshness>('current');
  const [sourceDefaultKind, setSourceDefaultKind] = useState<'direct' | 'inferred'>('direct');
  const [sourceNotes, setSourceNotes] = useState('');

  const [linkLeftEntityId, setLinkLeftEntityId] = useState('');
  const [linkRightEntityId, setLinkRightEntityId] = useState('');
  const [linkType, setLinkType] = useState<ResolutionLinkType>('related_entity');
  const [linkConfidence, setLinkConfidence] = useState<ConfidenceLevel>('medium');
  const [linkNotes, setLinkNotes] = useState('');

  const [evidenceLane, setEvidenceLane] = useState<WorkerLane>('baseline');
  const [evidenceThreadId, setEvidenceThreadId] = useState('');
  const [evidenceSourceId, setEvidenceSourceId] = useState('');
  const [evidenceConfidence, setEvidenceConfidence] = useState<ConfidenceLevel>('medium');
  const [evidenceKind, setEvidenceKind] = useState<'direct' | 'inferred'>('direct');
  const [evidenceNotes, setEvidenceNotes] = useState('');

  const [hypothesisLane, setHypothesisLane] = useState<WorkerLane>('baseline');
  const [hypothesisTitle, setHypothesisTitle] = useState('');
  const [hypothesisStatement, setHypothesisStatement] = useState('');
  const [hypothesisSupport, setHypothesisSupport] = useState('');
  const [hypothesisSupportEvidenceIds, setHypothesisSupportEvidenceIds] = useState('');
  const [hypothesisContradictions, setHypothesisContradictions] = useState('');
  const [hypothesisContradictionEvidenceIds, setHypothesisContradictionEvidenceIds] = useState('');
  const [hypothesisWeakens, setHypothesisWeakens] = useState('');
  const [hypothesisWeakeningEvidenceIds, setHypothesisWeakeningEvidenceIds] = useState('');
  const [hypothesisGaps, setHypothesisGaps] = useState('');
  const [hypothesisConfidence, setHypothesisConfidence] = useState<ConfidenceLevel>('medium');

  const [watchType, setWatchType] = useState<WatchTargetType>('company');
  const [watchTargetId, setWatchTargetId] = useState('');
  const [watchLabel, setWatchLabel] = useState('');
  const [watchStatus, setWatchStatus] = useState<WatchStatus>('watching');
  const [watchPriority, setWatchPriority] = useState<ConfidenceLevel>('medium');
  const [watchTrigger, setWatchTrigger] = useState('');
  const [watchLastCheckedAt, setWatchLastCheckedAt] = useState('');
  const [watchNextCheckAt, setWatchNextCheckAt] = useState('');
  const [watchNotes, setWatchNotes] = useState('');

  const [assessmentRecommendation, setAssessmentRecommendation] = useState<FinalRecommendation>('proceed_with_caution');
  const [assessmentRationale, setAssessmentRationale] = useState('');
  const [assessmentControls, setAssessmentControls] = useState('');
  const [assessmentOpenRisks, setAssessmentOpenRisks] = useState('');
  const [reportType, setReportType] = useState<ReportType>('baseline');

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      const next = await getState();
      setData(next);
      setError('');
      if (next.cases.length > 0) {
        const nextCaseId = activeCaseId || next.cases[0].id;
        setActiveCaseId(nextCaseId);
        const selected = next.cases.find((item) => item.id === nextCaseId) ?? next.cases[0];
        setAssessmentRecommendation(selected.finalAssessment.recommendation);
        setAssessmentRationale(selected.finalAssessment.rationale);
        setAssessmentControls(selected.finalAssessment.controls.join('\n'));
        setAssessmentOpenRisks(selected.finalAssessment.openRisks.join('\n'));
        setReportType(selected.reportType);
      }
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to refresh');
    } finally {
      setIsLoading(false);
    }
  }, [activeCaseId]);

  useEffect(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  const activeCase = useMemo(() => {
    if (!data) return null;
    return data.cases.find((item) => item.id === activeCaseId) ?? data.cases[0] ?? null;
  }, [data, activeCaseId]);

  useEffect(() => {
    if (!activeCase) return;
    setAssessmentRecommendation(activeCase.finalAssessment.recommendation);
    setAssessmentRationale(activeCase.finalAssessment.rationale);
    setAssessmentControls(activeCase.finalAssessment.controls.join('\n'));
    setAssessmentOpenRisks(activeCase.finalAssessment.openRisks.join('\n'));
    setReportType(activeCase.reportType);
    if (!evidenceSourceId && activeCase.sources[0]) {
      setEvidenceSourceId(activeCase.sources[0].id);
    }
  }, [activeCase, evidenceSourceId]);

  async function submitThread(event: FormEvent) {
    event.preventDefault();
    if (!activeCase) return;
    try {
      await postAction({
        type: 'anomaly_to_thread',
        payload: {
          caseId: activeCase.id,
          lane: threadLane,
          title: threadTitle,
          anomaly: threadAnomaly,
          parentThreadId: threadParentId || undefined,
          nextAction: threadNextAction,
        },
      });
      setThreadTitle('');
      setThreadAnomaly('');
      setThreadParentId('');
      setThreadNextAction('');
      await refresh();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to add thread');
    }
  }

  async function submitSource(event: FormEvent) {
    event.preventDefault();
    if (!activeCase) return;
    try {
      await postAction({
        type: 'register_source',
        payload: {
          caseId: activeCase.id,
          title: sourceTitle,
          sourceType,
          citation: sourceCitation,
          sourceDate,
          reliability: sourceReliability,
          freshness: sourceFreshness,
          defaultKind: sourceDefaultKind,
          notes: sourceNotes,
        },
      });
      setSourceTitle('');
      setSourceCitation('');
      setSourceDate('');
      setSourceNotes('');
      await refresh();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to register source');
    }
  }

  async function submitResolutionLink(event: FormEvent) {
    event.preventDefault();
    if (!activeCase) return;
    try {
      await postAction({
        type: 'upsert_entity_resolution_link',
        payload: {
          caseId: activeCase.id,
          leftEntityId: linkLeftEntityId,
          rightEntityId: linkRightEntityId,
          linkType,
          confidence: linkConfidence,
          notes: linkNotes,
        },
      });
      setLinkNotes('');
      await refresh();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to save entity link');
    }
  }

  async function submitEvidence(event: FormEvent) {
    event.preventDefault();
    if (!activeCase) return;
    try {
      await postAction({
        type: 'log_evidence',
        payload: {
          caseId: activeCase.id,
          lane: evidenceLane,
          threadId: evidenceThreadId || undefined,
          sourceId: evidenceSourceId,
          confidence: evidenceConfidence,
          kind: evidenceKind,
          notes: evidenceNotes,
        },
      });
      setEvidenceNotes('');
      setEvidenceThreadId('');
      await refresh();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to log evidence');
    }
  }

  async function submitHypothesis(event: FormEvent) {
    event.preventDefault();
    if (!activeCase) return;
    try {
      await postAction({
        type: 'upsert_hypothesis',
        payload: {
          caseId: activeCase.id,
          lane: hypothesisLane,
          title: hypothesisTitle,
          statement: hypothesisStatement,
          supportFor: asLines(hypothesisSupport),
          supportEvidenceIds: parsePipeList(hypothesisSupportEvidenceIds),
          contradictions: asLines(hypothesisContradictions),
          contradictionEvidenceIds: parsePipeList(hypothesisContradictionEvidenceIds),
          weakens: asLines(hypothesisWeakens),
          weakeningEvidenceIds: parsePipeList(hypothesisWeakeningEvidenceIds),
          unresolvedGaps: asLines(hypothesisGaps),
          confidence: hypothesisConfidence,
        },
      });
      setHypothesisTitle('');
      setHypothesisStatement('');
      setHypothesisSupport('');
      setHypothesisSupportEvidenceIds('');
      setHypothesisContradictions('');
      setHypothesisContradictionEvidenceIds('');
      setHypothesisWeakens('');
      setHypothesisWeakeningEvidenceIds('');
      setHypothesisGaps('');
      await refresh();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to save hypothesis');
    }
  }

  async function submitWatchlist(event: FormEvent) {
    event.preventDefault();
    if (!activeCase) return;
    try {
      await postAction({
        type: 'upsert_watchlist_item',
        payload: {
          caseId: activeCase.id,
          targetType: watchType,
          targetId: watchTargetId || undefined,
          label: watchLabel,
          status: watchStatus,
          priority: watchPriority,
          triggerNote: watchTrigger,
          lastCheckedAt: watchLastCheckedAt || undefined,
          nextCheckAt: watchNextCheckAt || undefined,
          notes: watchNotes,
        },
      });
      setWatchLabel('');
      setWatchTargetId('');
      setWatchTrigger('');
      setWatchLastCheckedAt('');
      setWatchNextCheckAt('');
      setWatchNotes('');
      await refresh();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to save watchlist item');
    }
  }

  async function setThreadStatus(
    threadId: string,
    status: ThreadStatus,
    nextAction: string,
    resolution: string,
    confidence: ConfidenceLevel,
  ) {
    if (!activeCase) return;
    try {
      await postAction({
        type: 'update_thread',
        payload: {
          caseId: activeCase.id,
          threadId,
          status,
          nextAction,
          resolution,
          confidence,
        },
      });
      await refresh();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to update thread');
    }
  }

  async function submitAssessment(event: FormEvent) {
    event.preventDefault();
    if (!activeCase) return;
    try {
      await postAction({
        type: 'set_assessment',
        payload: {
          caseId: activeCase.id,
          recommendation: assessmentRecommendation,
          rationale: assessmentRationale,
          controls: asLines(assessmentControls),
          openRisks: asLines(assessmentOpenRisks),
        },
      });
      await refresh();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to update recommendation');
    }
  }

  async function applyReportType(nextReportType: ReportType) {
    if (!activeCase) return;
    try {
      await postAction({
        type: 'set_report_type',
        payload: {
          caseId: activeCase.id,
          reportType: nextReportType,
        },
      });
      await refresh();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to update report type');
    }
  }

  async function runAutoFollowup() {
    if (!activeCase) return;
    try {
      await postAction({
        type: 'run_auto_followup',
        payload: {
          caseId: activeCase.id,
        },
      });
      await refresh();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to run auto follow-up');
    }
  }

  async function runVerificationGate() {
    if (!activeCase) return;
    try {
      await postAction({
        type: 'run_verification_gate',
        payload: {
          caseId: activeCase.id,
        },
      });
      await refresh();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to run verification');
    }
  }

  async function finalizeReport() {
    if (!activeCase) return;
    try {
      await postAction({
        type: 'finalize_report',
        payload: {
          caseId: activeCase.id,
        },
      });
      await refresh();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Finalization blocked');
    }
  }

  if (!data || !activeCase) {
    return (
      <main className="layout centered">
        <p>{isLoading ? 'Loading diligence workspace...' : 'No data available.'}</p>
      </main>
    );
  }

  const entityById = Object.fromEntries(activeCase.entities.map((entity) => [entity.id, entity]));

  return (
    <main className="layout">
      <aside className="panel case-list">
        <div className="panel-header">
          <h1>Case Manager</h1>
          <button type="button" onClick={() => refresh()} disabled={isLoading}>
            {isLoading ? 'Refreshing' : 'Refresh'}
          </button>
        </div>
        <ul className="stack">
          {data.cases.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={`case-button ${item.id === activeCase.id ? 'active' : ''}`}
                onClick={() => setActiveCaseId(item.id)}
              >
                <strong>{item.name}</strong>
                <span>{item.target.name}</span>
                <span className="pill">{recommendationLabel(item.finalAssessment.recommendation)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="panel-subsection">
          <h3>Lane Routing (Future Models)</h3>
          <ul className="stack compact">
            {data.laneRoutingProfiles.map((lane) => (
              <li key={lane.lane} className="tile small">
                <p><strong>{lane.lane}</strong> | tier: {lane.preferredModelTier}</p>
                <p>{lane.purpose}</p>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <section className="workspace">
        <article className="panel">
          <div className="panel-header">
            <h2>{activeCase.name}</h2>
            <div className="inline-form">
              <span className="pill">Overall confidence: {activeCase.confidenceRatings.overall}</span>
              <span className="pill">Readiness: {READINESS_LABEL[activeCase.readyForFinalization]}</span>
            </div>
          </div>
          <div className="inline-form">
            <label>
              Report Mode
              <select value={reportType} onChange={(event) => setReportType(event.target.value as ReportType)}>
                {REPORT_TYPE_OPTIONS.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" onClick={() => applyReportType(reportType)} disabled={isLoading}>
              Apply Mode
            </button>
            <button type="button" onClick={() => runAutoFollowup()} disabled={isLoading}>
              Auto Follow-Up
            </button>
            <button type="button" onClick={() => runVerificationGate()} disabled={isLoading}>
              Run Verification
            </button>
            <button type="button" onClick={() => finalizeReport()} disabled={isLoading}>
              Finalize Report
            </button>
          </div>
          <p><strong>Objective:</strong> {activeCase.objective}</p>
          <p><strong>Target:</strong> {activeCase.target.type} - {activeCase.target.name}</p>
          <p><strong>Entities:</strong> {activeCase.entities.map((item) => item.name).join(', ')}</p>
          <p>
            <strong>Recursive graph:</strong> {activeCase.relationshipGraph.nodes.length} nodes | {activeCase.relationshipGraph.edges.length} typed edges |{' '}
            {activeCase.relationshipGraph.expansions.filter((item) => item.followed).length} followed expansions
          </p>
          <p>
            <Link href={`/profile/${activeCase.id}`}>Open one-page profile report</Link>
          </p>
          <p>
            <strong>Verification:</strong> {activeCase.verificationGate.status} {activeCase.verificationGate.lastRunAt ? `| last run ${activeCase.verificationGate.lastRunAt}` : ''}
          </p>
        </article>

        <div className="grid two">
          <article className="panel">
            <div className="panel-header">
              <h3>Coverage Map</h3>
              <span className="pill">Required sections: {activeCase.completionDefinition.requiredSections.length}</span>
            </div>
            <ul className="stack">
              {activeCase.sectionCoverage.map((section) => (
                <li key={section.key} className={`tile ${SECTION_STATUS_COLOR[section.status]}`}>
                  <p><strong>{section.name}</strong></p>
                  <p>status: {section.status} | confidence: {section.confidence}</p>
                  <p>last worker: {section.lastWorkerType} | updated: {section.lastUpdatedAt}</p>
                  <p>{section.notes}</p>
                  {section.unresolvedReason && <p><strong>Unresolved note:</strong> {section.unresolvedReason}</p>}
                </li>
              ))}
            </ul>
          </article>

          <article className="panel">
            <div className="panel-header">
              <h3>Coverage Gaps + Follow-Up</h3>
              <span className="pill">Open gaps: {activeCase.coverageGaps.length}</span>
            </div>
            <ul className="stack">
              {activeCase.coverageGaps.length === 0 && <li className="tile">No blocking coverage gaps.</li>}
              {activeCase.coverageGaps.map((gap) => (
                <li key={gap.id} className="tile">
                  <p><strong>{sectionLabel(gap.section)}</strong> [{gap.priority}]</p>
                  <p>{gap.reason}</p>
                  <p><strong>Lane:</strong> {gap.recommendedLane}</p>
                  <p><strong>Follow-up:</strong> {gap.recommendedFollowup}</p>
                </li>
              ))}
            </ul>
            <div className="tile">
              <p><strong>Verification Summary</strong></p>
              <p>{activeCase.verificationGate.summary || 'Verification not run yet.'}</p>
              <p><strong>Weak sections:</strong> {activeCase.verificationGate.weakSections.map(sectionLabel).join(' | ') || 'none'}</p>
              <p><strong>Unresolved contradictions:</strong> {activeCase.verificationGate.unresolvedContradictions.join(' | ') || 'none'}</p>
            </div>
          </article>
        </div>

        <div className="grid two">
          <article className="panel">
            <div className="panel-header">
              <h3>Typed Relationship Graph</h3>
              <span className="pill">Max depth: {activeCase.relationshipGraph.settings.maxDepth}</span>
            </div>
            <div className="tile">
              <p><strong>Nodes</strong></p>
              {activeCase.relationshipGraph.nodes
                .slice()
                .sort((left, right) => right.priorityScore - left.priorityScore)
                .slice(0, 12)
                .map((node) => (
                  <p key={node.id}>
                    {node.name} [{node.type}] depth={node.depth ?? 'n/a'} priority={node.priorityScore} confidence={node.confidence}
                  </p>
                ))}
            </div>
            <div className="tile">
              <p><strong>Top Edges by Influence Weight</strong></p>
              {activeCase.relationshipGraph.edges
                .slice()
                .sort((left, right) => right.influenceWeight - left.influenceWeight)
                .slice(0, 14)
                .map((edge) => (
                  <p key={edge.id}>
                    {entityById[edge.fromNodeId]?.name || edge.fromNodeId} {'->'} {entityById[edge.toNodeId]?.name || edge.toNodeId} [{edge.relationshipType}] w=
                    {edge.influenceWeight} ({edge.confidence})
                  </p>
                ))}
            </div>
          </article>

          <article className="panel">
            <div className="panel-header">
              <h3>Recursive Expansion + Prioritization</h3>
              <span className="pill">
                threshold w{activeCase.relationshipGraph.settings.minEdgeWeightToFollow}+ / {activeCase.relationshipGraph.settings.minConfidenceToFollow}
              </span>
            </div>
            <div className="tile">
              <p><strong>Expansion Decisions</strong></p>
              {activeCase.relationshipGraph.expansions.slice(0, 20).map((expansion) => (
                <p key={expansion.id}>
                  hop {expansion.depth}: {entityById[expansion.parentNodeId]?.name || expansion.parentNodeId} {'->'}{' '}
                  {entityById[expansion.childNodeId]?.name || expansion.childNodeId} | {expansion.followed ? `followed (${expansion.reasonFollowed})` : `ignored (${expansion.deprioritizedReason})`}
                </p>
              ))}
            </div>
            <div className="tile">
              <p><strong>Influence-Weighted Follow-Up</strong></p>
              {activeCase.recursivePowerMapSummary.followupCandidates.slice(0, 8).map((candidate) => (
                <p key={candidate.nodeId}>
                  {candidate.name} depth={candidate.depth} score={candidate.priorityScore} - {candidate.reason}
                </p>
              ))}
            </div>
            <div className="tile">
              <p><strong>Meaningful 2nd/3rd Order Chains</strong></p>
              {activeCase.recursivePowerMapSummary.meaningfulChains.slice(0, 6).map((chain) => (
                <p key={chain.chainText}>
                  depth {chain.depth} | score {chain.score} | {chain.chainText}
                </p>
              ))}
            </div>
          </article>
        </div>

        <div className="grid two">
          <article className="panel">
            <div className="panel-header">
              <h3>Entity Resolution Map</h3>
            </div>
            <ul className="stack">
              {activeCase.entities.map((entity) => (
                <li key={entity.id} className="tile">
                  <p><strong>{entity.name}</strong> [{entity.type}]</p>
                  <p>aliases: {entity.aliases.join(' | ') || 'none'}</p>
                  <p>related ids: {entity.relatedEntityIds.join(' | ') || 'none'}</p>
                  <p>addresses: {entity.addresses.join(' | ') || 'none'}</p>
                  <p>domains: {entity.domains.join(' | ') || 'none'}</p>
                </li>
              ))}
            </ul>
            <div className="tile">
              <p><strong>Resolution Links / Duplicate Hints</strong></p>
              {activeCase.entityResolutionLinks.map((link) => (
                <p key={link.id}>
                  {entityById[link.leftEntityId]?.name || link.leftEntityId} {'->'} {entityById[link.rightEntityId]?.name || link.rightEntityId} [{link.linkType}] ({link.confidence})
                </p>
              ))}
            </div>
            <form className="form" onSubmit={submitResolutionLink}>
              <h4>Add Resolution Link</h4>
              <div className="inline-form">
                <select value={linkLeftEntityId} onChange={(event) => setLinkLeftEntityId(event.target.value)} required>
                  <option value="">left entity</option>
                  {activeCase.entities.map((entity) => (
                    <option key={entity.id} value={entity.id}>{entity.name}</option>
                  ))}
                </select>
                <select value={linkRightEntityId} onChange={(event) => setLinkRightEntityId(event.target.value)} required>
                  <option value="">right entity</option>
                  {activeCase.entities.map((entity) => (
                    <option key={entity.id} value={entity.id}>{entity.name}</option>
                  ))}
                </select>
              </div>
              <div className="inline-form">
                <select value={linkType} onChange={(event) => setLinkType(event.target.value as ResolutionLinkType)}>
                  {LINK_TYPES.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
                <select value={linkConfidence} onChange={(event) => setLinkConfidence(event.target.value as ConfidenceLevel)}>
                  {CONFIDENCE_LEVELS.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </div>
              <textarea value={linkNotes} onChange={(event) => setLinkNotes(event.target.value)} placeholder="Why these entities are linked" required />
              <button type="submit">Save Link</button>
            </form>
          </article>

          <article className="panel">
            <div className="panel-header">
              <h3>Source Registry + Scoring</h3>
            </div>
            <ul className="stack">
              {activeCase.sources.map((source) => (
                <li key={source.id} className="tile">
                  <p><strong>{source.title}</strong> [{source.sourceType}]</p>
                  <p>{source.sourceDate} | reliability: {source.reliability} | freshness: {source.freshness} | default: {source.defaultKind}</p>
                  <p>score: {sourceScore(source)} | evidence linked: {activeCase.evidenceLog.filter((item) => item.sourceId === source.id).length}</p>
                  <p>{source.citation}</p>
                  <p>{source.notes}</p>
                </li>
              ))}
            </ul>
            <form className="form" onSubmit={submitSource}>
              <h4>Register Source</h4>
              <input value={sourceTitle} onChange={(event) => setSourceTitle(event.target.value)} placeholder="Source title" required />
              <input value={sourceCitation} onChange={(event) => setSourceCitation(event.target.value)} placeholder="Citation or URL" required />
              <input type="date" value={sourceDate} onChange={(event) => setSourceDate(event.target.value)} required />
              <div className="inline-form">
                <select value={sourceType} onChange={(event) => setSourceType(event.target.value as SourceType)}>
                  {SOURCE_TYPES.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
                <select value={sourceReliability} onChange={(event) => setSourceReliability(event.target.value as ConfidenceLevel)}>
                  {CONFIDENCE_LEVELS.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </div>
              <div className="inline-form">
                <select value={sourceFreshness} onChange={(event) => setSourceFreshness(event.target.value as SourceFreshness)}>
                  {SOURCE_FRESHNESS.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
                <select value={sourceDefaultKind} onChange={(event) => setSourceDefaultKind(event.target.value as 'direct' | 'inferred')}>
                  <option value="direct">direct</option>
                  <option value="inferred">inferred</option>
                </select>
              </div>
              <textarea value={sourceNotes} onChange={(event) => setSourceNotes(event.target.value)} placeholder="Source notes" />
              <button type="submit">Add Source</button>
            </form>
          </article>
        </div>

        <div className="grid two">
          <article className="panel">
            <div className="panel-header">
              <h3>Thread View</h3>
            </div>
            <ul className="stack">
              {activeCase.threads.map((thread) => (
                <li key={thread.id} className="tile">
                  <p><strong>{thread.title}</strong> [{thread.lane}]</p>
                  <p><strong>Anomaly:</strong> {thread.anomaly}</p>
                  <p><strong>Parent:</strong> {thread.parentThreadId || 'none'} | <strong>Children:</strong> {thread.childThreadIds.join(', ') || 'none'}</p>
                  <p><strong>Status:</strong> {thread.status}</p>
                  <p><strong>Next action:</strong> {thread.nextAction || 'n/a'}</p>
                  <p><strong>Resolution:</strong> {thread.resolution || 'n/a'}</p>
                  <form
                    className="inline-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const form = event.currentTarget;
                      const status = (new FormData(form).get('status') as ThreadStatus) || thread.status;
                      const nextAction = String(new FormData(form).get('nextAction') || thread.nextAction);
                      const resolution = String(new FormData(form).get('resolution') || thread.resolution);
                      const confidence = (new FormData(form).get('confidence') as ConfidenceLevel) || thread.confidence;
                      setThreadStatus(thread.id, status, nextAction, resolution, confidence).catch(() => undefined);
                    }}
                  >
                    <select name="status" defaultValue={thread.status}>
                      {THREAD_STATUSES.map((value) => (
                        <option key={value} value={value}>{value}</option>
                      ))}
                    </select>
                    <select name="confidence" defaultValue={thread.confidence}>
                      {CONFIDENCE_LEVELS.map((value) => (
                        <option key={value} value={value}>{value}</option>
                      ))}
                    </select>
                    <input name="nextAction" defaultValue={thread.nextAction} placeholder="next action" />
                    <input name="resolution" defaultValue={thread.resolution} placeholder="resolution (required for terminal statuses)" />
                    <button type="submit">Update Thread</button>
                  </form>
                </li>
              ))}
            </ul>
            <form className="form" onSubmit={submitThread}>
              <h4>New Thread (Anomaly {'->'} Thread)</h4>
              <input value={threadTitle} onChange={(event) => setThreadTitle(event.target.value)} placeholder="Thread title" required />
              <textarea value={threadAnomaly} onChange={(event) => setThreadAnomaly(event.target.value)} placeholder="Observed anomaly" required />
              <div className="inline-form">
                <select value={threadLane} onChange={(event) => setThreadLane(event.target.value as WorkerLane)}>
                  {WORKER_LANES.map((lane) => (
                    <option key={lane} value={lane}>{lane}</option>
                  ))}
                </select>
                <select value={threadParentId} onChange={(event) => setThreadParentId(event.target.value)}>
                  <option value="">No parent</option>
                  {activeCase.threads.map((thread) => (
                    <option key={thread.id} value={thread.id}>{thread.title}</option>
                  ))}
                </select>
              </div>
              <input value={threadNextAction} onChange={(event) => setThreadNextAction(event.target.value)} placeholder="Next action" required />
              <button type="submit">Open Thread</button>
            </form>
          </article>

          <article className="panel">
            <div className="panel-header">
              <h3>Evidence Log View</h3>
            </div>
            <ul className="stack">
              {activeCase.evidenceLog.map((evidence) => (
                <li key={evidence.id} className="tile">
                  <p><strong>{evidence.source}</strong> ({evidence.sourceId})</p>
                  <p>{evidence.sourceDate} | lane: {evidence.lane} | {evidence.kind} | confidence: {evidence.confidence}</p>
                  <p>Thread: {evidence.threadId || 'none'}</p>
                  <p>{evidence.notes}</p>
                </li>
              ))}
            </ul>
            <form className="form" onSubmit={submitEvidence}>
              <h4>Log Evidence</h4>
              <div className="inline-form">
                <select value={evidenceLane} onChange={(event) => setEvidenceLane(event.target.value as WorkerLane)}>
                  {WORKER_LANES.map((lane) => (
                    <option key={lane} value={lane}>{lane}</option>
                  ))}
                </select>
                <select value={evidenceThreadId} onChange={(event) => setEvidenceThreadId(event.target.value)}>
                  <option value="">No thread</option>
                  {activeCase.threads.map((thread) => (
                    <option key={thread.id} value={thread.id}>{thread.title}</option>
                  ))}
                </select>
              </div>
              <select value={evidenceSourceId} onChange={(event) => setEvidenceSourceId(event.target.value)} required>
                <option value="">Source record</option>
                {activeCase.sources.map((source) => (
                  <option key={source.id} value={source.id}>{source.title}</option>
                ))}
              </select>
              <div className="inline-form">
                <select value={evidenceKind} onChange={(event) => setEvidenceKind(event.target.value as 'direct' | 'inferred')}>
                  <option value="direct">direct</option>
                  <option value="inferred">inferred</option>
                </select>
                <select value={evidenceConfidence} onChange={(event) => setEvidenceConfidence(event.target.value as ConfidenceLevel)}>
                  {CONFIDENCE_LEVELS.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </div>
              <textarea value={evidenceNotes} onChange={(event) => setEvidenceNotes(event.target.value)} placeholder="Evidence notes" required />
              <button type="submit">Add Evidence</button>
            </form>
          </article>
        </div>

        <div className="grid two">
          <article className="panel">
            <div className="panel-header">
              <h3>Hypothesis View</h3>
            </div>
            <ul className="stack">
              {activeCase.hypotheses.map((hypothesis) => (
                <li key={hypothesis.id} className="tile">
                  <p><strong>{hypothesis.title}</strong> [{hypothesis.lane}]</p>
                  <p>{hypothesis.statement}</p>
                  <p><strong>Support for:</strong> {hypothesis.supportFor.join(' | ') || 'none'}</p>
                  <p><strong>Support evidence:</strong> {hypothesis.supportEvidenceIds.join(' | ') || 'none'}</p>
                  <p><strong>Contradictions:</strong> {hypothesis.contradictions.join(' | ') || 'none'}</p>
                  <p><strong>Contradiction evidence:</strong> {hypothesis.contradictionEvidenceIds.join(' | ') || 'none'}</p>
                  <p><strong>Weakens hypothesis:</strong> {hypothesis.weakens.join(' | ') || 'none'}</p>
                  <p><strong>Weakening evidence:</strong> {hypothesis.weakeningEvidenceIds.join(' | ') || 'none'}</p>
                  <p><strong>Unresolved gaps:</strong> {hypothesis.unresolvedGaps.join(' | ') || 'none'}</p>
                  <p><strong>Confidence:</strong> {hypothesis.confidence}</p>
                </li>
              ))}
            </ul>
            <form className="form" onSubmit={submitHypothesis}>
              <h4>Add Hypothesis</h4>
              <input value={hypothesisTitle} onChange={(event) => setHypothesisTitle(event.target.value)} placeholder="Hypothesis title" required />
              <textarea value={hypothesisStatement} onChange={(event) => setHypothesisStatement(event.target.value)} placeholder="Hypothesis statement" required />
              <select value={hypothesisLane} onChange={(event) => setHypothesisLane(event.target.value as WorkerLane)}>
                {WORKER_LANES.map((lane) => (
                  <option key={lane} value={lane}>{lane}</option>
                ))}
              </select>
              <textarea value={hypothesisSupport} onChange={(event) => setHypothesisSupport(event.target.value)} placeholder="Support for (one per line)" />
              <input
                value={hypothesisSupportEvidenceIds}
                onChange={(event) => setHypothesisSupportEvidenceIds(event.target.value)}
                placeholder="Support evidence ids (pipe separated)"
              />
              <textarea value={hypothesisContradictions} onChange={(event) => setHypothesisContradictions(event.target.value)} placeholder="Contradictions (one per line)" />
              <input
                value={hypothesisContradictionEvidenceIds}
                onChange={(event) => setHypothesisContradictionEvidenceIds(event.target.value)}
                placeholder="Contradiction evidence ids (pipe separated)"
              />
              <textarea value={hypothesisWeakens} onChange={(event) => setHypothesisWeakens(event.target.value)} placeholder="What weakens this hypothesis (one per line)" />
              <input
                value={hypothesisWeakeningEvidenceIds}
                onChange={(event) => setHypothesisWeakeningEvidenceIds(event.target.value)}
                placeholder="Weakening evidence ids (pipe separated)"
              />
              <textarea value={hypothesisGaps} onChange={(event) => setHypothesisGaps(event.target.value)} placeholder="Unresolved gaps (one per line)" />
              <select value={hypothesisConfidence} onChange={(event) => setHypothesisConfidence(event.target.value as ConfidenceLevel)}>
                {CONFIDENCE_LEVELS.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
              <button type="submit">Save Hypothesis</button>
            </form>
          </article>

          <article className="panel">
            <div className="panel-header">
              <h3>Watchlist + Power Map</h3>
            </div>
            <div className="tile">
              <p><strong>Power Map Summary (Recursive)</strong></p>
              <p>
                owners:{' '}
                {activeCase.recursivePowerMapSummary.likelyOwners.map((item) => `${item.name} (${item.score})`).join(' | ') || 'none'}
              </p>
              <p>
                funders:{' '}
                {activeCase.recursivePowerMapSummary.likelyFunders.map((item) => `${item.name} (${item.score})`).join(' | ') || 'none'}
              </p>
              <p>
                influencers:{' '}
                {activeCase.recursivePowerMapSummary.likelyInfluencers.map((item) => `${item.name} (${item.score})`).join(' | ') || 'none'}
              </p>
              <p>
                controllers:{' '}
                {activeCase.recursivePowerMapSummary.likelyControllers.map((item) => `${item.name} (${item.score})`).join(' | ') || 'none'}
              </p>
              <p><strong>Narrative:</strong> {activeCase.recursivePowerMapSummary.narrative.join(' | ') || 'none yet'}</p>
            </div>
            <ul className="stack">
              {activeCase.watchlist.map((item) => (
                <li key={item.id} className="tile">
                  <p><strong>{item.label}</strong> [{item.targetType}]</p>
                  <p>status: {item.status} | priority: {item.priority}</p>
                  <p>last checked: {item.lastCheckedAt || 'n/a'} | next: {item.nextCheckAt || 'n/a'}</p>
                  <p>trigger: {item.triggerNote}</p>
                  <p>{item.notes}</p>
                </li>
              ))}
            </ul>
            <form className="form" onSubmit={submitWatchlist}>
              <h4>Add Watch Item</h4>
              <input value={watchLabel} onChange={(event) => setWatchLabel(event.target.value)} placeholder="Label" required />
              <input value={watchTargetId} onChange={(event) => setWatchTargetId(event.target.value)} placeholder="Target id (optional)" />
              <div className="inline-form">
                <select value={watchType} onChange={(event) => setWatchType(event.target.value as WatchTargetType)}>
                  {WATCH_TARGET_TYPES.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
                <select value={watchStatus} onChange={(event) => setWatchStatus(event.target.value as WatchStatus)}>
                  {WATCH_STATUSES.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
                <select value={watchPriority} onChange={(event) => setWatchPriority(event.target.value as ConfidenceLevel)}>
                  {CONFIDENCE_LEVELS.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </div>
              <input value={watchTrigger} onChange={(event) => setWatchTrigger(event.target.value)} placeholder="Trigger note" required />
              <div className="inline-form">
                <input value={watchLastCheckedAt} onChange={(event) => setWatchLastCheckedAt(event.target.value)} placeholder="Last checked ISO datetime" />
                <input value={watchNextCheckAt} onChange={(event) => setWatchNextCheckAt(event.target.value)} placeholder="Next check ISO datetime" />
              </div>
              <textarea value={watchNotes} onChange={(event) => setWatchNotes(event.target.value)} placeholder="Watch notes" />
              <button type="submit">Save Watch Item</button>
            </form>
          </article>
        </div>

        <article className="panel">
          <div className="panel-header">
            <h3>Final Assessment + Full Report Output</h3>
          </div>
          <form className="form" onSubmit={submitAssessment}>
            <label>
              Recommendation
              <select
                value={assessmentRecommendation}
                onChange={(event) => setAssessmentRecommendation(event.target.value as FinalRecommendation)}
              >
                {RECOMMENDATIONS.map((value) => (
                  <option key={value} value={value}>{recommendationLabel(value)}</option>
                ))}
              </select>
            </label>
            <textarea value={assessmentRationale} onChange={(event) => setAssessmentRationale(event.target.value)} placeholder="Decision rationale" required />
            <textarea value={assessmentControls} onChange={(event) => setAssessmentControls(event.target.value)} placeholder="Controls (one per line)" />
            <textarea value={assessmentOpenRisks} onChange={(event) => setAssessmentOpenRisks(event.target.value)} placeholder="Open risks (one per line)" />
            <button type="submit">Update Recommendation</button>
          </form>
          <div className="tile">
            <p><strong>Current outcome:</strong> {recommendationLabel(activeCase.finalAssessment.recommendation)}</p>
            <p>{activeCase.finalAssessment.rationale}</p>
            <p><strong>Controls:</strong> {activeCase.finalAssessment.controls.join(' | ') || 'none'}</p>
            <p><strong>Open risks:</strong> {activeCase.finalAssessment.openRisks.join(' | ') || 'none'}</p>
          </div>
          <div className="tile">
            <p><strong>Well-supported findings</strong></p>
            <p>{activeCase.finalReportOutput.wellSupportedFindings.join(' | ') || 'none yet'}</p>
            <p><strong>Likely but not proven</strong></p>
            <p>{activeCase.finalReportOutput.likelyButNotProven.join(' | ') || 'none yet'}</p>
            <p><strong>Unresolved questions</strong></p>
            <p>{activeCase.finalReportOutput.unresolvedQuestions.join(' | ') || 'none yet'}</p>
            <p><strong>Confidence by section</strong></p>
            {activeCase.finalReportOutput.confidenceBySection.map((item) => (
              <p key={item.section}>
                {sectionLabel(item.section)}: {item.status} / {item.confidence}
              </p>
            ))}
            <p><strong>Generated:</strong> {activeCase.finalReportOutput.generatedAt || 'not finalized'}</p>
          </div>
        </article>

        {error && <p className="error">{error}</p>}
      </section>
    </main>
  );
}
