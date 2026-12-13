'use client';

import { useState } from 'react';

export default function PinGate({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function unlock() {
    setErr(null); setBusy(true);
    const res = await fetch('/api/counter/auth', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    });
    setBusy(false);
    if (!res.ok) { setErr('Wrong PIN.'); setPin(''); return; }
    onUnlock();
  }

  return (
    <main className="min-h-dvh grid place-items-center px-6">
      <div className="w-full max-w-[300px]">
        <p className="label">Counter</p>
        <h1 className="text-[19px] font-bold tracking-[-0.02em] mt-1">Enter PIN</h1>
        <input
          className="field num mt-4 text-center tracking-[0.5em] text-[18px]"
          inputMode="numeric" maxLength={4} value={pin} autoFocus
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          onKeyDown={(e) => e.key === 'Enter' && pin.length === 4 && unlock()}
          placeholder="••••" />
        {err && <p className="text-[13px] text-crimson mt-2">{err}</p>}
        <button className="btn-dark w-full mt-3" onClick={unlock} disabled={pin.length < 4 || busy}>
          Unlock
        </button>
      </div>
    </main>
  );
}
