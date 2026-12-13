import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { isCounterAuthed } from '@/lib/counter-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

/** OG Founder's Club CSV, Name, Phone, Instagram, Item Bought. */
export async function GET() {
  if (!isCounterAuthed()) return NextResponse.json({ error: 'Locked' }, { status: 401 });

  const { data: contacts } = await supabaseAdmin()
    .from('order_contacts').select('order_id, phone, instagram').eq('founders_club', true);

  const ids = (contacts ?? []).map((c) => c.order_id);
  const { data: orders } = await supabaseAdmin()
    .from('orders')
    .select('id, token, customer_name, product_name, base_color, size, design_category, total_amount, created_at')
    .in('id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000'])
    .neq('status', 'pending_payment')
    .order('created_at', { ascending: true });

  const byId = new Map((contacts ?? []).map((c) => [c.order_id, c]));

  const header = ['Name', 'Phone', 'Instagram', 'Item Bought', 'Colour', 'Size', 'Design', 'Amount', 'Token', 'Date'];
  const lines = [header.join(',')];

  for (const o of orders ?? []) {
    const c = byId.get(o.id);
    lines.push([
      esc(o.customer_name), esc(c?.phone), esc(c?.instagram ? `@${c.instagram}` : ''),
      esc(o.product_name), esc(o.base_color), esc(o.size), esc(o.design_category),
      esc(o.total_amount), esc(o.token),
      esc(new Date(o.created_at).toISOString().slice(0, 10)),
    ].join(','));
  }

  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse('﻿' + lines.join('\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="og-founders-club-${stamp}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
