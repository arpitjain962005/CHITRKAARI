import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { isCounterAuthed } from '@/lib/counter-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Streams the raw design file (no mockup, no shirt) as a download. */
export async function GET(req: NextRequest) {
  if (!isCounterAuthed()) return NextResponse.json({ error: 'Locked' }, { status: 401 });

  const token = req.nextUrl.searchParams.get('token');
  if (!token) return NextResponse.json({ error: 'No token.' }, { status: 400 });

  const { data: order } = await supabaseAdmin()
    .from('orders').select('design_image_url, token').eq('token', token).single();

  if (!order?.design_image_url)
    return NextResponse.json({ error: 'No artwork on file.' }, { status: 404 });

  const upstream = await fetch(order.design_image_url);
  if (!upstream.ok) return NextResponse.json({ error: 'Fetch failed.' }, { status: 502 });

  const ext = order.design_image_url.split('.').pop()?.split('?')[0] || 'png';
  return new NextResponse(upstream.body, {
    headers: {
      'Content-Type': upstream.headers.get('content-type') || 'image/png',
      'Content-Disposition': `attachment; filename="${order.token}-print.${ext}"`,
      'Cache-Control': 'no-store',
    },
  });
}
