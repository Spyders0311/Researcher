import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadStore } from '@/lib/store';

type Props = {
  params: Promise<{
    caseId: string;
  }>;
};

export default async function CaseProfilePage({ params }: Props) {
  const { caseId } = await params;
  const store = await loadStore();
  const caseItem = store.cases.find((item) => item.id === caseId);
  if (!caseItem) {
    notFound();
  }

  const profile = caseItem.onePageProfileReport;

  return (
    <main className="layout centered">
      <section className="panel" style={{ width: 'min(1100px, 100%)' }}>
        <div className="panel-header">
          <h1>One-Page Profile: {caseItem.name}</h1>
          <Link href="/">Back to workspace</Link>
        </div>
        <div className="tile">
          <p><strong>Target Overview</strong></p>
          <p>{profile.targetOverview || `${caseItem.target.name} (${caseItem.target.type})`}</p>
          <p><strong>Objective:</strong> {caseItem.objective}</p>
          <p><strong>Generated:</strong> {profile.generatedAt || caseItem.updatedAt}</p>
        </div>

        <div className="grid two">
          <div className="tile">
            <p><strong>Key Entities</strong></p>
            {(profile.keyEntities.length > 0 ? profile.keyEntities : ['No key entities captured yet.']).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <div className="tile">
            <p><strong>Key People</strong></p>
            {(profile.keyPeople.length > 0 ? profile.keyPeople : ['No key people captured yet.']).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>

        <div className="grid two">
          <div className="tile">
            <p><strong>Funding / Influence Summary</strong></p>
            {(profile.fundingInfluenceSummary.length > 0 ? profile.fundingInfluenceSummary : ['No summary available yet.']).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <div className="tile">
            <p><strong>Major Affiliations</strong></p>
            {(profile.majorAffiliations.length > 0 ? profile.majorAffiliations : ['No major affiliations surfaced yet.']).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>

        <div className="grid two">
          <div className="tile">
            <p><strong>Top Threads</strong></p>
            {(profile.topThreads.length > 0 ? profile.topThreads : ['No threads available yet.']).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <div className="tile">
            <p><strong>Power-Map Findings</strong></p>
            {(profile.powerMapFindings.length > 0 ? profile.powerMapFindings : ['No power-map findings generated yet.']).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>

        <div className="grid two">
          <div className="tile">
            <p><strong>Confidence / Unresolved Gaps</strong></p>
            {(profile.confidenceGaps.length > 0 ? profile.confidenceGaps : ['No explicit confidence gaps captured yet.']).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <div className="tile">
            <p><strong>Recommendation / Risk Summary</strong></p>
            <p>{profile.recommendationRiskSummary || caseItem.finalAssessment.rationale || 'Recommendation not finalized yet.'}</p>
            <p><strong>Current Recommendation:</strong> {caseItem.finalAssessment.recommendation}</p>
            <p><strong>Open Risks:</strong> {caseItem.finalAssessment.openRisks.join(' | ') || 'none listed'}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
