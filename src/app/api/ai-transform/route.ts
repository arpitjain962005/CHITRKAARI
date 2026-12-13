import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { AI_STYLES, MAX_PREVIEWS, StyleId } from '@/lib/constants';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const FAL_MODEL = 'fal-ai/flux/dev/image-to-image';

function clientIp(req: NextRequest) {
  return (req.headers.get('x-forwarded-for') || '').split(',')[0].trim()
    || req.headers.get('x-real-ip') || 'unknown';
}

export async function POST(req: NextRequest) {
  try {
    const { imageUrl, style, sessionId } = (await req.json()) as {
      imageUrl: string; style: StyleId; sessionId: string;
    };

    if (!imageUrl || !style || !sessionId)
      return NextResponse.json({ error: 'Missing fields.' }, { status: 400 });

    const preset = AI_STYLES.find((s) => s.id === style);
    if (!preset) return NextResponse.json({ error: 'Unknown style.' }, { status: 400 });

    // ---- rate limit: 3 per session, 12 per IP per day -------------------
    const ip = clientIp(req);
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const [{ count: sessionCount }, { count: ipCount }] = await Promise.all([
      supabaseAdmin().from('ai_usage').select('*', { count: 'exact', head: true })
        .eq('session_id', sessionId).gte('created_at', since),
      supabaseAdmin().from('ai_usage').select('*', { count: 'exact', head: true })
        .eq('ip', ip).gte('created_at', since),
    ]);

    if ((sessionCount ?? 0) >= MAX_PREVIEWS)
      return NextResponse.json({ error: 'No AI tries left. Ask the counter for a reset.' }, { status: 429 });
    if ((ipCount ?? 0) >= 12)
      return NextResponse.json({ error: 'Too many generations from this network.' }, { status: 429 });

    // ---- fal.ai ---------------------------------------------------------
    const falRes = await fetch(`https://fal.run/${FAL_MODEL}`, {
      method: 'POST',
      headers: {
        Authorization: `Key ${process.env.FAL_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image_url: imageUrl,
        prompt: preset.prompt,
        strength: style === 'negative' ? 0.78 : 0.68,
        num_inference_steps: 28,
        guidance_scale: 3.5,
        num_images: 1,
        enable_safety_checker: true,
        output_format: 'png',
      }),
    });

    if (!falRes.ok) {
      const detail = await falRes.text();
      console.error('fal error', falRes.status, detail);
      return NextResponse.json({ error: 'AI is busy. Try again in a few seconds.' }, { status: 502 });
    }

    const data = await falRes.json();
    const outUrl: string | undefined = data?.images?.[0]?.url;
    if (!outUrl) return NextResponse.json({ error: 'AI returned nothing.' }, { status: 502 });

    // ---- mirror into our own bucket so the counter always has the file ---
    const bin = await (await fetch(outUrl)).arrayBuffer();
    const path = `ai/${sessionId}/${Date.now()}-${style}.png`;
    const { error: upErr } = await supabaseAdmin().storage
      .from('uploads')
      .upload(path, bin, { contentType: 'image/png', upsert: true });
    if (upErr) console.error('storage mirror failed', upErr);

    const stored = supabaseAdmin().storage.from('uploads').getPublicUrl(path).data.publicUrl;

    await supabaseAdmin().from('ai_usage').insert({ session_id: sessionId, ip, style });

    return NextResponse.json({
      url: upErr ? outUrl : stored,
      triesLeft: Math.max(0, MAX_PREVIEWS - ((sessionCount ?? 0) + 1)),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Transform failed.' }, { status: 500 });
  }
}
