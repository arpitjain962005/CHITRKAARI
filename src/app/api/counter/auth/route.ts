import { NextRequest, NextResponse } from 'next/server';
import { COUNTER_COOKIE, counterToken } from '@/lib/counter-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const { pin } = await req.json();
  if (String(pin) !== String(process.env.COUNTER_PIN))
    return NextResponse.json({ error: 'Wrong PIN.' }, { status: 401 });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(COUNTER_COOKIE, counterToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 16, // one long fest day
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COUNTER_COOKIE);
  return res;
}
