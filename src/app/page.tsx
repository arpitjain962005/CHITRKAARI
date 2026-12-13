'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import imageCompression from 'browser-image-compression';
import { ArrowRight, Check, Loader2, Upload } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase-browser';
import { getSessionId, getAiTriesUsed, bumpAiTries } from '@/lib/session';
import { AI_STYLES, COLORS, MAX_PREVIEWS, PRODUCTS, QTYS, SIZES, StyleId } from '@/lib/constants';
import StudioCanvas from '@/components/StudioCanvas';

declare global { interface Window { Razorpay: any } }

const ICON = { size: 17, strokeWidth: 1.5 } as const;

export default function Home() {
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [productId, setProductId] = useState(PRODUCTS[1].id); // photo tee is the hero product
  const [colorId, setColorId] = useState<string>(COLORS[0].id);
  const [size, setSize] = useState<string>('M');
  const [qty, setQty] = useState(1);

  const [rawUrl, setRawUrl] = useState<string | null>(null);
  const [designUrl, setDesignUrl] = useState<string | null>(null);
  const [aiStyle, setAiStyle] = useState<StyleId | null>(null);
  const [customText, setCustomText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [previewsLeft, setPreviewsLeft] = useState(MAX_PREVIEWS);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [instagram, setInstagram] = useState('');
  const [club, setClub] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);

  const product = PRODUCTS.find((p) => p.id === productId)!;
  const color = COLORS.find((c) => c.id === colorId)!;
  const total = product.price * qty;
  const advance = product.advance * qty;
  const due = total - advance;

  const semi = product.semi === true;
  const designCategory = semi ? 'name_number' : (aiStyle ?? 'custom_photo');

  const canContinue = useMemo(() => {
    if (step === 1) return true;
    if (step === 2) return semi ? customText.trim().length > 0 : Boolean(designUrl);
    return name.trim().length >= 2 && phone.replace(/\D/g, '').length === 10;
  }, [step, semi, designUrl, customText, name, phone]);

  async function handleFile(file: File) {
    setError(null); setUploading(true);
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 1.4, maxWidthOrHeight: 2048, useWebWorker: true, fileType: 'image/jpeg',
      });
      const path = `raw/${getSessionId()}/${Date.now()}.jpg`;
      const { error: upErr } = await supabaseBrowser().storage
        .from('uploads').upload(path, compressed, { contentType: 'image/jpeg', upsert: true });
      if (upErr) throw upErr;
      const url = supabaseBrowser().storage.from('uploads').getPublicUrl(path).data.publicUrl;
      setRawUrl(url); setDesignUrl(url); setAiStyle(null);
      setPreviewsLeft(Math.max(0, MAX_PREVIEWS - getAiTriesUsed()));
    } catch {
      setError('Upload failed, try a smaller photo.');
    } finally { setUploading(false); }
  }

  async function runStyle(style: StyleId) {
    if (!rawUrl || aiBusy) return;
    if (previewsLeft <= 0) { setError('No previews left on this phone.'); return; }
    setError(null); setAiBusy(true);
    try {
      const res = await fetch('/api/ai-transform', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: rawUrl, style, sessionId: getSessionId() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI failed');
      bumpAiTries(); setDesignUrl(data.url); setAiStyle(style);
      setPreviewsLeft(data.triesLeft ?? previewsLeft - 1);
    } catch (e: any) {
      setError(e.message || 'AI is busy, try again.');
    } finally { setAiBusy(false); }
  }

  function loadRazorpay(): Promise<boolean> {
    return new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.body.appendChild(s);
    });
  }

  async function pay() {
    setError(null); setPaying(true);
    try {
      if (!(await loadRazorpay())) throw new Error('Payment window blocked. Check your network.');

      const res = await fetch('/api/create-order', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId, colorId, size, quantity: qty, name: name.trim(), phone, instagram,
          foundersClub: club, rawUrl, designUrl, aiStyle, designCategory, customText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: 'INR',
        name: 'Scan, Customize & Pick Up',
        description: `${product.name} · 50% advance`,
        order_id: data.razorpayOrderId,
        prefill: { name: name.trim(), contact: phone },
        theme: { color: '#C82333' },
        handler: async (r: any) => {
          const v = await fetch('/api/verify-payment', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: data.orderId, ...r }),
          });
          const out = await v.json();
          if (!v.ok) { setError(out.error || 'Payment check failed.'); setPaying(false); return; }
          router.push(`/track/${out.token}`);
        },
        modal: { ondismiss: () => setPaying(false) },
      }).open();
    } catch (e: any) {
      setError(e.message || 'Could not start payment.');
      setPaying(false);
    }
  }

  return (
    <main className="min-h-dvh pb-[132px]">
      <header className="px-5 pt-6 pb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-[21px] font-bold tracking-[-0.02em] leading-tight">
              Make it. Wear it.
            </h1>
            <p className="text-[13px] text-muted mt-1">Four minutes from here to wearing it.</p>
          </div>
          <span className="badge-live shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-amber animate-pulse" /> Live
          </span>
        </div>

        <div className="flex gap-1.5 mt-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className={`h-[3px] flex-1 rounded-full transition-colors duration-300 ${
              n < step ? 'bg-ink' : n === step ? 'bg-crimson' : 'bg-hairline'}`} />
          ))}
        </div>
        <p className="label mt-2.5">
          {step}/3 · {step === 1 ? 'Apparel & fit' : step === 2 ? 'Studio' : 'Checkout'}
        </p>
      </header>

      <div className="px-5 space-y-7 animate-rise" key={step}>
        {step === 1 && (
          <>
            <section className="space-y-2">
              {PRODUCTS.map((p) => {
                const on = p.id === productId;
                return (
                  <button key={p.id} onClick={() => setProductId(p.id)}
                    className={`w-full card p-4 text-left flex items-center justify-between transition-colors ${
                      on ? 'border-ink' : ''}`}>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold tracking-[-0.01em]">{p.name}</span>
                      <span className="block text-[13px] text-muted mt-0.5">{p.note}</span>
                    </span>
                    <span className="text-right shrink-0 pl-3">
                      <span className="block num text-[15px] font-semibold">₹{p.price}</span>
                      <span className="block num text-2xs text-muted mt-0.5">₹{p.advance} now</span>
                    </span>
                  </button>
                );
              })}
            </section>

            <section>
              <p className="label mb-3">Colour · <span className="normal-case tracking-normal text-ink font-medium">{color.name}</span></p>
              <div className="flex gap-4">
                {COLORS.map((c) => (
                  <button key={c.id} onClick={() => setColorId(c.id)} aria-label={c.name}
                    className="w-11 h-11 rounded-full grid place-items-center transition-all"
                    style={{
                      background: c.hex,
                      border: '1px solid #EAEAEA',
                      boxShadow: c.id === colorId ? `0 0 0 2px #FAFAFA, 0 0 0 3.5px ${c.ring}` : 'none',
                    }}>
                    {c.id === colorId && (
                      <Check {...ICON} size={15}
                        color={c.id === 'black' ? '#fff' : '#111'} />
                    )}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-4">
              <div>
                <p className="label mb-2">Size</p>
                <div className="segment">
                  {SIZES.map((s) => (
                    <button key={s} onClick={() => setSize(s)}
                      className={`segment-opt ${s === size ? 'segment-on' : ''}`}>{s}</button>
                  ))}
                </div>
              </div>
              <div>
                <p className="label mb-2">Quantity</p>
                <div className="segment">
                  {QTYS.map((q) => (
                    <button key={q} onClick={() => setQty(q)}
                      className={`segment-opt num ${q === qty ? 'segment-on' : ''}`}>
                      {q === 3 ? '3+' : q}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {step === 2 && (
          <>
            <StudioCanvas
              colorHex={color.hex}
              imageUrl={designUrl}
              customText={customText}
              busy={aiBusy || uploading}
              jacket={product.jacket}
              semi={semi}
              onPick={() => fileRef.current?.click()}
            />

            <input ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />

            {!semi && <button onClick={() => fileRef.current?.click()} disabled={uploading}
              className={designUrl ? 'btn-ghost w-full -mt-3' : 'btn-dark w-full -mt-3'}>
              {uploading
                ? <><Loader2 {...ICON} className="animate-spin" /> Uploading</>
                : <><Upload {...ICON} /> {designUrl ? 'Change photo' : 'Upload your photo'}</>}
            </button>}

            {rawUrl && !semi && (
              <section>
                <div className="flex items-center justify-between mb-2.5">
                  <p className="label">AI styles</p>
                  <span className="num text-2xs text-muted">{previewsLeft}/{MAX_PREVIEWS} free tries</span>
                </div>
                <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5">
                  {AI_STYLES.map((s) => (
                    <button key={s.id} onClick={() => runStyle(s.id)}
                      disabled={aiBusy || previewsLeft <= 0}
                      className={`h-10 px-4 rounded-full border text-[14px] font-medium shrink-0
                        transition-colors disabled:opacity-35 ${
                        aiStyle === s.id
                          ? 'bg-ink text-white border-ink'
                          : 'bg-surface border-hairline text-ink'}`}>
                      {s.label}
                    </button>
                  ))}
                </div>
                {aiStyle && (
                  <button onClick={() => { setDesignUrl(rawUrl); setAiStyle(null); }}
                    className="text-2xs text-muted mt-2.5">USE ORIGINAL PHOTO</button>
                )}
                <p className="text-[12px] text-muted mt-3 leading-relaxed">
                  Generated with AI. The real print comes out sharper than this preview.
                </p>
              </section>
            )}

            <section>
              <p className="label mb-2">Name or number on garment <span className="normal-case tracking-normal font-normal">(optional)</span></p>
              <input className="field num uppercase" maxLength={18} value={customText}
                onChange={(e) => setCustomText(e.target.value)} placeholder="ARPIT 07" />
            </section>
          </>
        )}

        {step === 3 && (
          <>
            <section className="space-y-3">
              <div>
                <p className="label mb-2">First name</p>
                <input className="field" value={name} onChange={(e) => setName(e.target.value)}
                  placeholder="Adyasha" autoComplete="given-name" />
              </div>
              <div>
                <p className="label mb-2">WhatsApp number</p>
                <input className="field num" inputMode="numeric" maxLength={10} value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit number" autoComplete="tel" />
              </div>
              <div>
                <p className="label mb-2">Instagram <span className="normal-case tracking-normal font-normal">(optional)</span></p>
                <input className="field" value={instagram}
                  onChange={(e) => setInstagram(e.target.value)} placeholder="@handle" />
              </div>
            </section>

            <button onClick={() => setClub(!club)}
              className="w-full card p-4 flex items-start gap-3 text-left">
              <span className={`w-5 h-5 rounded-md grid place-items-center shrink-0 mt-0.5 border transition-colors ${
                club ? 'bg-ink border-ink' : 'border-hairline bg-surface'}`}>
                {club && <Check size={13} strokeWidth={2.5} color="#fff" />}
              </span>
              <span>
                <span className="block text-[14px] font-semibold">Join the OG Founder&apos;s Club</span>
                <span className="block text-[13px] text-muted mt-0.5 leading-relaxed">
                  First look at drops and a code for the online store.
                </span>
              </span>
            </button>

            <section className="card p-4 space-y-2.5">
              <Row k={`${product.name} × ${qty}`} v={`₹${total}`} />
              <Row k={`${color.name} · ${size}`} v={semi ? 'Name print' : aiStyle ? `${aiStyle} style` : 'Custom photo'} muted />
            </section>
          </>
        )}

        {error && (
          <p className="text-[13px] text-crimson bg-[#FDF2F3] border border-crimson/20 rounded-xl2 px-4 py-3">
            {error}
          </p>
        )}
      </div>

      {/* sticky checkout bar */}
      <div className="fixed bottom-0 inset-x-0 border-t border-hairline bg-canvas/92 backdrop-blur-xl
                      px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between text-[13px] mb-2.5">
          <span className="text-muted">Total <span className="num text-ink font-semibold">₹{total}</span></span>
          <span className="text-muted">Due now <span className="num text-ink font-semibold">₹{advance}</span></span>
          <span className="text-muted">At pickup <span className="num text-ink font-semibold">₹{due}</span></span>
        </div>
        <div className="flex items-center gap-2.5">
          {step > 1 && (
            <button onClick={() => setStep(step - 1)} className="btn-ghost w-[88px] shrink-0">Back</button>
          )}
          {step < 3 ? (
            <button className="btn-dark flex-1" disabled={!canContinue} onClick={() => setStep(step + 1)}>
              Continue <ArrowRight {...ICON} />
            </button>
          ) : (
            <button className="btn-cta flex-1" disabled={!canContinue || paying} onClick={pay}>
              {paying
                ? <><Loader2 {...ICON} className="animate-spin" /> Opening UPI</>
                : <>Pay <span className="num">₹{advance}</span> & start printing <ArrowRight {...ICON} /></>}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

function Row({ k, v, muted }: { k: string; v: string; muted?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className={`text-[14px] ${muted ? 'text-muted' : ''}`}>{k}</span>
      <span className={`text-[14px] num ${muted ? 'text-muted capitalize' : 'font-semibold'}`}>{v}</span>
    </div>
  );
}
