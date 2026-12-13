'use client';

import { useEffect, useRef, useState } from 'react';

interface Props {
  colorHex: string;
  imageUrl: string | null;
  customText: string;
  busy?: boolean;
  jacket?: boolean;
  semi?: boolean;
  onPick: () => void;
}

/**
 * Minimalist garment canvas. Flat vector tee/jacket, no photoreal mockup,
 * which is both lighter on 4G and cleaner to look at. Artwork is dragged with
 * one finger, scaled with the slider or a pinch.
 */
export default function StudioCanvas({
  colorHex, imageUrl, customText, busy, jacket, semi, onPick,
}: Props) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const pinch = useRef<{ dist: number; scale: number } | null>(null);
  const light = colorHex !== '#141414';

  useEffect(() => { setPos({ x: 0, y: 0 }); setScale(1); }, [imageUrl]);

  return (
    <div className="space-y-3">
      <div className="relative w-full aspect-[4/5] rounded-xl2 border border-hairline bg-surface overflow-hidden">
        <svg viewBox="0 0 400 500" className="absolute inset-0 w-full h-full">
          <path
            d={jacket
              ? 'M168 70 L118 88 L74 152 L60 198 L114 224 L130 192 L130 428 Q200 440 270 428 L270 192 L286 224 L340 198 L326 152 L282 88 L232 70 L200 104 Z'
              : 'M166 70 L118 88 L72 152 L58 198 L112 224 L128 192 L128 428 Q200 440 272 428 L272 192 L288 224 L342 198 L328 152 L282 88 L234 70 Q200 102 166 70 Z'}
            fill={colorHex}
            stroke={light ? 'rgba(17,17,17,0.14)' : 'rgba(17,17,17,0.9)'}
            strokeWidth="1.5"
          />
          {jacket && (
            <>
              <line x1="200" y1="104" x2="200" y2="428"
                    stroke={light ? 'rgba(17,17,17,0.16)' : 'rgba(255,255,255,0.22)'} strokeWidth="1.5" />
              <path d="M168 70 L200 104 L232 70" fill="none"
                    stroke={light ? 'rgba(17,17,17,0.16)' : 'rgba(255,255,255,0.22)'} strokeWidth="1.5" />
            </>
          )}
        </svg>

        <div
          onPointerDown={(e) => {
            (e.target as Element).setPointerCapture?.(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, ox: pos.x, oy: pos.y };
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            setPos({
              x: Math.max(-55, Math.min(55, drag.current.ox + e.clientX - drag.current.x)),
              y: Math.max(-55, Math.min(55, drag.current.oy + e.clientY - drag.current.y)),
            });
          }}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
          onTouchMove={(e) => {
            if (e.touches.length !== 2) return;
            const [a, b] = [e.touches[0], e.touches[1]];
            const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
            if (!pinch.current) { pinch.current = { dist, scale }; return; }
            setScale(Math.max(0.5, Math.min(1.8, pinch.current.scale * (dist / pinch.current.dist))));
          }}
          onTouchEnd={() => { pinch.current = null; }}
          className="absolute touch-none select-none"
          style={{ left: '35%', top: '37%', width: '30%', height: '27%',
                   display: semi ? 'none' : undefined }}
        >
          {imageUrl ? (
            <img src={imageUrl} alt="Your design" draggable={false}
              className="w-full h-full object-contain pointer-events-none"
              style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})` }} />
          ) : (
            <button onClick={onPick}
              className="w-full h-full rounded-lg border border-dashed grid place-items-center"
              style={{ borderColor: light ? 'rgba(17,17,17,0.22)' : 'rgba(255,255,255,0.35)' }}>
              <span className="text-2xs" style={{ color: light ? '#666' : 'rgba(255,255,255,0.7)' }}>
                Tap to upload
              </span>
            </button>
          )}
        </div>

        {customText && (
          <div className="absolute left-0 right-0 text-center num font-semibold"
               style={{ top: semi ? '44%' : '70%', color: light ? '#111' : '#fff',
                        fontSize: semi ? 22 : 14, letterSpacing: semi ? '0.1em' : '0.08em' }}>
            {customText.slice(0, 18).toUpperCase()}
          </div>
        )}

        {busy && (
          <div className="absolute inset-0 bg-white/75 backdrop-blur-[2px] grid place-items-center">
            <div className="flex items-center gap-2 text-[13px]">
              <span className="w-1.5 h-1.5 rounded-full bg-crimson animate-pulse" />
              Generating preview
            </div>
          </div>
        )}
      </div>

      {imageUrl && (
        <div className="flex items-center gap-3">
          <span className="label shrink-0">Zoom</span>
          <input type="range" min={0.5} max={1.8} step={0.01} value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            className="w-full accent-ink" />
          <button onClick={() => { setPos({ x: 0, y: 0 }); setScale(1); }}
            className="text-2xs text-muted shrink-0">RESET</button>
        </div>
      )}
    </div>
  );
}
