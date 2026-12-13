import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { isCounterAuthed } from '@/lib/counter-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!isCounterAuthed()) return NextResponse.json({ error: 'Locked' }, { status: 401 });

  const { orderId, to } = await req.json();
  const stage = Number(to);
  if (!orderId || !(stage >= 1 && stage <= 6))
    return NextResponse.json({ error: 'Bad stage.' }, { status: 400 });

  // stage 6 = collected (balance paid, handed over)
  const patch =
    stage === 6
      ? { status: 'collected' as const, stage: 5, collected_at: new Date().toISOString() }
      : stage === 5
        ? { status: 'done' as const, stage: 5 }
        : { stage };

  const { error } = await supabaseAdmin().from('orders').update(patch).eq('id', orderId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
