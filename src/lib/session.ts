'use client';
const KEY = 'ctb_session_id';
const AI_KEY = 'ctb_ai_tries';

export function getSessionId(): string {
  if (typeof window === 'undefined') return '';
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)) + Date.now().toString(36);
    localStorage.setItem(KEY, id);
  }
  return id;
}

export function getAiTriesUsed(): number {
  if (typeof window === 'undefined') return 0;
  return Number(localStorage.getItem(AI_KEY) || 0);
}

export function bumpAiTries(): number {
  const n = getAiTriesUsed() + 1;
  localStorage.setItem(AI_KEY, String(n));
  return n;
}
