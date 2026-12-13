import crypto from 'crypto';
import { cookies } from 'next/headers';

export const COUNTER_COOKIE = 'ctb_counter';

export function counterToken() {
  return crypto
    .createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY!)
    .update(`counter:${process.env.COUNTER_PIN}`)
    .digest('hex');
}

export function isCounterAuthed() {
  const c = cookies().get(COUNTER_COOKIE)?.value;
  if (!c) return false;
  const expected = counterToken();
  return c.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(c), Buffer.from(expected));
}
