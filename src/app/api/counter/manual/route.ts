import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { isCounterAuthed } from '@/lib/counter-auth';
import { PRODUCTS } from '@/lib/constants';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Walk-in / offline-fallback order. Issues a token immediately. */
export async function POST(req: NextRequest) {
  if (!isCounterAuthed()) return NextResponse.json({ error: 'Locked' }, { status: 401 });

  const b = await req.json();
  const product = PRODUCTS.find((p) => p.id === b.productId);
  const name = String(b.name || '').trim();
  const phone = String(b.phone || '').replace(/\D/g, '');
  const qty = Math.min(Math.max(Number(b.quantity) || 1, 1), 10);

  if (!product || name.length < 2 || phone.length !== 10)
    return NextResponse.json({ error: 'Name, 10-digit phone and product are required.' }, { status: 400 });

  const total = product.price * qty;
  const advance = b.advancePaid === false ? 0 : product.advance * qty;

  const { data: order, error } = await supabaseAdmin()
    .from('orders')
    .insert({
      customer_name: name,
      product_id: product.id,
      product_name: product.name,
      base_color: b.color || 'Jet Black',
      size: b.size || 'M',
      quantity: qty,
      total_amount: total,
      advance_amount: advance,
      balance_amount: total - advance,
      design_image_url: b.designUrl || null,
      raw_image_url: b.designUrl || null,
      source: 'walkin',
    })
    .select('id')
    .single();

  if (error || !order) return NextResponse.json({ error: 'Insert failed.' }, { status: 500 });

  await supabaseAdmin().from('order_contacts').insert({ order_id: order.id, phone });

  const { data: token, error: tErr } = await supabaseAdmin().rpc('issue_token', {
    p_order_id: order.id,
    p_first_name: name,
  });
  if (tErr) return NextResponse.json({ error: 'Token failed.' }, { status: 500 });

  return NextResponse.json({ token, orderId: order.id });
}
