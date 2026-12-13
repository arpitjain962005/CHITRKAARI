'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import PinGate from '@/components/PinGate';

const ICON = { size: 16, strokeWidth: 1.5 } as const;

type Bucket = Record<string, { units: number; revenue: number }>;
interface Data {
  totals: { orders: number; units: number; gross: number; collected: number; outstanding: number; club: number };
  byProduct: Bucket; byCategory: Bucket; bySize: Bucket; byColor: Bucket; byEvent: Bucket;
}

export default function AnalyticsPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [data, setData] = useState<Data | null>(null);

  async function load() {
    const res = await fetch('/api/counter/analytics', { cache: 'no-store' });
    if (res.status === 401) { setAuthed(false); return; }
    setData(await res.json());
    setAuthed(true);
  }

  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!authed) return;
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [authed]);

  if (authed === null || (authed && !data))
    return <main className="min-h-dvh grid place-items-center"><Loader2 className="animate-spin text-muted" /></main>;
  if (!authed) return <PinGate onUnlock={load} />;

  const t = data!.totals;

  return (
    <main className="min-h-dvh px-4 sm:px-6 py-6 max-w-5xl mx-auto">
      <header className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Link href="/counter" className="btn-ghost h-10 w-10 px-0" aria-label="Back">
            <ArrowLeft {...ICON} />
          </Link>
          <div>
            <h1 className="text-[19px] font-bold tracking-[-0.02em]">Brand data</h1>
            <p className="text-[13px] text-muted mt-0.5">Sell-through across every event</p>
          </div>
        </div>
        <a href="/api/counter/export" className="btn-dark h-10">
          <Download {...ICON} /> <span className="hidden sm:inline">Export OG Club CSV</span>
          <span className="sm:hidden">CSV</span>
        </a>
      </header>

      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mb-7">
        <Stat label="Orders"      value={t.orders} />
        <Stat label="Units"       value={t.units} />
        <Stat label="Gross"       value={`₹${t.gross.toLocaleString('en-IN')}`} />
        <Stat label="Collected"   value={`₹${t.collected.toLocaleString('en-IN')}`} />
        <Stat label="Outstanding" value={`₹${t.outstanding.toLocaleString('en-IN')}`} accent />
        <Stat label="OG Club"     value={t.club} />
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <Table title="By product"  rows={data!.byProduct} />
        <Table title="By design"   rows={data!.byCategory} />
        <Table title="By size"     rows={data!.bySize} />
        <Table title="By colour"   rows={data!.byColor} />
        <Table title="By event"    rows={data!.byEvent} />
      </div>
    </main>
  );
}

function Stat({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div className="card p-3.5">
      <p className="label">{label}</p>
      <p className={`num text-[20px] font-semibold mt-1.5 leading-none ${accent ? 'text-crimson' : ''}`}>
        {value}
      </p>
    </div>
  );
}

function Table({ title, rows }: { title: string; rows: Bucket }) {
  const entries = Object.entries(rows).sort((a, b) => b[1].units - a[1].units);
  const max = Math.max(1, ...entries.map(([, v]) => v.units));

  return (
    <section className="card p-4">
      <p className="label mb-3">{title}</p>
      {entries.length === 0 && <p className="text-[13px] text-muted">No orders yet.</p>}
      <div className="space-y-2.5">
        {entries.map(([k, v]) => (
          <div key={k}>
            <div className="flex items-baseline justify-between gap-3 mb-1">
              <span className="text-[13.5px] capitalize truncate">{k.replace(/_/g, ' ')}</span>
              <span className="text-[13px] text-muted shrink-0">
                <span className="num text-ink font-semibold">{v.units}</span>
                <span className="mx-1.5 text-hairline">|</span>
                <span className="num">₹{v.revenue.toLocaleString('en-IN')}</span>
              </span>
            </div>
            <div className="h-1 rounded-full bg-[#F2F2F2] overflow-hidden">
              <div className="h-full bg-ink rounded-full"
                   style={{ width: `${(v.units / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
