import crypto from 'crypto';
import { cookies } from 'next/headers';

export const COUNTER_COOKIE = 'ctb_counter';

export function counterToken() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.COUNTER_PIN) {
    throw new Error('Counter is not configured. Set COUNTER_PIN and SUPABASE_SERVICE_ROLE_KEY.');
  }
  return crypto
    .createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY!)
    .update(`counter:${process.env.COUNTER_PIN}`)
    .digest('hex');
}

export function isCounterAuthed() {
  const c = cookies().get(COUNTER_COOKIE)?.value;
  if (!c) return false;
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.COUNTER_PIN) return false;
  const expected = counterToken();
  return c.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(c), Buffer.from(expected));
}
