'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import confetti from 'canvas-confetti';
import { supabaseBrowser } from '@/lib/supabase-browser';
import { ADDONS, BASE_MINS, MINS_PER_ORDER, STAGES } from '@/lib/constants';
import type { OrderRow } from '@/lib/types';

export default function TrackPage({ params }: { params: { token: string } }) {
  const token = decodeURIComponent(params.token).toUpperCase();
  const [order, setOrder] = useState<OrderRow | null>(null);
  const [ahead, setAhead] = useState(0);
  const [secs, setSecs] = useState<number | null>(null);
  const [notFound, setNotFound] = useState(false);
  const celebrated = useRef(false);

  const loadAhead = useCallback(async (o: OrderRow) => {
    const { count } = await supabaseBrowser()
      .from('orders').select('id', { count: 'exact', head: true })
      .eq('order_date', o.order_date).eq('status', 'paid_advance')
      .gte('stage', 1).lte('stage', 4).lt('created_at', o.created_at);
    const n = count ?? 0;
    setAhead(n);
    setSecs(Math.round((n * MINS_PER_ORDER + BASE_MINS) * 60));
  }, []);

  useEffect(() => {
    let active = true;
    const fetchOrder = async () => {
      const { data } = await supabaseBrowser().from('orders').select('*').eq('token', token).single();
      if (!active) return;
      if (!data) { setNotFound(true); return; }
      setOrder(data as OrderRow);
      loadAhead(data as OrderRow);
    };
    fetchOrder();

    const channel = supabaseBrowser()
      .channel(`order-${token}`)
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `token=eq.${token}` },
        (p) => { const n = p.new as OrderRow; setOrder(n); loadAhead(n); })
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => setOrder((o) => { if (o) loadAhead(o); return o; }))
      .subscribe();

    // safety net for patchy venue wifi dropping the socket
    const poll = setInterval(fetchOrder, 15000);
    return () => { active = false; supabaseBrowser().removeChannel(channel); clearInterval(poll); };
  }, [token, loadAhead]);

  const stage = order?.stage ?? 0;
  const done = (order?.status === 'done' || order?.status === 'collected') || stage >= 5;

  // live countdown
  useEffect(() => {
    if (done || secs === null) return;
    const t = setInterval(() => setSecs((s) => (s === null ? s : Math.max(0, s - 1))), 1000);
    return () => clearInterval(t);
  }, [done, secs === null]);

  useEffect(() => {
    if (done && !celebrated.current) {
      celebrated.current = true;
      confetti({ particleCount: 80, spread: 64, origin: { y: 0.28 }, scalar: 0.85,
        colors: ['#C82333', '#D97706', '#111111'] });
      navigator.vibrate?.([35, 55, 35]);
    }
  }, [done]);

  const clock = secs === null ? '--:--'
    : `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;

  if (notFound) return (
    <main className="min-h-dvh grid place-items-center px-6 text-center">
      <div>
        <p className="text-[16px] font-semibold">Token {token} not found</p>
        <p className="text-[13px] text-muted mt-1">The counter can look it up for you.</p>
      </div>
    </main>
  );

  if (!order) return (
    <main className="min-h-dvh px-5 pt-8 space-y-3">
      <div className="skeleton h-[108px] rounded-xl2" />
      <div className="skeleton h-72 rounded-xl2" />
    </main>
  );

  return (
    <main className="min-h-dvh pb-14">
      {/* ticket stub */}
      <section className="px-5 pt-7">
        <div className="ticket-stub p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="label">Token</p>
              <p className="num text-[42px] font-semibold leading-none mt-1.5">{order.token}</p>
              <p className="text-[14px] text-muted mt-2">{order.customer_name}</p>
            </div>
            <span className={`badge-live ${done ? '' : ''}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-amber animate-pulse" />
              {done ? 'Ready' : 'Printing'}
            </span>
          </div>

          <div className="ticket-perf h-px w-full my-5" />

          <div className="flex items-end justify-between">
            <div>
              <p className="label">{done ? 'Status' : 'Est. wait'}</p>
              <p className="num text-[26px] font-semibold leading-none mt-1.5">
                {done ? 'Ready' : clock}
              </p>
            </div>
            <p className="text-[13px] text-muted">
              {done ? 'Collect at the pickup counter' : <><span className="num">{ahead}</span> ahead of you</>}
            </p>
          </div>
        </div>
      </section>

      {/* progress */}
      <section className="px-5 mt-7">
        <ol className="relative">
          {STAGES.map((s, i) => {
            const state = stage > s.n || (done && s.n <= 5 && stage >= s.n)
              ? (stage > s.n ? 'done' : 'active')
              : stage === s.n ? 'active' : 'todo';
            const isDone = stage > s.n;
            return (
              <li key={s.key} className="flex gap-3.5 pb-6 last:pb-0 relative">
                {i < STAGES.length - 1 && (
                  <span className={`absolute left-[11px] top-6 bottom-0 w-px ${
                    isDone ? 'bg-ink' : 'bg-hairline'}`} />
                )}
                <span className={`relative z-10 w-[23px] h-[23px] rounded-full grid place-items-center shrink-0 border ${
                  isDone ? 'bg-ink border-ink'
                  : state === 'active' ? 'bg-crimson border-crimson'
                  : 'bg-surface border-hairline'}`}>
                  {isDone ? <Check size={13} strokeWidth={2.5} color="#fff" />
                    : state === 'active' ? <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    : <span className="w-1.5 h-1.5 rounded-full bg-hairline" />}
                </span>
                <div className="pt-[1px]">
                  <p className={`text-[15px] ${state === 'todo' ? 'text-muted' : 'font-semibold tracking-[-0.01em]'}`}>
                    {s.title}
                  </p>
                  {state !== 'todo' && <p className="text-[13px] text-muted mt-0.5">{s.sub}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* order line */}
      <section className="px-5 mt-2">
        <div className="card p-4 space-y-2.5">
          <div className="flex justify-between text-[14px]">
            <span className="text-muted">{order.product_name} × {order.quantity}</span>
            <span>{order.base_color} · {order.size}</span>
          </div>
          <div className="h-px bg-hairline" />
          <div className="flex justify-between text-[14px]">
            <span className="text-muted">Paid</span>
            <span className="num">₹{order.advance_amount}</span>
          </div>
          <div className="flex justify-between text-[14px]">
            <span className="text-muted">Due at pickup</span>
            <span className="num font-semibold">₹{order.balance_amount}</span>
          </div>
        </div>
      </section>

      {/* while you wait */}
      <section className="mt-7">
        <div className="px-5">
          <div className="card px-4 py-3">
            <p className="text-[13.5px] leading-relaxed">
              Grab food next door, this page updates live when{' '}
              <span className="num font-semibold">{order.token}</span> is ready.
            </p>
          </div>
        </div>

        <p className="label px-5 mt-6 mb-2.5">More from the booth</p>
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar px-5 pb-1">
          {ADDONS.map((a) => (
            <div key={a.name} className="card p-4 w-[168px] shrink-0">
              <p className="text-[14px] font-semibold tracking-[-0.01em] leading-snug">{a.name}</p>
              <p className="text-[12.5px] text-muted mt-1">{a.note}</p>
              <p className={`num text-[14px] mt-3 ${a.offer ? 'text-crimson font-semibold' : 'font-semibold'}`}>
                {a.offer ? `−₹${a.price}` : `₹${a.price}`}
              </p>
            </div>
          ))}
        </div>

        <p className="text-[12.5px] text-muted px-5 mt-4 leading-relaxed">
          Tag {process.env.NEXT_PUBLIC_BRAND_HANDLE || '@ourbrand'} in your story wearing this
          for ₹100 off the next drop.
        </p>
      </section>
    </main>
  );
}
