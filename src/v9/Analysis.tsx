import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Freeze, interpolate, OffthreadVideo, random, Sequence, spring, staticFile, useCurrentFrame} from 'remotion';
import {Check, MessageCircle, Play, Rewind, Send} from 'lucide-react';
import {FPS} from '../config';
import {loadFonts} from '../lib/fonts';
import {clamp} from '../lib/anim';
import {BeatProvider, pulseAt} from '../lib/beat';
import {normalize} from '../lib/timeline';

loadFonts();

// ─────────────────────────────────────────────────────────────────────────
// Reel #9 — scenario 4 «آمار پیجم رو دادم به کلاد؛ ۳ تا اشتباهم رو پیدا کرد»
// A new motion language after #7/#8 (glass panels, HUD, stamps, PiP circle,
// text behind the head): flat neo-brutalist "data editorial" — cream paper,
// ink outlines, hard offset shadows, hand-drawn marker rings. The footage
// itself is a layout element: it shrinks into a tilted card with the head
// breaking out of its top edge (rembg matte), each tip opens on a numeral
// iris, and near the end the reel rewinds itself inside a phone (Freeze).
// Every number is real (Metricool, brand 8015659, read 22 Dec 2026).
// ─────────────────────────────────────────────────────────────────────────

export const V9_MUSIC_START = 63.3; // the drop (≈69.0 s) lands as the analysis starts
const MUSIC_SRC = 'video9/music.mp3';
export const TAIL9 = 0;

const INK = '#17111F';
const CREAM = '#FFF8EC';
const PAPER = '#F3ECDF';
const GOLD = '#FFBE3B';
const VIOLET = '#7C4DFF';
const RED = '#FF4D3D';
const MINT = '#19C68A';
const CLAUDE = '#D97757';

export type Word = {word: string; start: number; end: number; seg: string};
export type Seg = {name: string; start: number; end: number; cuts?: number[]};
export type V9Props = {duration: number; words: Word[]; segments: Seg[]; beats: number[]; downbeats: number[]; hasMusic: boolean; musicStart: number; hasCutout: boolean};

const f = (s: number) => Math.round(s * FPS);
const sp = (frame: number, at: number, damping = 14, stiffness = 160) => spring({frame: frame - at, fps: FPS, config: {damping, stiffness}});
const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const easeInOut = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const fa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);
const faNum = (n: number) => fa(Math.round(n).toLocaleString('en-US')).replace(/,/g, '٬');
const brut = (bg: string, sh = 10, r = 26): React.CSSProperties => ({background: bg, border: `5px solid ${INK}`, borderRadius: r, boxShadow: `${sh}px ${sh}px 0 ${INK}`});

// ── real data (Metricool) ───────────────────────────────────────────────
const BEST = 4583; // «بودجه‌ت چقدره؟», 7 Nov
const WORST = 1511; // «لپ‌تاپ آنلاین می‌خری؟», 1 Nov
// 12 reels before the AI pivot (1–15 Nov, the 158-view gaming repost left out)
const TILES: {t: string; c: string; watch: number; budget?: number}[] = [
  {t: 'خرید آنلاین؟', c: '#C9B6FF', watch: 5.879},
  {t: 'i5 یا i7؟', c: '#9BE7C4', watch: 12.026},
  {t: 'بودجه‌ت چقدره؟', c: GOLD, watch: 10.64, budget: 4583},
  {t: 'پرو ۷ پلاس یا ۵؟', c: '#FFA8C5', watch: 13.298},
  {t: 'پرو ۷ پلاس یا ۵؟', c: '#FFA8C5', watch: 11.838},
  {t: 'بودجه‌ت چقدره؟', c: GOLD, watch: 8.621, budget: 2166},
  {t: 'بودجه‌ت چقدره؟', c: GOLD, watch: 9.232, budget: 1719},
  {t: 'i5 قوی‌تر از i7؟', c: '#8FD3FF', watch: 9.861},
  {t: 'i5 قوی‌تر از i7؟', c: '#8FD3FF', watch: 9.487},
  {t: 'i5 قوی‌تر از i7؟', c: '#8FD3FF', watch: 7.998},
  {t: 'گیمینگ', c: '#FFB38A', watch: 9.61},
  {t: '۴ تست قبل ارسال', c: '#C6F08F', watch: 9.017},
];
const AVG_WATCH = TILES.reduce((s, x) => s + x.watch, 0) / TILES.length; // 9.79 s
const BUDGET = [4583, 2166, 1719];
const SKIP_GAMING = 39; // 39.0 %
const SKIP_REST = 50; // mean of the other 11: 49.5 %

// ── footage layout: full frame ⇄ tilted card ────────────────────────────
const FACE = {x: 575, y: 960}; // eyes, source pixels (head top ≈ 785 in every take)
type Lay = {x: number; y: number; w: number; h: number; rot: number; r: number; s: number; ax: number; ay: number; bw: number};
const FULL = (s: number): Lay => ({x: 0, y: 0, w: 1080, h: 1920, rot: 0, r: 0, s, ax: FACE.x, ay: FACE.y, bw: 0});
const CARD_TOP: Lay = {x: 150, y: 230, w: 780, h: 620, rot: -2.5, r: 40, s: 0.9, ax: 390, ay: 82, bw: 6}; // top edge at the forehead
const CARD_BOT: Lay = {x: 170, y: 1170, w: 740, h: 600, rot: 2, r: 40, s: 0.86, ax: 370, ay: 78, bw: 6};
const mix = (a: Lay, b: Lay, t: number): Lay => ({
  x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t), rot: lerp(a.rot, b.rot, t),
  r: lerp(a.r, b.r, t), s: lerp(a.s, b.s, t), ax: lerp(a.ax, b.ax, t), ay: lerp(a.ay, b.ay, t), bw: lerp(a.bw, b.bw, t),
});

const Footage: React.FC<{lay: Lay; popout: boolean}> = ({lay, popout}) => {
  const vid: React.CSSProperties = {position: 'absolute', left: lay.ax - FACE.x * lay.s, top: lay.ay - FACE.y * lay.s, width: 1080 * lay.s, height: 1920 * lay.s};
  const card = lay.bw > 0.5;
  return (
    <div style={{position: 'absolute', left: lay.x, top: lay.y, width: lay.w, height: lay.h, transform: `rotate(${lay.rot}deg)`}}>
      {card ? <div style={{position: 'absolute', inset: 0, borderRadius: lay.r, background: INK, transform: `translate(${lay.bw * 2.4}px, ${lay.bw * 2.4}px)`}} /> : null}
      <div style={{position: 'absolute', inset: 0, borderRadius: lay.r, overflow: 'hidden', background: INK}}>
        <div style={vid}>
          <OffthreadVideo src={staticFile('video9/edit.mp4')} muted style={{width: '100%', height: '100%'}} />
        </div>
      </div>
      {card ? <div style={{position: 'absolute', inset: 0, borderRadius: lay.r, border: `${lay.bw}px solid ${INK}`}} /> : null}
      {popout && card ? (
        // the head breaks out over the card's top edge
        <div style={{position: 'absolute', inset: 0, clipPath: `inset(-700px -260px ${lay.h - lay.bw - 2}px -260px)`}}>
          <div style={vid}>
            <OffthreadVideo src={staticFile('video9/cutout.webm')} transparent muted style={{width: '100%', height: '100%'}} />
          </div>
        </div>
      ) : null}
    </div>
  );
};

const Paper: React.FC<{opacity?: number}> = ({opacity = 1}) => (
  <AbsoluteFill
    style={{
      opacity,
      background: PAPER,
      backgroundImage: `linear-gradient(rgba(23,17,31,0.07) 2px, transparent 2px), linear-gradient(90deg, rgba(23,17,31,0.07) 2px, transparent 2px)`,
      backgroundSize: '60px 60px',
      backgroundPosition: '-2px -2px',
    }}
  />
);

// hand-drawn marker ring, drawn on over `len` frames
const Ring: React.FC<{at: number; w: number; h: number; color?: string; seed?: number; len?: number; stroke?: number}> = ({at, w, h, color = RED, seed = 1, len = 14, stroke = 9}) => {
  const frame = useCurrentFrame();
  const p = easeOut((frame - at) / len);
  if (p <= 0) return null;
  const pts: string[] = [];
  const n = 48;
  for (let i = 0; i <= n + 6; i++) {
    const a = (i / n) * Math.PI * 2 - 0.6;
    const wob = 1 + (random(`${seed}-${i % n}`) - 0.5) * 0.06 + i / n * 0.05;
    pts.push(`${(w / 2 + Math.cos(a) * (w / 2) * wob).toFixed(1)},${(h / 2 + Math.sin(a) * (h / 2) * wob).toFixed(1)}`);
  }
  const total = (Math.PI * (w + h)) / 2 * 1.15;
  return (
    <svg width={w + 40} height={h + 40} viewBox={`-20 -20 ${w + 40} ${h + 40}`} style={{position: 'absolute', overflow: 'visible', pointerEvents: 'none'}}>
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={total} strokeDashoffset={total * (1 - p)} />
    </svg>
  );
};

const ClaudeMark: React.FC<{size: number; color?: string; spin?: number}> = ({size, color = CLAUDE, spin = 0}) => (
  <svg width={size} height={size} viewBox="-50 -50 100 100" style={{transform: `rotate(${spin}deg)`}}>
    {Array.from({length: 10}, (_, i) => (
      <rect key={i} x={-5} y={-46} width={10} height={40} rx={5} fill={color} transform={`rotate(${i * 36 + (i % 2) * 8})`} />
    ))}
  </svg>
);

// ── hook: the two numbers, already standing on frame 0 ──────────────────
const HookBars: React.FC<{c: {best: number; worst: number; why: number; end: number}}> = ({c}) => {
  const frame = useCurrentFrame();
  const out = easeInOut((frame - (c.end - 14)) / 12);
  const lit = (at: number) => interpolate(frame, [at - 3, at + 6], [0, 1], clamp);
  const bar = (v: number, color: string, label: string, top: number, at: number) => {
    const w = (v / BEST) * 620;
    const l = lit(at);
    const bump = 1 + 0.05 * Math.exp(-Math.max(0, frame - at) / 6) * (frame >= at ? 1 : 0);
    return (
      <div style={{position: 'absolute', right: 70, top, display: 'flex', flexDirection: 'row-reverse', alignItems: 'center', gap: 22}}>
        <div style={{...brut(color, 9, 20), width: w, height: 118, transform: `scaleY(${bump})`, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '0 24px', boxSizing: 'border-box'}}>
          <span style={{fontSize: 44, fontWeight: 900, color: INK, whiteSpace: 'nowrap'}}>{label}</span>
        </div>
        <div style={{fontSize: 90, fontWeight: 900, color: CREAM, WebkitTextStroke: `5px ${INK}`, paintOrder: 'stroke fill', textShadow: `7px 7px 0 ${INK}`, transform: `scale(${1 + l * 0.08})`, transformOrigin: 'right center'}}>
          {faNum(v)}
        </div>
      </div>
    );
  };
  const why = sp(frame, c.why - 2, 11, 220);
  return (
    <AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${-out * 140}px)`}}>
      <div style={{position: 'absolute', right: 70, top: 168, ...brut(INK, 0, 14), padding: '6px 22px', fontSize: 34, fontWeight: 800, color: CREAM}}>ویوی ریلزهای آربایت</div>
      {bar(BEST, GOLD, 'بهترین', 250, c.best)}
      {bar(WORST, RED, 'بدترین', 400, c.worst)}
      {frame >= c.why - 2 ? (
        <div style={{position: 'absolute', left: 70, top: 560, display: 'flex', alignItems: 'center', gap: 16, transform: `scale(${why}) rotate(${-6 + why * 2}deg)`, transformOrigin: 'left center'}}>
          <div style={{...brut(CREAM, 8, 999), width: 120, height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <ClaudeMark size={84} spin={frame * 1.2} />
          </div>
          <div style={{...brut(CREAM, 8, 30), padding: '6px 30px', fontSize: 88, fontWeight: 900, color: INK}}>چرا؟</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ── connect: stats → Claude, the 12 reels flip in, Claude reads them ────
const ConnectStage: React.FC<{c: {start: number; stats: number; claude: number; twelve: number; check: number; wrong: number; end: number}}> = ({c}) => {
  const frame = useCurrentFrame();
  const inn = sp(frame, c.start, 16, 120);
  const out = easeInOut((frame - (c.end - 10)) / 10);
  const cable = easeOut((frame - c.claude) / 16);
  const chipA = sp(frame, c.stats - 4, 12, 180);
  const chipB = sp(frame, c.claude - 2, 12, 180);
  const scan = (frame - c.check) / 40; // 0..1 over the grid
  const W = 212;
  const H = 158;
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      {/* cable row */}
      <div style={{position: 'absolute', top: 915, left: 60, right: 60, height: 120, transform: `translateY(${(1 - inn) * 200}px)`}}>
        <div style={{position: 'absolute', right: 0, top: 0, ...brut('#FFD1E1', 8, 24), padding: '14px 26px', fontSize: 40, fontWeight: 900, color: INK, transform: `scale(${chipA})`, transformOrigin: 'right center'}}>آمار اینستاگرام</div>
        <svg width={960} height={120} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          <path d="M 640 52 C 520 -10, 420 120, 300 52" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" strokeDasharray="22 14" strokeDashoffset={-frame * 1.6} pathLength={1000} style={{opacity: cable > 0 ? 1 : 0}} />
          {cable > 0
            ? [0, 1, 2].map((i) => {
                const u = ((frame * 0.03 + i / 3) % 1) * cable;
                const x = lerp(640, 300, u);
                const y = 52 + Math.sin(u * Math.PI * 2) * -18;
                return <circle key={i} cx={x} cy={y} r={11} fill={GOLD} stroke={INK} strokeWidth={4} />;
              })
            : null}
        </svg>
        <div style={{position: 'absolute', left: 0, top: -4, ...brut(CREAM, 8, 24), padding: '10px 24px', display: 'flex', alignItems: 'center', gap: 12, transform: `scale(${chipB})`, transformOrigin: 'left center'}}>
          <ClaudeMark size={56} spin={frame * 0.8} />
          <span style={{fontSize: 46, fontWeight: 900, color: INK, direction: 'ltr'}}>Claude</span>
        </div>
      </div>
      {/* the 12 reels */}
      <div style={{position: 'absolute', top: 1080, left: 70, width: 940, display: 'grid', gridTemplateColumns: `repeat(4, ${W}px)`, gap: '22px 30px', direction: 'rtl', perspective: 900}}>
        {TILES.map((tile, i) => {
          const at = c.twelve - 6 + i * 2;
          const p = sp(frame, at, 13, 170);
          const row = Math.floor(i / 4);
          const col = i % 4;
          const lit = scan * 3 - row * 0.9 - (3 - col) * 0.12;
          const read = Math.min(1, Math.max(0, lit));
          return (
            <div key={i} style={{width: W, height: H, transform: `rotateX(${(1 - p) * -95}deg)`, transformOrigin: 'top center', opacity: p > 0.02 ? 1 : 0}}>
              <div style={{...brut(tile.c, 6, 18), width: '100%', height: '100%', boxSizing: 'border-box', padding: '12px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden'}}>
                <div style={{fontSize: 30, fontWeight: 900, color: INK, lineHeight: 1.25}}>{tile.t}</div>
                <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                  <div style={{width: 40, height: 40, borderRadius: 999, background: INK, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    <Play size={20} color={CREAM} fill={CREAM} />
                  </div>
                  <div style={{flex: 1, height: 12, borderRadius: 6, background: 'rgba(23,17,31,0.18)', overflow: 'hidden', direction: 'rtl'}}>
                    <div style={{width: `${read * 100}%`, height: '100%', background: INK}} />
                  </div>
                </div>
                {read > 0 && read < 1 ? <div style={{position: 'absolute', inset: 0, background: 'rgba(124,77,255,0.25)'}} /> : null}
              </div>
            </div>
          );
        })}
      </div>
      {/* Claude's scan line */}
      {scan > 0 && scan < 1.15 ? (
        <div style={{position: 'absolute', left: 50, right: 50, top: 1062 + Math.min(1, scan) * 560, height: 10, borderRadius: 5, background: VIOLET, boxShadow: `0 0 30px ${VIOLET}`}} />
      ) : null}
      {/* something is off: the repeats get circled */}
      {[2, 5, 6].map((i, k) => {
        const row = Math.floor(i / 4);
        const col = i % 4;
        return (
          <div key={i} style={{position: 'absolute', top: 1080 + row * (H + 22) - 18, left: 70 + (3 - col) * (W + 30) - 18}}>
            <Ring at={c.wrong + k * 5} w={W + 16} h={H + 16} seed={i} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ── chapter numeral iris ─────────────────────────────────────────────────
const NumeralCard: React.FC<{at: number; n: string; label: string}> = ({at, n, label}) => {
  const frame = useCurrentFrame();
  const rel = frame - at;
  if (rel < 0 || rel > 34) return null;
  const iris = easeOut(rel / 9) * 1250;
  const split = easeInOut((rel - 22) / 11);
  const num = sp(frame, at + 3, 10, 200);
  const numOut = interpolate(rel, [20, 30], [1, 0], clamp);
  return (
    <AbsoluteFill style={{zIndex: 60, pointerEvents: 'none'}}>
      <AbsoluteFill style={{clipPath: `circle(${iris}px at 540px 900px)`}}>
        <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 960, background: INK, transform: `translateY(${-split * 980}px)`}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 960, height: 960, background: INK, transform: `translateY(${split * 980}px)`}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 360, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: numOut, transform: `scale(${(0.6 + num * 0.4) * (1 + (1 - numOut) * 0.9)})`}}>
          <div style={{fontSize: 64, fontWeight: 900, color: GOLD}}>{label}</div>
          <div style={{fontSize: 620, fontWeight: 900, color: CREAM, lineHeight: 1.05, textShadow: `16px 16px 0 ${VIOLET}`}}>{n}</div>
          <div style={{fontSize: 44, fontWeight: 800, color: 'rgba(255,248,236,0.7)'}}>از ۳</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ── tip 1: a reel's timeline, the 12 real average watch times ───────────
const TimelinePanel: React.FC<{c: {start: number; people: number; ten: number; main: number; end: number}}> = ({c}) => {
  const frame = useCurrentFrame();
  const inn = sp(frame, c.start, 14, 150);
  const out = easeInOut((frame - (c.end - 8)) / 9);
  const L = 70;
  const R = 1010;
  const SPAN = 30; // seconds shown
  const xOf = (s: number) => R - (s / SPAN) * (R - L); // right-to-left
  const wall = sp(frame, c.ten - 2, 9, 230);
  const fill = easeOut((frame - c.main) / 14);
  const avg = interpolate(frame, [c.people, c.people + 30], [0, AVG_WATCH], clamp);
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <div style={{position: 'absolute', left: 40, right: 40, top: 150, height: 470, ...brut(CREAM, 12, 34), transform: `translateY(${(1 - inn) * -560}px) rotate(${(1 - inn) * -4}deg)`, overflow: 'hidden'}}>
        <div style={{position: 'absolute', right: 34, top: 24, fontSize: 40, fontWeight: 900, color: INK}}>هر ریلز رو چند ثانیه می‌بینن؟</div>
        <div style={{position: 'absolute', left: 30, top: 18, display: 'flex', alignItems: 'baseline', gap: 10, direction: 'rtl'}}>
          <span style={{fontSize: 30, fontWeight: 800, color: 'rgba(23,17,31,0.6)'}}>میانگین</span>
          <span style={{fontSize: 64, fontWeight: 900, color: VIOLET}}>{fa(avg.toFixed(1)).replace('.', '٫')}</span>
          <span style={{fontSize: 30, fontWeight: 800, color: 'rgba(23,17,31,0.6)'}}>ثانیه</span>
        </div>
        {/* track */}
        <div style={{position: 'absolute', left: L - 40, top: 268, width: R - L, height: 46, borderRadius: 23, border: `5px solid ${INK}`, background: '#E9E1D3', overflow: 'hidden'}}>
          {/* 0–10 s: where the message has to land */}
          <div style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: (10 / SPAN) * (R - L) * fill, background: GOLD}} />
          {/* after 10 s: hatched */}
          <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: (20 / SPAN) * (R - L), opacity: wall, backgroundImage: `repeating-linear-gradient(-45deg, rgba(23,17,31,0.28) 0 10px, transparent 10px 22px)`}} />
        </div>
        {/* ticks */}
        {[0, 5, 10, 15, 20, 25, 30].map((s) => (
          <div key={s} style={{position: 'absolute', left: xOf(s) - 40 - 30, top: 326, width: 60, textAlign: 'center', fontSize: 28, fontWeight: 800, color: 'rgba(23,17,31,0.55)'}}>{fa(s)}</div>
        ))}
        {/* the 12 dots drop onto the track */}
        {TILES.map((t, i) => {
          const at = c.people + 4 + i * 2;
          const p = sp(frame, at, 9, 190);
          const y = lerp(-80, 291 - 22 - (i % 3) * 25, p);
          return frame >= at ? <div key={i} style={{position: 'absolute', left: xOf(t.watch) - 40 - 17, top: y - 17, width: 34, height: 34, borderRadius: 999, background: VIOLET, border: `4px solid ${INK}`}} /> : null;
        })}
        {/* the 10 s wall */}
        {frame >= c.ten - 2 ? (
          <div style={{position: 'absolute', left: xOf(10) - 40 - 6, top: 120, width: 12, height: 250 * wall, background: RED, borderRadius: 6, boxShadow: `5px 5px 0 ${INK}`}} />
        ) : null}
        {frame >= c.ten ? (
          <div style={{position: 'absolute', left: xOf(10) - 40 - 92, top: 92, ...brut(RED, 6, 16), padding: '2px 16px', fontSize: 40, fontWeight: 900, color: CREAM, transform: `scale(${wall}) rotate(-4deg)`}}>ثانیه‌ی ۱۰</div>
        ) : null}
        {fill > 0 ? (
          <div style={{position: 'absolute', right: 70, top: 390, fontSize: 38, fontWeight: 900, color: INK, opacity: fill}}>
            <span style={{background: GOLD, padding: '0 12px', borderRadius: 8}}>حرف اصلی</span> قبل از دیوار
          </div>
        ) : null}
        {wall > 0.5 ? (
          <div style={{position: 'absolute', left: 50, top: 390, fontSize: 32, fontWeight: 800, color: 'rgba(23,17,31,0.55)', opacity: wall}}>بعدش کمتر کسی می‌مونه</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// ── tip 2: the same reel, photocopied three times ───────────────────────
const NOISE = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.2 -0.2'/></filter><rect width='220' height='220' filter='url(%23n)'/></svg>")`;
const CopiesPanel: React.FC<{c: {start: number; three: number; from: number; to: number; end: number}}> = ({c}) => {
  const frame = useCurrentFrame();
  const out = easeInOut((frame - (c.end - 8)) / 9);
  const W = 290;
  const H = 400;
  const pos = [
    {x: 750, y: 200, rot: 3},
    {x: 395, y: 262, rot: -2},
    {x: 40, y: 324, rot: 4},
  ];
  const degrade = [
    {filter: 'none', noise: 0},
    {filter: 'grayscale(0.55) contrast(0.82) blur(0.8px)', noise: 0.35},
    {filter: 'grayscale(0.95) contrast(0.62) blur(1.8px)', noise: 0.7},
  ];
  const arrow = easeOut((frame - (c.to - 6)) / 16);
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <div style={{position: 'absolute', right: 60, top: 96, ...brut(INK, 0, 14), padding: '6px 22px', fontSize: 36, fontWeight: 800, color: CREAM}}>یه ریلز، سه بار پست</div>
      {pos.map((q, i) => {
        const at = c.three - 8 + i * 7;
        const p = sp(frame, at, 12, 170);
        const count = interpolate(frame, [at + 4, at + 22], [i === 0 ? 0 : BUDGET[i - 1], BUDGET[i]], clamp);
        return frame >= at ? (
          <div key={i} style={{position: 'absolute', left: q.x, top: q.y, width: W, height: H, transform: `translateY(${(1 - p) * -500}px) rotate(${q.rot * p}deg)`}}>
            <div style={{...brut(GOLD, 9, 24), width: '100%', height: '100%', boxSizing: 'border-box', padding: 20, filter: degrade[i].filter, position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between'}}>
              <div style={{fontSize: 40, fontWeight: 900, color: INK, lineHeight: 1.25}}>بودجه‌ت چقدره؟</div>
              <div style={{alignSelf: 'center', width: 86, height: 86, borderRadius: 999, background: INK, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <Play size={40} color={GOLD} fill={GOLD} />
              </div>
              <div style={{background: CREAM, border: `4px solid ${INK}`, borderRadius: 14, padding: '4px 10px', textAlign: 'center'}}>
                <div style={{fontSize: 24, fontWeight: 800, color: 'rgba(23,17,31,0.6)'}}>{['پست اول', 'پست دوم', 'پست سوم'][i]}</div>
                <div style={{fontSize: 58, fontWeight: 900, color: i === 2 ? RED : INK, lineHeight: 1.1}}>{faNum(count)}</div>
              </div>
              {degrade[i].noise > 0 ? <div style={{position: 'absolute', inset: 0, backgroundImage: NOISE, opacity: degrade[i].noise, mixBlendMode: 'multiply'}} /> : null}
            </div>
          </div>
        ) : null;
      })}
      {/* down the stairs */}
      {arrow > 0 ? (
        <svg width={1080} height={900} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          <path d="M 900 650 C 760 670, 640 700, 560 725 S 330 780, 200 800" fill="none" stroke={RED} strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - arrow} />
          {arrow > 0.95 ? <path d="M 236 766 L 196 802 L 244 826" fill="none" stroke={RED} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" /> : null}
        </svg>
      ) : null}
      {arrow > 0.6 ? (
        <div style={{position: 'absolute', left: 250, top: 812, ...brut(RED, 7, 18), padding: '4px 24px', fontSize: 50, fontWeight: 900, color: CREAM, transform: `rotate(-3deg) scale(${sp(frame, c.to + 4, 10, 220)})`}}>
          ۶۲٪ کمتر
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ── tip 3: 100 viewers each, who swipes away in the first 3 seconds ─────
const DotGrid: React.FC<{at: number; drop: number; seed: string}> = ({at, drop, seed}) => {
  const frame = useCurrentFrame();
  const order = useMemo(() => Array.from({length: 100}, (_, i) => i).sort((a, b) => random(`${seed}${a}`) - random(`${seed}${b}`)), [seed]);
  const falling = new Set(order.slice(0, drop));
  const rank = new Map(order.map((v, i) => [v, i]));
  return (
    <div style={{position: 'relative', width: 310, height: 310}}>
      {Array.from({length: 100}, (_, i) => {
        const r = Math.floor(i / 10);
        const col = i % 10;
        let x = col * 31 + 4;
        let y = r * 31 + 4;
        let color = INK;
        let o = 1;
        let rot = 0;
        if (falling.has(i)) {
          const t0 = at + (rank.get(i) ?? 0) * 0.55;
          const t = Math.max(0, frame - t0) / FPS;
          if (frame >= t0) {
            color = RED;
            y += 0.5 * 2600 * t * t - 120 * t;
            x += (random(`${seed}x${i}`) - 0.5) * 160 * t;
            rot = t * 300;
            o = interpolate(t, [0.25, 0.6], [1, 0], clamp);
          }
        }
        return o > 0 ? <div key={i} style={{position: 'absolute', left: x, top: y, width: 22, height: 22, borderRadius: 999, background: color, opacity: o, transform: `rotate(${rot}deg)`}} /> : null;
      })}
    </div>
  );
};

const DropPanel: React.FC<{c: {start: number; two: number; least: number; rest: number; end: number}}> = ({c}) => {
  const frame = useCurrentFrame();
  const out = easeInOut((frame - (c.end - 8)) / 9);
  const panel = (side: 'r' | 'l', at: number, title: React.ReactNode, pct: number, color: string, dropAt: number, drop: number) => {
    const p = sp(frame, at, 13, 160);
    const shown = interpolate(frame, [dropAt, dropAt + drop * 0.55 + 10], [0, pct], clamp);
    return (
      <div style={{position: 'absolute', top: 112, [side === 'r' ? 'right' : 'left']: 40, width: 480, height: 520, ...brut(CREAM, 10, 30), transform: `translateY(${(1 - p) * -700}px) rotate(${(side === 'r' ? 2 : -2) * p}deg)`, padding: '12px 0', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8}}>
        <div style={{height: 72, display: 'flex', alignItems: 'center'}}>{title}</div>
        <DotGrid at={dropAt} drop={drop} seed={side} />
        <div style={{display: 'flex', alignItems: 'baseline', gap: 10}}>
          <span style={{fontSize: 66, fontWeight: 900, color}}>{fa(Math.round(shown))}٪</span>
          <span style={{fontSize: 32, fontWeight: 800, color: INK}}>همون اول رفتن</span>
        </div>
      </div>
    );
  };
  const laptops = (
    <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
      {[0, 1].map((i) => (
        <div key={i} style={{width: 70, height: 46, borderRadius: 8, border: `5px solid ${INK}`, background: i ? '#8FD3FF' : '#FFB38A'}} />
      ))}
      <span style={{fontSize: 38, fontWeight: 900, color: INK}}>دو چیز کنار هم</span>
    </div>
  );
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      {panel('r', c.two - 4, laptops, SKIP_GAMING, MINT, c.least, SKIP_GAMING)}
      {panel('l', c.two + 4, <span style={{fontSize: 40, fontWeight: 900, color: INK}}>بقیه‌ی ریلزها</span>, SKIP_REST, RED, c.rest, SKIP_REST)}
    </AbsoluteFill>
  );
};

// ── built: the reel rewinds itself inside a phone ───────────────────────
const CHECKS = ['حرف اصلی قبل از ثانیه‌ی ۱۰', 'ویدیوی تازه، نه تکراری', 'فریم اول: دو عدد کنار هم'];
const PH = {x: 64, y: 300, w: 480};
const RewindPhone: React.FC<{c: {start: number; three: number; end: number}; render: (k: number) => React.ReactNode}> = ({c, render}) => {
  const frame = useCurrentFrame();
  const rel = frame - c.start;
  const shrink = easeInOut(rel / 16);
  const exit = easeInOut((frame - (c.end - 9)) / 10);
  const rwStart = c.start + 14;
  const rwEnd = c.start + 44;
  const target = 26; // the hook, both bars standing
  let k = frame;
  if (frame >= rwStart && frame < rwEnd) k = Math.round(lerp(rwStart, target, easeInOut((frame - rwStart) / (rwEnd - rwStart))));
  else if (frame >= rwEnd) k = target + (frame - rwEnd);
  const sc = lerp(1, PH.w / 1080, shrink);
  const x = lerp(0, PH.x, shrink);
  const y = lerp(0, PH.y, shrink);
  const rewinding = frame >= rwStart && frame < rwEnd;
  return (
    <AbsoluteFill style={{transform: `translateX(${-exit * 1200}px) rotate(${-exit * 6}deg)`, zIndex: 20}}>
      <Paper opacity={shrink} />
      <div style={{position: 'absolute', left: x, top: y, width: 1080 * sc, height: 1920 * sc, borderRadius: 64 * shrink, overflow: 'hidden', boxShadow: shrink > 0.05 ? `0 0 0 ${14 * shrink}px ${INK}, ${18 * shrink}px ${18 * shrink}px 0 ${14 * shrink}px ${INK}` : undefined}}>
        <div style={{width: 1080, height: 1920, transform: `scale(${sc})`, transformOrigin: 'top left'}}>
          <Freeze frame={k}>{render(k)}</Freeze>
        </div>
        {rewinding ? (
          <AbsoluteFill style={{background: 'repeating-linear-gradient(180deg, rgba(255,255,255,0.10) 0 3px, transparent 3px 9px)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <div style={{width: 150, height: 150, borderRadius: 999, background: 'rgba(23,17,31,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <Rewind size={90} color={CREAM} fill={CREAM} />
            </div>
          </AbsoluteFill>
        ) : null}
      </div>
      {frame >= rwEnd - 6 ? (
        <div style={{position: 'absolute', left: 590, right: 36, top: 420, display: 'flex', flexDirection: 'column', gap: 34}}>
          {CHECKS.map((t, i) => {
            const at = Math.max(rwEnd - 6, c.three - 8) + i * 9;
            const p = sp(frame, at, 12, 200);
            return frame >= at ? (
              <div key={i} style={{...brut(CREAM, 8, 22), padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 14, transform: `translateX(${(1 - p) * 300}px) rotate(${(i % 2 ? 2 : -2) * p}deg)`, opacity: Math.min(1, p * 2)}}>
                <div style={{flex: '0 0 auto', width: 58, height: 58, borderRadius: 999, background: MINT, border: `4px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <Check size={36} color={INK} strokeWidth={4} />
                </div>
                <div style={{fontSize: 36, fontWeight: 900, color: INK, lineHeight: 1.3}}>{t}</div>
              </div>
            ) : null;
          })}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ── CTA: a receipt prints out of the top edge ───────────────────────────
const Receipt: React.FC<{c: {start: number; word: number; comment: number; send: number; end: number}}> = ({c}) => {
  const frame = useCurrentFrame();
  const rows: {at: number; el: React.ReactNode; h: number}[] = [
    {at: c.start + 2, h: 70, el: <div style={{fontSize: 40, fontWeight: 900, textAlign: 'center'}}>آربایت · تحلیل پیج</div>},
    {at: c.start + 7, h: 30, el: <div style={{borderTop: `4px dashed ${INK}`, marginTop: 12}} />},
    {at: c.start + 11, h: 56, el: <Line k="ریلزهای بررسی‌شده" v="۱۲" />},
    {at: c.start + 16, h: 56, el: <Line k="اشتباه‌های پیدا‌شده" v="۳" />},
    {at: c.start + 21, h: 56, el: <Line k="پرامپت تحلیل" v="رایگان" />},
    {at: c.start + 26, h: 30, el: <div style={{borderTop: `4px dashed ${INK}`, marginTop: 12}} />},
    {at: c.word - 10, h: 52, el: <div style={{fontSize: 34, fontWeight: 800, textAlign: 'center'}}>این کلمه رو کامنت کن:</div>},
    {at: c.word - 2, h: 150, el: <KeyWord at={c.word} />},
    {at: c.comment, h: 64, el: <div style={{fontSize: 34, fontWeight: 800, textAlign: 'center', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10}}><MessageCircle size={36} color={INK} strokeWidth={3} /> پرامپتش میاد دایرکتت</div>},
  ];
  const shown = rows.filter((r) => frame >= r.at);
  // the paper feeds in steps, easing to each new length
  let h = 76;
  for (const r of rows) {
    if (frame < r.at) break;
    h += r.h * easeOut((frame - r.at) / 6);
  }
  const sway = Math.sin(frame / 22) * 0.8;
  const out = easeInOut((frame - (c.end - 6)) / 8);
  const plane = easeInOut((frame - c.send) / 26);
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <div style={{position: 'absolute', left: 190, right: 190, top: 0, height: 26, background: INK, borderRadius: '0 0 16px 16px', zIndex: 2}} />
      <div style={{position: 'absolute', left: 240, width: 600, top: 0, height: h, transform: `rotate(${sway}deg)`, transformOrigin: 'top center', filter: `drop-shadow(10px 10px 0 ${INK})`}}>
        <div
          style={{
            position: 'absolute', inset: 0, background: CREAM, borderLeft: `5px solid ${INK}`, borderRight: `5px solid ${INK}`,
            clipPath: `polygon(0 0, 100% 0, 100% calc(100% - 14px), ${Array.from({length: 21}, (_, i) => `${100 - i * 5}% ${i % 2 ? 'calc(100% - 14px)' : '100%'}`).join(', ')})`,
          }}
        />
        <div style={{position: 'absolute', left: 34, right: 34, top: 34, height: Math.max(0, h - 46), overflow: 'hidden', color: INK}}>
          {shown.map((r, i) => (
            <div key={i} style={{height: r.h}}>
              {r.el}
            </div>
          ))}
        </div>
      </div>
      {plane > 0 && plane < 1 ? (
        <div style={{position: 'absolute', left: lerp(560, 980, plane), top: lerp(640, 120, plane) - Math.sin(plane * Math.PI) * 120, transform: `rotate(${-20 + plane * 30}deg) scale(${1 - plane * 0.4})`}}>
          <div style={{...brut(GOLD, 6, 999), width: 96, height: 96, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <Send size={52} color={INK} strokeWidth={3} />
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
const Line: React.FC<{k: string; v: string}> = ({k, v}) => (
  <div style={{display: 'flex', alignItems: 'baseline', gap: 10, fontSize: 34, fontWeight: 800}}>
    <span>{k}</span>
    <span style={{flex: 1, borderBottom: `4px dotted rgba(23,17,31,0.5)`, transform: 'translateY(-8px)'}} />
    <span style={{fontWeight: 900}}>{v}</span>
  </div>
);
const KeyWord: React.FC<{at: number}> = ({at}) => {
  const frame = useCurrentFrame();
  const p = sp(frame, at, 9, 220);
  const beat = Math.exp(-Math.max(0, (frame - at) % 36) / 10) * (frame >= at ? 1 : 0);
  return (
    <div style={{display: 'flex', justifyContent: 'center', paddingTop: 6}}>
      <div style={{...brut(GOLD, 9, 26), padding: '0 54px', fontSize: 104, fontWeight: 900, color: INK, lineHeight: 1.25, transform: `scale(${(0.6 + p * 0.4) * (1 + beat * 0.04)}) rotate(${-2 * p}deg)`}}>تحلیل</div>
    </div>
  );
};

// ── captions: revealed as spoken, ink-shadowed, marker highlight ────────
const kwColor = (w: string): string | null => {
  const n = normalize(w);
  const has = (ks: string[]) => ks.some((k) => n.startsWith(normalize(k)));
  if (has(['بهترین', 'کلاد', 'مهمتره', 'مهمه'])) return GOLD;
  if (has(['بدترینش', 'اشتباه', 'نصف', 'هفتصد'])) return RED;
  if (has(['دوازده', 'ده', 'ثانیه', 'سه', 'سهتا'])) return VIOLET;
  if (has(['کمترین', 'کنار', 'نکته'])) return MINT;
  if (has(['«تحلیل»', 'کامنت', 'پرامپتش'])) return GOLD;
  return null;
};
type Chunk = {words: Word[]; start: number; end: number};
const chunk = (words: Word[]): Chunk[] => {
  const out: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) out.push({words: cur, start: cur[0].start, end: cur[cur.length - 1].end});
    cur = [];
  };
  for (const w of words) {
    const prev = cur[cur.length - 1];
    const chars = cur.reduce((n, x) => n + x.word.length + 1, 0) + w.word.length;
    if (prev && (w.seg !== prev.seg || w.start - prev.end > 0.4 || cur.length >= 4 || chars > 22)) flush();
    cur.push(w);
    if (/[.!?؟،؛:]$/.test(w.word)) flush();
  }
  flush();
  for (let i = 0; i < out.length; i++) {
    const nx = out[i + 1];
    out[i].end = nx ? Math.min(nx.start, out[i].end + 0.35) : out[i].end + 0.5;
  }
  return out;
};
const Captions: React.FC<{words: Word[]; bottom: number; hide?: boolean}> = ({words, bottom, hide}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const chunks = useMemo(() => chunk(words), [words]);
  const c = chunks.find((x) => t >= x.start - 0.03 && t < x.end);
  if (!c || hide) return null;
  return (
    <div dir="rtl" style={{position: 'absolute', left: 60, right: 60, bottom, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 20px', zIndex: 40}}>
      {c.words.map((w, i) => {
        if (t < w.start - 0.03) return null;
        const p = sp(frame, f(w.start) - 2, 13, 240);
        const col = kwColor(w.word);
        const mark = easeOut((frame - f(w.start)) / 7);
        const word = w.word.replace(/[«»]/g, '').replace(/[.،]$/, '');
        return (
          <span key={i} style={{position: 'relative', display: 'inline-block', overflow: 'hidden', padding: '4px 10px 10px'}}>
            {col ? <span style={{position: 'absolute', left: 2, right: 2, top: 14, bottom: 10, background: col, transform: `scaleX(${mark}) skewX(-8deg)`, transformOrigin: 'right center', borderRadius: 8, border: `4px solid ${INK}`}} /> : null}
            <span
              style={{
                position: 'relative', display: 'inline-block', fontSize: 76, fontWeight: 900, lineHeight: 1.3,
                color: col && col !== VIOLET && col !== RED ? INK : CREAM,
                WebkitTextStroke: col && col !== VIOLET && col !== RED ? undefined : `4px ${INK}`,
                paintOrder: 'stroke fill',
                textShadow: col && col !== VIOLET && col !== RED ? 'none' : `5px 5px 0 ${INK}`,
                transform: `translateY(${(1 - p) * 90}%)`,
                ...(/^[A-Za-z]/.test(word) ? {direction: 'ltr', unicodeBidi: 'isolate'} : {}),
              }}
            >
              {word}
            </span>
          </span>
        );
      })}
    </div>
  );
};

// ── cues ─────────────────────────────────────────────────────────────────
const useCues = (words: Word[], segments: Seg[], duration: number) =>
  useMemo(() => {
    const seg = (n: string) => segments.find((s) => s.name === n) ?? {name: n, start: 0, end: 0, cuts: []};
    const cue = (sg: string, keys: string[], fb: number, nth = 0, end = false) => {
      const ks = keys.map(normalize);
      const ws = words.filter((x) => x.seg === sg && ks.some((k) => normalize(x.word).startsWith(k)));
      const w = ws[nth] ?? ws[0];
      return f(w ? (end ? w.end : w.start) : fb);
    };
    const S = {hook: seg('hook'), connect: seg('connect'), ten: seg('ten'), repost: seg('repost'), contrast: seg('contrast'), built: seg('built'), cta: seg('cta')};
    const total = f(duration + TAIL9);
    return {
      S,
      total,
      hook: {best: cue('hook', ['بهترین'], 0.1), worst: cue('hook', ['بدترینش'], 2.4), why: cue('hook', ['چرا'], 4.9), end: f(S.hook.end)},
      connect: {start: f(S.connect.start), stats: cue('connect', ['آمار'], 5.7), claude: cue('connect', ['کلاد'], 6.7), twelve: cue('connect', ['دوازده'], 7.7), check: cue('connect', ['بررسی'], 9.1), wrong: cue('connect', ['اشتباه'], 10.0), end: f(S.connect.end)},
      ten: {start: f(S.ten.start), first: cue('ten', ['اولین'], 11.0), people: cue('ten', ['مردم'], 12.6), ten: cue('ten', ['ده'], 13.1), main: cue('ten', ['مهمه'], 15.6), end: f(S.ten.end)},
      repost: {start: f(S.repost.start), second: cue('repost', ['دومین'], 18.0), three: cue('repost', ['سه'], 20.2), from: cue('repost', ['پنج'], 21.4), to: cue('repost', ['هفتصد'], 22.5), end: f(S.repost.end)},
      contrast: {start: f(S.contrast.start), third: cue('contrast', ['سومی'], 23.9), two: cue('contrast', ['دوتا'], 25.9), least: cue('contrast', ['کمترین'], 27.4), rest: cue('contrast', ['نصف'], 29.9), end: f(S.contrast.end)},
      built: {start: f(S.built.start), three: cue('built', ['سهتا'], 33.3), end: f(S.built.end)},
      cta: {start: f(S.cta.start), word: cue('cta', ['«تحلیل»', 'تحلیل'], 36.0, 1), comment: cue('cta', ['کامنت'], 36.7), send: cue('cta', ['بفرستم'], 38.0), end: total},
    };
  }, [words, segments, duration]);

// ── the picture (also rendered, frozen, inside the rewind phone) ────────
type StageProps = V9Props & {nested?: boolean};
const Stage: React.FC<StageProps> = (props) => {
  const {words, segments, duration, beats, downbeats, nested} = props;
  const frame = useCurrentFrame();
  const c = useCues(words, segments, duration);
  const {S} = c;

  // footage layout per section
  const cardTopIn = easeInOut((frame - (c.connect.start - 4)) / 18);
  const cardTopOut = frame >= c.ten.first - 2 + 12 ? 1 : 0; // swapped under the numeral iris
  const cardBot = frame >= c.repost.second - 2 + 12 && frame < c.contrast.third - 2 + 12 ? 1 : 0;

  // punch-in jump cuts: alternate framing at every cut inside a line
  const pieces = Object.values(S).flatMap((s) => [s.start, ...(s.cuts ?? [])]).map(f).sort((a, b) => a - b);
  let idx = 0;
  pieces.forEach((x, i) => {
    if (frame >= x) idx = i;
  });
  const punch = idx % 2 ? 1.1 : 1.0;
  const base =
    frame < c.connect.start
      ? interpolate(frame, [0, 22], [1.16, 1.0], {...clamp, easing: easeOut}) * interpolate(frame, [22, c.connect.start], [1, 1.05], clamp)
      : frame < c.repost.start
        ? 1.06
        : frame < c.built.start
          ? 1.08
          : interpolate(frame, [c.cta.start, c.total], [1.1, 1.02], clamp);
  let lay = FULL(base * punch);
  if (frame >= c.connect.start - 4 && !cardTopOut) lay = mix(FULL(1.05), CARD_TOP, cardTopIn);
  if (cardBot) lay = CARD_BOT;
  const card = lay.bw > 0.5;

  const beat = pulseAt(frame, beats, 7);
  const down = pulseAt(frame, downbeats, 10);
  const inBuilt = frame >= c.built.start - 2 && frame < c.cta.start + 4;
  const capBottom = card ? (cardBot ? 850 : 1090) : frame >= c.cta.start ? 430 : 470;
  const capHide = !nested && inBuilt; // drawn above the phone instead

  return (
    <AbsoluteFill style={{background: PAPER, fontFamily: "'Vazirmatn', sans-serif", overflow: 'hidden'}}>
      {card ? <Paper /> : null}
      <Footage lay={lay} popout={card && props.hasCutout} />
      {!card ? <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(23,17,31,0.18) 0%, transparent 14%, transparent 72%, rgba(23,17,31,0.42) 100%)'}} /> : null}

      <AbsoluteFill style={{transform: `scale(${1 + beat * 0.004 + down * 0.008})`}}>
        {frame < c.hook.end + 2 ? <HookBars c={c.hook} /> : null}
        {frame >= c.connect.start - 4 && frame < c.connect.end + 2 ? <ConnectStage c={c.connect} /> : null}
        {frame >= c.ten.first + 18 && frame < c.ten.end + 2 ? <TimelinePanel c={{start: c.ten.first + 18, people: c.ten.people, ten: c.ten.ten, main: c.ten.main, end: c.ten.end}} /> : null}
        {cardBot ? <CopiesPanel c={{start: c.repost.second + 12, three: c.repost.three, from: c.repost.from, to: c.repost.to, end: c.repost.end + 8}} /> : null}
        {frame >= c.contrast.third + 16 && frame < c.contrast.end + 2 ? <DropPanel c={{start: c.contrast.third + 16, two: Math.max(c.contrast.third + 20, c.contrast.two - 10), least: c.contrast.least, rest: c.contrast.rest, end: c.contrast.end}} /> : null}
        {frame >= c.cta.start - 2 ? <Receipt c={c.cta} /> : null}
        <Captions words={words} bottom={capBottom} hide={capHide} />
      </AbsoluteFill>

      <NumeralCard at={c.ten.first - 2} n="۱" label="نکته‌ی" />
      <NumeralCard at={c.repost.second - 2} n="۲" label="نکته‌ی" />
      <NumeralCard at={c.contrast.third - 2} n="۳" label="نکته‌ی" />

      {!nested && frame >= c.built.start - 2 && frame < c.cta.start + 10 ? (
        <RewindPhone c={{start: c.built.start - 2, three: c.built.three, end: c.cta.start + 4}} render={() => <Stage {...props} nested />} />
      ) : null}
      {!nested && inBuilt ? (
        <AbsoluteFill style={{zIndex: 30}}>
          <Captions words={words} bottom={380} />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

export const Analysis: React.FC<V9Props> = (props) => {
  const {words, duration, beats, downbeats, hasMusic, musicStart} = props;
  const c = useCues(words, props.segments, duration);
  const talk = words.map((w) => [w.start - 0.1, w.end + 0.16] as const);
  const last = words[words.length - 1];
  const tot = duration + TAIL9;
  const musicVol = (fr: number) => {
    let s = 0;
    for (let i = -8; i <= 8; i++) {
      const t = (fr + i) / FPS;
      const on = talk.some(([a, b]) => t >= a && t <= b);
      const lastEnd = last ? last.end : duration;
      const b0 = t < 0.06 ? 0.6 : on ? 0.175 : t > lastEnd ? 0.45 : 0.36; // this track sits ~6 dB under #8's
      s += t > tot - 0.7 ? b0 * Math.max(0, (tot - t) / 0.7) : b0;
    }
    return s / 17;
  };
  const sx = (n: string) => (['rewind', 'print', 'drop', 'thud'].includes(n) ? `video9/sfx/${n}.wav` : `video2/sfx/${n}.wav`);
  const sfx: {at: number; src: string; vol: number}[] = [
    {at: 0, src: 'thud', vol: 0.5},
    {at: c.hook.worst, src: 'error', vol: 0.16},
    {at: c.hook.why - 2, src: 'pop', vol: 0.3},
    {at: c.connect.start - 4, src: 'whoosh', vol: 0.3},
    {at: c.connect.claude, src: 'click', vol: 0.22},
    ...Array.from({length: 6}, (_, i) => ({at: c.connect.twelve - 6 + i * 4, src: 'pop', vol: 0.16})),
    {at: c.connect.check, src: 'whoosh', vol: 0.16},
    {at: c.connect.wrong, src: 'error', vol: 0.18},
    ...[c.ten.first, c.repost.second, c.contrast.third].flatMap((x) => [{at: x - 2, src: 'thud', vol: 0.55}, {at: x + 20, src: 'whoosh', vol: 0.22}]),
    ...Array.from({length: 6}, (_, i) => ({at: c.ten.people + 4 + i * 4, src: 'drop', vol: 0.2})),
    {at: c.ten.ten - 2, src: 'impact', vol: 0.34},
    {at: c.ten.main, src: 'ding', vol: 0.2},
    ...[0, 1, 2].map((i) => ({at: c.repost.three - 8 + i * 7, src: 'pop', vol: 0.26})),
    {at: c.repost.to - 4, src: 'error', vol: 0.2},
    ...Array.from({length: 5}, (_, i) => ({at: c.contrast.least + i * 5, src: 'drop', vol: 0.18})),
    ...Array.from({length: 6}, (_, i) => ({at: c.contrast.rest + i * 5, src: 'drop', vol: 0.18})),
    {at: c.built.start - 2, src: 'whoosh', vol: 0.3},
    {at: c.built.start + 12, src: 'rewind', vol: 0.34},
    ...[0, 1, 2].map((i) => ({at: Math.max(c.built.start + 36, c.built.three - 8) + i * 9, src: 'ding', vol: 0.16})),
    {at: c.cta.start, src: 'whoosh', vol: 0.26},
    ...[2, 11, 16, 21].map((d) => ({at: c.cta.start + d, src: 'print', vol: 0.26})),
    {at: c.cta.word - 2, src: 'print', vol: 0.3},
    {at: c.cta.word, src: 'impact', vol: 0.3},
    {at: c.cta.comment, src: 'print', vol: 0.24},
    {at: c.cta.send, src: 'whoosh', vol: 0.26},
  ];
  return (
    <BeatProvider beats={beats} downbeats={downbeats}>
      <AbsoluteFill>
        <Stage {...props} />
        <Audio src={staticFile('video9/voice.wav')} />
        {hasMusic ? <Audio src={staticFile(MUSIC_SRC)} trimBefore={f(musicStart)} volume={musicVol} /> : null}
        {sfx.map((s, i) => (
          <Sequence key={i} from={Math.max(0, s.at)} durationInFrames={FPS} layout="none">
            <Audio src={staticFile(sx(s.src))} volume={s.vol} />
          </Sequence>
        ))}
      </AbsoluteFill>
    </BeatProvider>
  );
};
