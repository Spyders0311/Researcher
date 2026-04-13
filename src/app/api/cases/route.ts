import { NextResponse } from 'next/server';
import { laneRoutingProfiles } from '@/lib/orchestrator';
import { loadStore } from '@/lib/store';

export async function GET() {
  const store = await loadStore();
  return NextResponse.json({
    cases: store.cases,
    laneRoutingProfiles,
  });
}
