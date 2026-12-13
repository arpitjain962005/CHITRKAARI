import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { isCounterAuthed } from '@/lib/counter-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isCounterAuthed()) return NextResponse.json({ error: 'Locked' }, { status: 401 });

  const today = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

  const { data: orders, error } = await supabaseAdmin()
    .from('orders')
    .select('*')
    .eq('order_date', today)
    .neq('status', 'pending_payment')
    .order('created_at', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const ids = (orders ?? []).map((o) => o.id);
  const { data: contacts } = await supabaseAdmin()
    .from('order_contacts').select('*').in('order_id', ids.length ? ids : ['none']);

  const map = new Map((contacts ?? []).map((c) => [c.order_id, c]));
  return NextResponse.json({
    orders: (orders ?? []).map((o) => ({
      ...o,
      phone: map.get(o.id)?.phone ?? '',
      instagram: map.get(o.id)?.instagram ?? null,
      founders_club: map.get(o.id)?.founders_club ?? false,
    })),
  });
}
