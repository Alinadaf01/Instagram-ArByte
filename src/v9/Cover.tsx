import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {loadFonts} from '../lib/fonts';

loadFonts();

// Cover for reel #9 in the reel's own neo-brutalist look: cream graph paper,
// the presenter's frame (no grade) in a tilted ink card with the head
// breaking out of its top edge, the headline above the head, and the hook's
// real scoreboard (4,583 vs 1,511). Everything sits inside the 4:5 grid band
// (285–1635) so the profile grid crop keeps it.
const INK = '#17111F';
const CREAM = '#FFF8EC';
const PAPER = '#F3ECDF';
const GOLD = '#FFBE3B';
const RED = '#FF4D3D';
const CLAUDE = '#D97757';
const brut = (bg: string, sh = 10, r = 26): React.CSSProperties => ({background: bg, border: `6px solid ${INK}`, borderRadius: r, boxShadow: `${sh}px ${sh}px 0 ${INK}`});

const FACE = {x: 575, y: 960};
const CARD = {x: 130, y: 800, w: 820, h: 740, rot: -3, s: 1.02, ax: 410, ay: 102};

const Mark: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="-50 -50 100 100">
    {Array.from({length: 10}, (_, i) => (
      <rect key={i} x={-5} y={-46} width={10} height={40} rx={5} fill={CLAUDE} transform={`rotate(${i * 36 + (i % 2) * 8})`} />
    ))}
  </svg>
);

export const AnalysisCover: React.FC = () => {
  const vid: React.CSSProperties = {position: 'absolute', left: CARD.ax - FACE.x * CARD.s, top: CARD.ay - FACE.y * CARD.s, width: 1080 * CARD.s, height: 1920 * CARD.s};
  return (
    <AbsoluteFill
      style={{
        fontFamily: "'Vazirmatn', sans-serif",
        background: PAPER,
        backgroundImage: 'linear-gradient(rgba(23,17,31,0.07) 2px, transparent 2px), linear-gradient(90deg, rgba(23,17,31,0.07) 2px, transparent 2px)',
        backgroundSize: '60px 60px',
      }}
    >
      {/* headline above the head */}
      <div dir="rtl" style={{position: 'absolute', top: 300, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <div style={{...brut(INK, 0, 999), display: 'flex', alignItems: 'center', gap: 12, padding: '6px 28px 6px 18px', fontSize: 40, fontWeight: 900, color: CREAM}}>
          <Mark size={46} /> آمار پیجم رو دادم به <span style={{direction: 'ltr'}}>Claude</span>
        </div>
        <div style={{marginTop: 22, fontSize: 124, fontWeight: 900, color: INK, lineHeight: 1.15, display: 'flex', alignItems: 'center', gap: 22}}>
          <span>۳ تا</span>
          <span style={{...brut(RED, 9, 22), padding: '0 26px', color: CREAM, transform: 'rotate(-2deg)', lineHeight: 1.2}}>اشتباهم</span>
        </div>
        <div style={{marginTop: 6, fontSize: 96, fontWeight: 900, color: INK, lineHeight: 1.2}}>رو پیدا کرد</div>
      </div>

      {/* the card, head breaking out */}
      <div style={{position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, transform: `rotate(${CARD.rot}deg)`}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: 44, background: INK, transform: 'translate(16px, 16px)'}} />
        <div style={{position: 'absolute', inset: 0, borderRadius: 44, overflow: 'hidden'}}>
          <Img src={staticFile('video9/cover/photo1080.jpg')} style={vid} />
        </div>
        <div style={{position: 'absolute', inset: 0, borderRadius: 44, border: `7px solid ${INK}`}} />
        <div style={{position: 'absolute', inset: 0, clipPath: `inset(-700px -260px ${CARD.h - 9}px -260px)`}}>
          <Img src={staticFile('video9/cover/cutout.png')} style={vid} />
        </div>
      </div>

      {/* the hook's scoreboard, real numbers */}
      <div dir="rtl" style={{position: 'absolute', left: 54, top: 1300, width: 470, ...brut(CREAM, 10, 26), padding: '18px 22px', transform: 'rotate(3deg)', display: 'flex', flexDirection: 'column', gap: 12}}>
        {[
          ['بهترین', 4583, GOLD],
          ['بدترین', 1511, RED],
        ].map(([label, v, color]) => (
          <div key={label as string} style={{display: 'flex', alignItems: 'center', gap: 12}}>
            <div style={{width: ((v as number) / 4583) * 230, height: 58, borderRadius: 12, border: `5px solid ${INK}`, background: color as string, display: 'flex', alignItems: 'center', padding: '0 12px', boxSizing: 'border-box', fontSize: 30, fontWeight: 900, color: INK, whiteSpace: 'nowrap', minWidth: 120}}>{label}</div>
            <div style={{fontSize: 56, fontWeight: 900, color: INK}}>{(v as number) === 4583 ? '۴٬۵۸۳' : '۱٬۵۱۱'}</div>
          </div>
        ))}
        <div style={{fontSize: 26, fontWeight: 800, color: 'rgba(23,17,31,0.6)'}}>ویو · چرا این‌قدر فرق؟</div>
      </div>

      {/* CTA banner */}
      <div dir="rtl" style={{position: 'absolute', right: 60, top: 1500, ...brut(GOLD, 10, 22), padding: '8px 28px', fontSize: 46, fontWeight: 900, color: INK, transform: 'rotate(-2deg)'}}>
        پرامپتش رایگان 👇
      </div>
    </AbsoluteFill>
  );
};
