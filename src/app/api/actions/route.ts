import { NextRequest, NextResponse } from 'next/server';
import { runAction } from '@/lib/orchestrator';
import { ActionRequest } from '@/lib/types';
import { loadStore, saveStore } from '@/lib/store';

export async function POST(request: NextRequest) {
  try {
    const action = (await request.json()) as ActionRequest;
    const store = await loadStore();
    const nextStore = runAction(store, action);
    await saveStore(nextStore);
    return NextResponse.json({ ok: true, cases: nextStore.cases });
  } catch (error) {
    return NextResponse.json(
      { ok: false, message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 400 },
    );
  }
}
