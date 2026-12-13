import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { isCounterAuthed } from '@/lib/counter-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Bucket = Record<string, { units: number; revenue: number }>;

function tally(rows: any[], key: string): Bucket {
  return rows.reduce((acc: Bucket, r) => {
    const k = r[key] ?? 'unknown';
    acc[k] ??= { units: 0, revenue: 0 };
    acc[k].units += r.quantity;
    acc[k].revenue += r.total_amount;
    return acc;
  }, {});
}

export async function GET() {
  if (!isCounterAuthed()) return NextResponse.json({ error: 'Locked' }, { status: 401 });

  const { data: events } = await supabaseAdmin()
    .from('event_sessions').select('id, name, venue, is_active')
    .order('starts_on', { ascending: false });

  const { data: rows, error } = await supabaseAdmin()
    .from('orders')
    .select('quantity, total_amount, advance_amount, balance_amount, product_name, design_category, size, base_color, status, event_id')
    .neq('status', 'pending_payment');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const all = rows ?? [];
  const eventName = new Map((events ?? []).map((e) => [e.id, e.name]));
  const withEvent = all.map((r) => ({
    ...r, event_name: eventName.get(r.event_id as string) ?? 'Unassigned',
  }));

  const units = all.reduce((n, r) => n + r.quantity, 0);
  const gross = all.reduce((n, r) => n + r.total_amount, 0);
  const collected =
    all.reduce((n, r) => n + r.advance_amount, 0) +
    all.filter((r) => r.status === 'collected').reduce((n, r) => n + r.balance_amount, 0);

  const { count: clubCount } = await supabaseAdmin()
    .from('order_contacts').select('*', { count: 'exact', head: true }).eq('founders_club', true);

  return NextResponse.json({
    totals: {
      orders: all.length, units, gross, collected,
      outstanding: gross - collected, club: clubCount ?? 0,
    },
    byProduct:  tally(all, 'product_name'),
    byCategory: tally(all, 'design_category'),
    bySize:     tally(all, 'size'),
    byColor:    tally(all, 'base_color'),
    byEvent:    tally(withEvent, 'event_name'),
    events: events ?? [],
  });
}
