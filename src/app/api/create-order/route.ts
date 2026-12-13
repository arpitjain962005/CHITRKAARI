import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { PRODUCTS, SIZES, COLORS, DESIGN_CATEGORIES } from '@/lib/constants';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

let rzpClient: Razorpay | null = null;

/** Lazy, for the same reason the Supabase admin client is lazy: build-time imports. */
function rzp(): Razorpay {
  if (rzpClient) return rzpClient;
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) {
    throw new Error('Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.');
  }
  rzpClient = new Razorpay({ key_id, key_secret });
  return rzpClient;
}

async function activeEventId() {
  const { data } = await supabaseAdmin()
    .from('event_sessions').select('id').eq('is_active', true).limit(1).single();
  return data?.id ?? null;
}

export async function POST(req: NextRequest) {
  try {
    const b = await req.json();

    const product = PRODUCTS.find((p) => p.id === b.productId);
    const color = COLORS.find((c) => c.id === b.colorId);
    const name = String(b.name || '').trim();
    const phone = String(b.phone || '').replace(/\D/g, '');
    const qty = Math.min(Math.max(Number(b.quantity) || 1, 1), 10);
    const category = DESIGN_CATEGORIES.includes(b.designCategory) ? b.designCategory : 'custom_photo';

    if (!product) return NextResponse.json({ error: 'Pick a product.' }, { status: 400 });
    if (!color) return NextResponse.json({ error: 'Pick a colour.' }, { status: 400 });
    if (!SIZES.includes(b.size)) return NextResponse.json({ error: 'Pick a size.' }, { status: 400 });
    if (name.length < 2) return NextResponse.json({ error: 'Enter your first name.' }, { status: 400 });
    if (phone.length !== 10) return NextResponse.json({ error: 'Enter a 10-digit number.' }, { status: 400 });
    if (!b.designUrl) return NextResponse.json({ error: 'Upload your design first.' }, { status: 400 });

    const total = product.price * qty;
    const advance = product.advance * qty;

    const { data: order, error } = await supabaseAdmin()
      .from('orders')
      .insert({
        event_id: await activeEventId(),
        customer_name: name,
        product_id: product.id,
        product_name: product.name,
        base_color: color.name,
        size: b.size,
        quantity: qty,
        total_amount: total,
        advance_amount: advance,
        balance_amount: total - advance,
        custom_text: b.customText || null,
        raw_image_url: b.rawUrl || null,
        design_image_url: b.designUrl,
        ai_style: b.aiStyle || null,
        design_category: category,
        status: 'pending_payment',
        stage: 0,
        source: 'web',
      })
      .select('id')
      .single();

    if (error || !order) throw error;

    await supabaseAdmin().from('order_contacts').insert({
      order_id: order.id,
      phone,
      instagram: b.instagram ? String(b.instagram).replace(/^@/, '').trim() || null : null,
      founders_club: b.foundersClub !== false,
    });

    const rzpOrder = await rzp().orders.create({
      amount: advance * 100,
      currency: 'INR',
      receipt: order.id,
      notes: { order_id: order.id, product: product.name, name },
    });

    await supabaseAdmin().from('orders')
      .update({ razorpay_order_id: rzpOrder.id }).eq('id', order.id);

    return NextResponse.json({
      orderId: order.id,
      razorpayOrderId: rzpOrder.id,
      amount: advance * 100,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Could not start payment.' }, { status: 500 });
  }
}
