'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BarChart3, Download, Loader2, Plus, RefreshCw, X } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase-browser';
import { COLORS, PRODUCTS, SIZES, STAGES } from '@/lib/constants';
import type { CounterOrder } from '@/lib/types';
import PinGate from '@/components/PinGate';

const ICON = { size: 16, strokeWidth: 1.5 } as const;

const NEXT_LABEL: Record<number, string> = {
  1: 'Printer heating',
  2: 'Almost there',
  3: 'Packaging',
  4: 'Mark done',
  5: 'Collected',
};

export default function CounterPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [orders, setOrders] = useState<CounterOrder[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch('/api/counter/orders', { cache: 'no-store' });
    if (res.status === 401) { setAuthed(false); setLoading(false); return; }
    const data = await res.json();
    setOrders(data.orders ?? []);
    setAuthed(true);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!authed) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [authed]);

  async function advance(o: CounterOrder) {
    const to = o.status === 'done' ? 6 : o.stage + 1;
    setBusyId(o.id);
    setOrders((prev) => prev.map((x) => x.id === o.id
      ? { ...x, stage: Math.min(5, to), status: to === 6 ? 'collected' : to === 5 ? 'done' : x.status }
      : x));
    await fetch('/api/counter/advance', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: o.id, to }),
    });
    setBusyId(null);
    load();
  }

  if (authed === null) return <main className="min-h-dvh grid place-items-center"><Loader2 className="animate-spin text-muted" /></main>;
  if (!authed) return <PinGate onUnlock={load} />;

  const active = orders.filter((o) => o.status !== 'collected');
  const collected = orders.filter((o) => o.status === 'collected');

  return (
    <main className="min-h-dvh px-4 sm:px-6 py-6 max-w-5xl mx-auto">
      <header className="flex items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="text-[19px] font-bold tracking-[-0.02em]">Queue</h1>
          <p className="text-[13px] text-muted mt-0.5">
            <span className="num">{active.length}</span> active ·{' '}
            <span className="num">{collected.length}</span> collected today
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-ghost h-10 w-10 px-0" onClick={load} aria-label="Refresh">
            <RefreshCw {...ICON} className={loading ? 'animate-spin' : ''} />
          </button>
          <Link href="/counter/analytics" className="btn-ghost h-10 px-3">
            <BarChart3 {...ICON} /> <span className="hidden sm:inline">Analytics</span>
          </Link>
          <button className="btn-dark h-10" onClick={() => setShowManual(true)}>
            <Plus {...ICON} /> Walk-in
          </button>
        </div>
      </header>

      <div className="space-y-2">
        {active.map((o) => (
          <article key={o.id} className="card p-3 flex items-center gap-3">
            {o.design_image_url
              ? <img src={o.design_image_url} alt=""
                  className="w-12 h-12 rounded-lg object-cover border border-hairline shrink-0" />
              : <div className="w-12 h-12 rounded-lg bg-[#F4F4F4] shrink-0" />}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="num text-[17px] font-semibold leading-none">{o.token}</span>
                <span className="text-[14px] font-medium truncate">{o.customer_name}</span>
                {o.source === 'walkin' && (
                  <span className="text-2xs text-muted border border-hairline rounded px-1.5 py-0.5 shrink-0">
                    WALK-IN
                  </span>
                )}
              </div>
              <p className="text-[12.5px] text-muted mt-0.5 truncate">
                {o.product_name} · {o.base_color} · {o.size} × {o.quantity}
                {o.custom_text ? ` · ${o.custom_text}` : ''}
              </p>
              <p className="text-[12.5px] mt-0.5">
                <a href={`tel:${o.phone}`} className="num text-muted">{o.phone}</a>
                <span className="mx-2 text-hairline">|</span>
                <span className="num text-muted">₹{o.advance_amount} paid</span>
                <span className="mx-1 text-muted">/</span>
                <span className="num font-semibold">₹{o.balance_amount} due</span>
              </p>
              <div className="flex gap-1 mt-2 max-w-[260px]">
                {STAGES.map((s) => (
                  <span key={s.n} className={`h-[3px] flex-1 rounded-full ${
                    o.stage > s.n ? 'bg-ink' : o.stage === s.n ? 'bg-crimson' : 'bg-hairline'}`} />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a className="btn-ghost h-10 w-10 px-0" href={`/api/counter/print?token=${o.token}`}
                 title="Download print PNG">
                <Download {...ICON} />
              </a>
              <button
                className={`${o.status === 'done' ? 'btn-ghost' : 'btn-dark'} h-10 px-3 text-[13.5px] min-w-[132px]`}
                onClick={() => advance(o)} disabled={busyId === o.id}>
                {busyId === o.id
                  ? <Loader2 {...ICON} className="animate-spin" />
                  : <>{NEXT_LABEL[o.status === 'done' ? 5 : o.stage] ?? 'Advance'} <ArrowRight size={14} strokeWidth={1.5} /></>}
              </button>
            </div>
          </article>
        ))}
      </div>

      {active.length === 0 && <p className="text-[14px] text-muted mt-12 text-center">Queue is clear.</p>}

      {collected.length > 0 && (
        <section className="mt-8">
          <p className="label mb-2.5">Collected</p>
          <div className="flex flex-wrap gap-1.5">
            {collected.map((o) => (
              <span key={o.id} className="text-2xs border border-hairline rounded px-2 py-1 text-muted bg-surface">
                <span className="num">{o.token}</span> · {o.customer_name}
              </span>
            ))}
          </div>
        </section>
      )}

      {showManual && <ManualModal onClose={() => { setShowManual(false); load(); }} />}
    </main>
  );
}

function ManualModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [productId, setProductId] = useState(PRODUCTS[0].id);
  const [color, setColor] = useState<string>(COLORS[0].name);
  const [size, setSize] = useState('M');
  const [qty, setQty] = useState(1);
  const [designUrl, setDesignUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [issued, setIssued] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setUploading(true);
    const path = `walkin/${Date.now()}-${file.name.replace(/[^\w.-]/g, '')}`;
    const { error } = await supabaseBrowser().storage.from('uploads').upload(path, file, { upsert: true });
    if (!error) setDesignUrl(supabaseBrowser().storage.from('uploads').getPublicUrl(path).data.publicUrl);
    else setErr('Upload failed.');
    setUploading(false);
  }

  async function save() {
    setErr(null); setSaving(true);
    const res = await fetch('/api/counter/manual', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, productId, color, size, quantity: qty, designUrl }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) { setErr(data.error || 'Failed.'); return; }
    setIssued(data.token);
  }

  return (
    <div className="fixed inset-0 z-50 bg-ink/20 backdrop-blur-sm grid place-items-end sm:place-items-center">
      <div className="w-full sm:max-w-[400px] bg-surface border border-hairline rounded-t-xl2 sm:rounded-xl2 p-5 max-h-[92dvh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[16px] font-bold tracking-[-0.02em]">Walk-in order</h2>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-lg" aria-label="Close">
            <X {...ICON} size={18} />
          </button>
        </div>

        {issued ? (
          <div className="text-center py-8">
            <p className="label">Token issued</p>
            <p className="num text-[42px] font-semibold tracking-tight mt-1.5">{issued}</p>
            <p className="text-[13px] text-muted mt-2">Tracker at /track/{issued}</p>
            <button className="btn-dark w-full mt-6" onClick={onClose}>Done</button>
          </div>
        ) : (
          <div className="space-y-3">
            <input className="field" placeholder="First name" value={name}
              onChange={(e) => setName(e.target.value)} />
            <input className="field num" placeholder="10-digit phone" inputMode="numeric" maxLength={10}
              value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} />
            <select className="field" value={productId} onChange={(e) => setProductId(e.target.value as any)}>
              {PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.name}, ₹{p.price}</option>)}
            </select>
            <div className="flex gap-2.5">
              <select className="field flex-1" value={color} onChange={(e) => setColor(e.target.value)}>
                {COLORS.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
              <select className="field w-20" value={size} onChange={(e) => setSize(e.target.value)}>
                {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <input className="field num w-20 text-center" type="number" min={1} max={5} value={qty}
                onChange={(e) => setQty(Number(e.target.value))} />
            </div>

            <input ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            <button className="btn-ghost w-full" onClick={() => fileRef.current?.click()}>
              {uploading ? <><Loader2 {...ICON} className="animate-spin" /> Uploading</>
                : designUrl ? 'Artwork attached' : 'Attach artwork'}
            </button>

            {err && <p className="text-[13px] text-crimson">{err}</p>}

            <button className="btn-cta w-full" onClick={save}
              disabled={saving || name.length < 2 || phone.length !== 10}>
              {saving ? <Loader2 {...ICON} className="animate-spin" /> : 'Issue token'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
