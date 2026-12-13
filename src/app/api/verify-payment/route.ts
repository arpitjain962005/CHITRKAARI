import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabaseAdmin } from '@/lib/supabase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const {
      orderId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = await req.json();

    if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature)
      return NextResponse.json({ error: 'Missing payment fields.' }, { status: 400 });

    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const ok =
      expected.length === razorpay_signature.length &&
      crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpay_signature));

    if (!ok) return NextResponse.json({ error: 'Signature mismatch.' }, { status: 400 });

    const { data: order } = await supabaseAdmin()
      .from('orders')
      .select('id, customer_name, token, razorpay_order_id')
      .eq('id', orderId)
      .single();

    if (!order || order.razorpay_order_id !== razorpay_order_id)
      return NextResponse.json({ error: 'Order mismatch.' }, { status: 400 });

    await supabaseAdmin().from('orders')
      .update({ razorpay_payment_id })
      .eq('id', orderId);

    const { data: token, error } = await supabaseAdmin().rpc('issue_token', {
      p_order_id: orderId,
      p_first_name: order.customer_name,
    });
    if (error) throw error;

    return NextResponse.json({ token });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Verification failed.' }, { status: 500 });
  }
}
