import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { DiligenceStore, REQUIRED_SECTION_KEYS } from '@/lib/types';
import { seedStore } from '@/lib/seed';

const dataDir = path.join(process.cwd(), 'data');
const dbPath = path.join(dataDir, 'cases.json');

function normalizeStore(store: DiligenceStore): DiligenceStore {
  return {
    cases: store.cases.map((caseItem) => ({
      ...caseItem,
      entities: caseItem.entities.map((entity) => ({
        ...entity,
        aliases: entity.aliases ?? [],
        relatedEntityIds: entity.relatedEntityIds ?? [],
        addresses: entity.addresses ?? [],
        domains: entity.domains ?? [],
      })),
      entityResolutionLinks: caseItem.entityResolutionLinks ?? [],
      sources: caseItem.sources ?? [],
      evidenceLog: caseItem.evidenceLog.map((evidence) => ({
        ...evidence,
        sourceId: evidence.sourceId ?? '',
      })),
      hypotheses: caseItem.hypotheses.map((hypothesis) => ({
        ...hypothesis,
        supportEvidenceIds: hypothesis.supportEvidenceIds ?? [],
        contradictionEvidenceIds: hypothesis.contradictionEvidenceIds ?? [],
        weakens: hypothesis.weakens ?? [],
        weakeningEvidenceIds: hypothesis.weakeningEvidenceIds ?? [],
      })),
      watchlist: caseItem.watchlist ?? [],
      powerMap: caseItem.powerMap ?? [],
      relationshipGraph: caseItem.relationshipGraph ?? {
        nodes: [],
        edges: [],
        expansions: [],
        settings: {
          maxDepth: 3,
          minEdgeWeightToFollow: 45,
          minConfidenceToFollow: 'medium',
          minNodePriorityToFollow: 30,
        },
        generatedAt: null,
      },
      recursivePowerMapSummary: caseItem.recursivePowerMapSummary ?? {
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
      onePageProfileReport: caseItem.onePageProfileReport ?? {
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
      reportType: caseItem.reportType ?? 'baseline',
      completionDefinition: caseItem.completionDefinition ?? {
        requiredSections: [...REQUIRED_SECTION_KEYS],
        minimumStatusForCompletion: 'moderate',
      },
      autoFollowupAllowed: caseItem.autoFollowupAllowed ?? true,
      verificationRequired: caseItem.verificationRequired ?? true,
      coverageThreshold: caseItem.coverageThreshold ?? 'moderate',
      readyForFinalization: caseItem.readyForFinalization ?? 'not_ready',
      sectionCoverage: caseItem.sectionCoverage ?? [],
      coverageGaps: caseItem.coverageGaps ?? [],
      followupRecommendations: caseItem.followupRecommendations ?? [],
      verificationGate: caseItem.verificationGate ?? {
        status: 'not_started',
        summary: '',
        skepticalChallenges: [],
        unresolvedContradictions: [],
        inferenceHeavyClaims: [],
        weakSections: [],
        lastRunAt: null,
      },
      finalReportOutput: caseItem.finalReportOutput ?? {
        wellSupportedFindings: [],
        likelyButNotProven: [],
        unresolvedQuestions: [],
        confidenceBySection: [],
        generatedAt: null,
      },
    })),
  };
}

export async function loadStore(): Promise<DiligenceStore> {
  await mkdir(dataDir, { recursive: true });
  try {
    const raw = await readFile(dbPath, 'utf8');
    const parsed = JSON.parse(raw) as DiligenceStore;
    return normalizeStore(parsed);
  } catch {
    await saveStore(seedStore);
    return seedStore;
  }
}

export async function saveStore(store: DiligenceStore): Promise<void> {
  await mkdir(dataDir, { recursive: true });
  await writeFile(dbPath, `${JSON.stringify(store, null, 2)}\n`, 'utf8');
}
