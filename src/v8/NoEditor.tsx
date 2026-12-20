import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame} from 'remotion';
import {AudioLines, BadgeCheck, Captions as CaptionsIcon, Check, EyeOff, FileAudio, FileVideo, Heart, Image as ImageIcon, MessageCircle, Music, Play, RotateCcw, Scissors, Send, Sparkles, User, Wand2, X} from 'lucide-react';
import {COLORS, FPS} from '../config';
import {loadFonts} from '../lib/fonts';
import {clamp} from '../lib/anim';
import {BassProvider, useBass} from '../lib/audio';
import {BeatProvider, pulseAt} from '../lib/beat';
import {Background} from '../components/Background';
import {normalize} from '../lib/timeline';

loadFonts();

// ─────────────────────────────────────────────────────────────────────────
// Reel #8 — scenario 1 «این ریلز رو هیچ تدوینگری ادیت نکرده»
// The new AI-education direction's manifesto. The reel shows its own making:
// a viewfinder HUD, the real prompt typed into a chat panel, the real raw
// take (6:23 of audio, 109 transcribed chunks) being listened to and cut,
// the tools it built, the taste loop, then the CTA («پرامپت»).
// Text sits behind the presenter's head (rembg matte, scripts/v8_cutout.py).
// Music: «Flower in a Hurricane», the build into the drop lands on «من فقط…».
// ─────────────────────────────────────────────────────────────────────────

export const V8_MUSIC_START = 45.75; // drop (48.30) lands on the 2nd line
const MUSIC_SRC = 'video8/music.mp3';
const GOLD = '#FFC53D';
const GOLD2 = '#FFB020';
const VIOLET = '#C77DFF';
const NEON = '#9D4EDD';
const RED = '#FF4D6D';
const GREEN = '#2EE59D';
const CYAN = '#22D3EE';
export const TAIL8 = 1.2;

export type Word = {word: string; start: number; end: number; seg: string};
export type Seg = {name: string; start: number; end: number; cuts?: number[]};
export type V8Props = {duration: number; words: Word[]; segments: Seg[]; beats: number[]; downbeats: number[]; hasMusic: boolean; musicStart: number; wave: number[]; rawDuration: number};

const f = (s: number) => Math.round(s * FPS);
const sp = (frame: number, at: number, damping = 14, stiffness = 150) => spring({frame: frame - at, fps: FPS, config: {damping, stiffness}});
const slamAt = (frame: number, at: number) => interpolate(frame - at, [0, 5, 13], [2.2, 0.93, 1], clamp);
const ease = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const LTR: React.CSSProperties = {direction: 'ltr', unicodeBidi: 'isolate'};
const MONO = "'JetBrains Mono', 'DejaVu Sans Mono', monospace";
const fa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ── shared ────────────────────────────────────────────────────────────────
const Glass: React.FC<{color?: string; children: React.ReactNode; style?: React.CSSProperties}> = ({color = VIOLET, children, style}) => {
  const bass = useBass();
  return (
    <div style={{borderRadius: 34, padding: '22px 26px', background: 'linear-gradient(160deg, rgba(16,7,34,0.93), rgba(34,12,66,0.9))', border: `2px solid ${color}AA`, boxShadow: `0 0 ${26 + bass * 26}px ${color}66, 0 28px 70px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.18)`, backdropFilter: 'blur(14px)', ...style}}>
      {children}
    </div>
  );
};

const Stamp: React.FC<{at: number; color: string; top: number; children: React.ReactNode; size?: number; rot?: number}> = ({at, color, top, children, size = 54, rot = -3}) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  return (
    <div dir="rtl" style={{position: 'absolute', top, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${slamAt(frame, at)}) rotate(${rot}deg)`, zIndex: 30}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '10px 32px', borderRadius: 26, border: `5px solid ${color}`, background: 'rgba(14,6,30,0.86)', boxShadow: `0 0 36px ${color}`, fontSize: size, fontWeight: 900, color: '#fff', whiteSpace: 'nowrap'}}>{children}</div>
    </div>
  );
};

// ── viewfinder HUD: the reel is "being edited" ───────────────────────────
const Hud: React.FC<{t: number; gold: number; opacity: number}> = ({t, gold, opacity}) => {
  const frame = useCurrentFrame();
  const c = gold > 0.5 ? GOLD : '#ffffff';
  const blink = Math.floor(frame / 20) % 2 === 0;
  const L = 70;
  const W = 6;
  const corner = (style: React.CSSProperties) => <div style={{position: 'absolute', width: L, height: L, borderColor: c, borderStyle: 'solid', borderWidth: 0, filter: gold > 0.5 ? `drop-shadow(0 0 10px ${GOLD})` : 'drop-shadow(0 2px 6px rgba(0,0,0,0.5))', ...style}} />;
  const inset = lerp(60, 40, gold);
  return (
    <AbsoluteFill style={{opacity, zIndex: 34, pointerEvents: 'none'}}>
      {corner({left: inset, top: 220, borderLeftWidth: W, borderTopWidth: W, borderTopLeftRadius: 18})}
      {corner({right: inset, top: 220, borderRightWidth: W, borderTopWidth: W, borderTopRightRadius: 18})}
      {corner({left: inset, bottom: 300, borderLeftWidth: W, borderBottomWidth: W, borderBottomLeftRadius: 18})}
      {corner({right: inset, bottom: 300, borderRightWidth: W, borderBottomWidth: W, borderBottomRightRadius: 18})}
      <div style={{position: 'absolute', top: 240, left: inset + 26, display: 'flex', alignItems: 'center', gap: 10, fontFamily: MONO, fontSize: 26, fontWeight: 700, color: '#fff', textShadow: '0 2px 8px rgba(0,0,0,0.7)', ...LTR}}>
        <div style={{width: 16, height: 16, borderRadius: 99, background: gold > 0.5 ? GOLD : RED, opacity: blink ? 1 : 0.25, boxShadow: `0 0 12px ${gold > 0.5 ? GOLD : RED}`}} />
        {gold > 0.5 ? 'FINAL' : 'AI EDIT'}
      </div>
      <div style={{position: 'absolute', top: 240, right: inset + 26, fontFamily: MONO, fontSize: 26, fontWeight: 700, color: '#fff', textShadow: '0 2px 8px rgba(0,0,0,0.7)', ...LTR}}>
        00:{String(Math.floor(t)).padStart(2, '0')}:{String(Math.floor((t % 1) * 30)).padStart(2, '0')}
      </div>
    </AbsoluteFill>
  );
};

// frame 0: a render sweep reveals the shot
const RenderSweep: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame > 26) return null;
  const y = interpolate(frame, [0, 22], [0, 1920], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 2)});
  return (
    <AbsoluteFill style={{zIndex: 60, pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: y, bottom: 0, background: 'linear-gradient(180deg, rgba(8,4,17,0.96), #080411 12%)'}}>
        <div style={{position: 'absolute', top: 40, left: 60, right: 60, fontFamily: MONO, fontSize: 30, color: GOLD, opacity: 0.85, ...LTR}}>
          {'> claude  render  reel_08.mp4'}
          <div style={{marginTop: 14, height: 10, borderRadius: 6, background: 'rgba(255,255,255,0.12)'}}>
            <div style={{width: `${Math.min(100, frame * 5)}%`, height: '100%', borderRadius: 6, background: `linear-gradient(90deg, ${VIOLET}, ${GOLD})`}} />
          </div>
        </div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: y - 3, height: 6, background: '#fff', boxShadow: `0 0 30px 10px ${GOLD}, 0 0 80px 20px ${VIOLET}`}} />
    </AbsoluteFill>
  );
};

// ── behind the head ───────────────────────────────────────────────────────
const BehindHook: React.FC<{c: {hich: number; edit: number; end: number}}> = ({c}) => {
  const frame = useCurrentFrame();
  const bass = useBass();
  const leave = interpolate(frame, [c.end - 8, c.end + 4], [1, 0], clamp);
  const strike = ease((frame - c.hich) / 10);
  const swap = sp(frame, c.edit, 11, 170);
  const inP = sp(frame, 4, 13, 140);
  return (
    <AbsoluteFill style={{opacity: leave}}>
      <div dir="rtl" style={{position: 'absolute', top: 470, left: 0, right: 0, textAlign: 'center', transform: `translateY(${(1 - inP) * 120}px)`, opacity: inP}}>
        <div style={{fontSize: 46, fontWeight: 900, color: 'rgba(255,255,255,0.9)', letterSpacing: 2, textShadow: '0 4px 18px rgba(40,0,80,0.6)'}}>تدوینگر این ویدیو:</div>
        <div style={{position: 'relative', height: 300, marginTop: 6}}>
          <div style={{position: 'absolute', inset: 0, fontSize: 250, fontWeight: 900, lineHeight: 1.15, color: '#fff', opacity: 1 - swap, transform: `scale(${1 - swap * 0.3})`, textShadow: '0 10px 40px rgba(40,0,80,0.55)'}}>
            انسان
            <div style={{position: 'absolute', left: 170, right: 170, top: 150, height: 22, borderRadius: 12, background: RED, transform: `scaleX(${strike}) rotate(-6deg)`, transformOrigin: 'right', boxShadow: `0 0 24px ${RED}`}} />
          </div>
          <div style={{position: 'absolute', inset: 0, fontSize: 280, fontWeight: 900, lineHeight: 1.1, ...LTR, transform: `scale(${0.4 + swap * 0.6})`, opacity: swap, background: `linear-gradient(180deg, #FFF3C4, ${GOLD} 45%, ${GOLD2})`, WebkitBackgroundClip: 'text', color: 'transparent', filter: `drop-shadow(0 6px 10px rgba(50,10,90,0.55)) drop-shadow(0 0 ${30 + bass * 40}px ${GOLD}AA)`}}>
            AI
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const BehindTaste: React.FC<{c: {ai: number; taste: number; end: number}}> = ({c}) => {
  const frame = useCurrentFrame();
  const bass = useBass();
  const leave = interpolate(frame, [c.end - 10, c.end], [1, 0], clamp);
  const a = sp(frame, c.ai, 12, 160);
  const b = sp(frame, c.taste, 12, 160);
  return (
    <AbsoluteFill style={{opacity: leave}}>
      <div dir="rtl" style={{position: 'absolute', top: 420, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0}}>
        <div style={{fontSize: 120, fontWeight: 900, color: '#fff', transform: `translateY(${(1 - a) * -80}px)`, opacity: a, textShadow: '0 8px 30px rgba(40,0,80,0.6)'}}>
          <span style={LTR}>AI</span> ابزاره،
        </div>
        <div style={{fontSize: 150, fontWeight: 900, lineHeight: 1.15, transform: `scale(${0.5 + b * 0.5})`, opacity: b, background: `linear-gradient(180deg, #FFF3C4, ${GOLD} 50%, ${GOLD2})`, WebkitBackgroundClip: 'text', color: 'transparent', filter: `drop-shadow(0 5px 8px rgba(50,10,90,0.6)) drop-shadow(0 0 ${24 + bass * 36}px ${GOLD}99)`}}>
          سلیقه مال توئه
        </div>
      </div>
    </AbsoluteFill>
  );
};

const BehindNext: React.FC<{c: {start: number; arbyte: number; end: number}}> = ({c}) => {
  const frame = useCurrentFrame();
  const bass = useBass();
  const leave = interpolate(frame, [c.end - 8, c.end + 2], [1, 0], clamp);
  const p = sp(frame, c.arbyte - 4, 12, 140);
  const chips = [
    {t: 'Claude', x: -330, y: 30, c: GOLD},
    {t: 'ChatGPT', x: 330, y: 30, c: GREEN},
  ];
  return (
    <AbsoluteFill style={{opacity: leave}}>
      <div style={{position: 'absolute', top: 340, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${0.6 + p * 0.4})`, opacity: p}}>
        <Img src={staticFile('logo-clean.png')} style={{height: 220, filter: `drop-shadow(0 0 ${20 + bass * 30}px ${VIOLET})`}} />
        <div dir="rtl" style={{marginTop: 8, fontSize: 78, fontWeight: 900, color: '#fff', textShadow: '0 6px 26px rgba(40,0,80,0.7)'}}>
          آموزش <span style={{color: GOLD}}>AI</span> با ظرافت
        </div>
      </div>
      {chips.map((ch, i) => {
        const q = sp(frame, c.arbyte + 10 + i * 6, 11, 170);
        const bob = Math.sin((frame + i * 40) / 22) * 10;
        return (
          <div key={ch.t} style={{position: 'absolute', top: 460 + ch.y + bob, left: 540 + ch.x * q - 130, width: 260, display: 'flex', justifyContent: 'center', opacity: q}}>
            <div style={{padding: '10px 26px', borderRadius: 999, background: 'rgba(14,6,30,0.85)', border: `3px solid ${ch.c}`, boxShadow: `0 0 22px ${ch.c}`, fontSize: 40, fontWeight: 800, color: '#fff', ...LTR, display: 'flex', alignItems: 'center', gap: 10}}>
              <Sparkles size={34} color={ch.c} /> {ch.t}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ── the prompt panel (above the head) ────────────────────────────────────
const FILES = [
  {name: 'IMG_1331.MOV', size: '895 MB', icon: FileVideo, c: VIOLET},
  {name: 'record009.wav', size: '6:23', icon: FileAudio, c: CYAN},
  {name: 'music.mp3', size: '3:45', icon: Music, c: GOLD},
];
const ASKS = [
  {t: 'بهترین برداشت‌ها رو انتخاب کن', icon: Scissors, c: GOLD},
  {t: 'موشن بساز', icon: Wand2, c: VIOLET},
  {t: 'صدا رو تمیز کن', icon: AudioLines, c: CYAN},
];
const PromptPanel: React.FC<{c: {start: number; files: number; claude: number; ask: number[]; askEnd: number[]; send: number; end: number}}> = ({c}) => {
  const frame = useCurrentFrame();
  const bass = useBass();
  const inP = sp(frame, c.start, 13, 150);
  const out = ease((frame - (c.end - 10)) / 12);
  const sent = frame >= c.send;
  const tap = sent ? interpolate(frame - c.send, [0, 4, 10], [1, 0.82, 1], clamp) : 1;
  const think = sent ? (frame - c.send) / FPS : -1;
  return (
    <div style={{position: 'absolute', top: 300, left: 54, right: 54, transform: `translateY(${(1 - inP) * -260 - out * 300}px) scale(${1 - out * 0.15})`, opacity: inP * (1 - out), zIndex: 36}}>
      <Glass color={GOLD} style={{padding: '20px 24px 24px'}}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', ...LTR, marginBottom: 14}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 12, fontSize: 34, fontWeight: 800, color: '#fff'}}>
            <Sparkles size={40} color={GOLD} style={{transform: `rotate(${frame * 2}deg)`}} /> Claude
          </div>
          <div style={{fontFamily: MONO, fontSize: 22, color: 'rgba(255,255,255,0.55)'}}>{sent ? (think < 0.6 ? 'thinking…' : 'editing ✦') : 'new chat'}</div>
        </div>
        {/* attached files */}
        <div style={{display: 'flex', gap: 10, ...LTR, flexWrap: 'wrap'}}>
          {FILES.map((fl, i) => {
            const at = c.files + i * 5;
            const q = sp(frame, at, 12, 190);
            const Icon = fl.icon;
            return frame >= at ? (
              <div key={fl.name} style={{display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 16, background: `${fl.c}22`, border: `2px solid ${fl.c}88`, transform: `translateY(${(1 - q) * -60}px) scale(${0.6 + q * 0.4})`, opacity: q}}>
                <Icon size={30} color={fl.c} />
                <div>
                  <div style={{fontSize: 22, fontWeight: 800, color: '#fff', fontFamily: MONO}}>{fl.name}</div>
                  <div style={{fontSize: 18, color: 'rgba(255,255,255,0.6)', fontFamily: MONO}}>{fl.size}</div>
                </div>
              </div>
            ) : null;
          })}
        </div>
        {/* the asks, typed as they are said */}
        <div dir="rtl" style={{marginTop: 16, minHeight: 210, display: 'flex', flexDirection: 'column', gap: 10}}>
          {ASKS.map((a, i) => {
            const s = c.ask[i];
            const e = c.askEnd[i];
            if (frame < s - 2) return null;
            const n = Math.round(interpolate(frame, [s - 2, e], [0, a.t.length], clamp));
            const done = frame >= e;
            const pop = done ? interpolate(frame - e, [0, 5, 12], [1, 1.08, 1], clamp) : 1;
            const Icon = a.icon;
            return (
              <div key={a.t} style={{display: 'flex', alignItems: 'center', gap: 14, fontSize: 46, fontWeight: 900, color: '#fff', transform: `scale(${pop})`, transformOrigin: 'right'}}>
                <div style={{width: 58, height: 58, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? a.c : 'rgba(255,255,255,0.1)', boxShadow: done ? `0 0 ${18 + bass * 20}px ${a.c}` : 'none'}}>
                  <Icon size={34} color={done ? '#140826' : 'rgba(255,255,255,0.6)'} />
                </div>
                <span>
                  {a.t.slice(0, n)}
                  {!done && Math.floor(frame / 10) % 2 === 0 ? <span style={{color: GOLD}}>|</span> : null}
                </span>
              </div>
            );
          })}
        </div>
        <div style={{display: 'flex', justifyContent: 'flex-start', ...LTR, marginTop: 4}}>
          <div style={{width: 76, height: 76, borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', background: frame >= c.askEnd[2] ? `linear-gradient(135deg, #FFE08A, ${GOLD2})` : 'rgba(255,255,255,0.12)', transform: `scale(${tap})`, boxShadow: frame >= c.askEnd[2] ? `0 0 26px ${GOLD}` : 'none'}}>
            <Send size={38} color={frame >= c.askEnd[2] ? '#140826' : '#fff'} />
          </div>
        </div>
      </Glass>
    </div>
  );
};

// ── listening + cutting the raw take (PiP stage) ─────────────────────────
const REJECTS = [
  {t: '«این ویدیویی که می‌بینی رو…»', why: 'ناقص'},
  {t: '«هیچ تدوینگری…»', why: 'ناقص'},
  {t: '«موشن بساز و…»', why: 'ناقص'},
  {t: '«خودش کل…»', why: 'ناقص'},
];
const ListenStage: React.FC<{c: {start: number; listen: number; incomplete: number; camera: number; cut: number; end: number}; wave: number[]; rawDuration: number; outDuration: number}> = ({c, wave, rawDuration, outDuration}) => {
  const frame = useCurrentFrame();
  const bass = useBass();
  const inP = sp(frame, c.start, 14, 150);
  const out = ease((frame - (c.end - 8)) / 10);
  const scan = ease((frame - c.listen) / (c.incomplete - c.listen + 10));
  const bars = wave.length ? wave : Array.from({length: 160}, (_, i) => 0.3 + 0.5 * Math.abs(Math.sin(i * 0.7)));
  const cut = frame >= c.cut ? ease((frame - c.cut) / 18) : 0;
  const secs = Math.round(lerp(rawDuration, outDuration, cut));
  // the kept pieces (approx. positions of the 6 chosen takes in the raw take)
  const keep = [[77.8, 86.5], [191.3, 196.4], [200.5, 205.2], [271.2, 281], [309.8, 315.3], [319.1, 324.4]].map(([a, b]) => [a / rawDuration, b / rawDuration]);
  return (
    <AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${(1 - inP) * 200}px)`, zIndex: 25}}>
      {/* waveform of the real 6:23 voice take */}
      <div style={{position: 'absolute', top: 590, left: 50, right: 50}}>
        <Glass color={CYAN} style={{padding: '18px 20px'}}>
          <div dir="rtl" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12}}>
            <div style={{fontSize: 38, fontWeight: 900, color: '#fff', display: 'flex', alignItems: 'center', gap: 10}}>
              {frame >= c.cut ? <Scissors size={38} color={GOLD} /> : <AudioLines size={38} color={CYAN} />}
              {frame >= c.cut ? 'برش نهایی' : 'گوش دادن به کل فیلم'}
            </div>
            <div style={{fontFamily: MONO, fontSize: 36, fontWeight: 800, color: frame >= c.cut ? GOLD : CYAN, ...LTR}}>{mmss(secs)}</div>
          </div>
          <div style={{position: 'relative', height: 150, display: 'flex', alignItems: 'center', gap: 2, ...LTR}}>
            {bars.map((v, i) => {
              const x = i / bars.length;
              const heard = x <= scan;
              const kept = keep.some(([a, b]) => x >= a - 0.004 && x <= b + 0.004);
              const h = 8 + v * 130;
              const col = cut > 0 ? (kept ? GOLD : 'rgba(255,255,255,0.12)') : heard ? CYAN : 'rgba(255,255,255,0.25)';
              return <div key={i} style={{flex: 1, height: cut > 0 && !kept ? h * (1 - cut * 0.85) : h, borderRadius: 3, background: col, boxShadow: cut > 0 && kept ? `0 0 10px ${GOLD}` : undefined}} />;
            })}
            {cut === 0 ? <div style={{position: 'absolute', top: -10, bottom: -10, left: `${scan * 100}%`, width: 4, background: '#fff', boxShadow: `0 0 16px ${CYAN}`}} /> : null}
          </div>
          <div dir="rtl" style={{marginTop: 10, fontSize: 28, fontWeight: 700, color: 'rgba(255,255,255,0.7)'}}>
            {frame >= c.cut ? (
              <span>
                <span style={{color: '#fff'}}>{fa(109)} تکه</span> صدا ← <span style={{color: GOLD}}>{fa(8)} تکه</span> توی ریلز
              </span>
            ) : (
              <span>
                فیلم خام: <span style={{color: '#fff', ...LTR}}>{fa(mmss(rawDuration))}</span> دقیقه
              </span>
            )}
          </div>
        </Glass>
      </div>
      {/* rejected incomplete lines (real transcript) */}
      <div dir="rtl" style={{position: 'absolute', top: 960, left: 60, right: 60, display: 'flex', flexDirection: 'column', gap: 12}}>
        {REJECTS.map((r, i) => {
          const at = c.incomplete + i * 5;
          if (frame < at) return null;
          const q = sp(frame, at, 12, 190);
          const s = ease((frame - at - 6) / 8);
          const gone = frame >= c.camera ? ease((frame - c.camera - i * 2) / 10) : 0;
          return (
            <div key={r.t} style={{display: 'flex', alignItems: 'center', gap: 14, transform: `translateX(${(1 - q) * 300 + gone * -900}px)`, opacity: q * (1 - gone)}}>
              <div style={{position: 'relative', flex: 1, padding: '10px 20px', borderRadius: 18, background: 'rgba(14,6,30,0.82)', border: '2px solid rgba(255,255,255,0.18)', fontSize: 36, fontWeight: 800, color: 'rgba(255,255,255,0.85)'}}>
                {r.t}
                <div style={{position: 'absolute', left: 16, right: 16, top: '50%', height: 5, borderRadius: 3, background: RED, transform: `scaleX(${s})`, transformOrigin: 'right', boxShadow: `0 0 10px ${RED}`}} />
              </div>
              <div style={{display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 999, background: `${RED}33`, border: `2px solid ${RED}`, fontSize: 30, fontWeight: 900, color: '#fff', opacity: s}}>
                <X size={28} color={RED} /> {r.why}
              </div>
            </div>
          );
        })}
      </div>
      {/* moments he looked away (real frames) */}
      {frame >= c.camera - 2 ? (
        <div style={{position: 'absolute', top: 1000, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 24}}>
          {[1, 2, 3].map((n, i) => {
            const at = c.camera + i * 6;
            const q = sp(frame, at, 12, 180);
            const x = frame >= c.cut - 4 ? ease((frame - (c.cut - 4) - i * 3) / 10) : 0;
            return (
              <div key={n} style={{position: 'relative', width: 280, height: 340, borderRadius: 26, overflow: 'hidden', border: `4px solid ${RED}`, boxShadow: `0 0 26px ${RED}88`, transform: `scale(${q * (1 - x * 0.4)}) rotate(${(i - 1) * 4 + x * 30}deg) translateY(${x * 400}px)`, opacity: q * (1 - x)}}>
                <Img src={staticFile(`video8/away${n}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
                <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, padding: '10px 0', background: 'linear-gradient(0deg, rgba(120,0,30,0.9), rgba(120,0,30,0.5))', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, fontSize: 28, fontWeight: 900, color: '#fff'}}>
                  <EyeOff size={30} color="#fff" /> به لنز نه
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
      {frame >= c.cut ? (
        <Stamp at={c.cut} color={GOLD} top={1110} size={58}>
          <Scissors size={56} color={GOLD} /> بریده شد
        </Stamp>
      ) : null}
      <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', boxShadow: `inset 0 0 ${120 + bass * 80}px rgba(34,211,238,0.18)`}} />
    </AbsoluteFill>
  );
};

// ── tools card (full screen, he was looking at the laptop) ───────────────
const PAST = ['تست قبل از ارسال', 'گیمینگ با سرفیس؟', 'i5 یا i7؟', 'Surface ID', 'لپ‌تاپ با بودجه', 'نسل ۱۱', 'سه تا چک', 'این ریلز', 'به‌زودی…'];
const ToolsStage: React.FC<{c: {start: number; tools: number[]; all: number; end: number}}> = ({c}) => {
  const frame = useCurrentFrame();
  const bass = useBass();
  const inP = sp(frame, c.start - 2, 14, 160);
  const out = ease((frame - (c.end - 6)) / 8);
  const grid = frame >= c.all ? ease((frame - c.all) / 16) : 0;
  const tiles = [
    {t: 'زیرنویس', icon: CaptionsIcon, c: GOLD},
    {t: 'موشن', icon: Wand2, c: VIOLET},
    {t: 'موزیک', icon: Music, c: CYAN},
    {t: 'کاور', icon: ImageIcon, c: GREEN},
  ];
  return (
    <AbsoluteFill style={{opacity: inP * (1 - out), zIndex: 26}}>
      <Background intensity={1.3} />
      <AbsoluteFill style={{background: 'radial-gradient(60% 40% at 50% 40%, rgba(157,78,221,0.35), transparent 70%)'}} />
      {/* four tools */}
      <div dir="rtl" style={{position: 'absolute', top: 330, left: 60, right: 60, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 26, transform: `translateY(${-grid * 120}px) scale(${1 - grid * 0.45})`, transformOrigin: '50% 0%', opacity: 1 - grid * 0.4}}>
        {tiles.map((tl, i) => {
          const at = c.tools[i];
          const q = frame >= at - 2 ? sp(frame, at - 2, 11, 190) : 0;
          const Icon = tl.icon;
          const live = frame >= at;
          return (
            <div key={tl.t} style={{height: 400, borderRadius: 34, padding: 22, background: 'linear-gradient(160deg, rgba(16,7,34,0.92), rgba(34,12,66,0.88))', border: `3px solid ${live ? tl.c : 'rgba(255,255,255,0.15)'}`, boxShadow: live ? `0 0 ${24 + bass * 30}px ${tl.c}88` : 'none', transform: `scale(${0.5 + q * 0.5}) rotate(${(1 - q) * (i % 2 ? 8 : -8)}deg)`, opacity: Math.max(0.15, q), display: 'flex', flexDirection: 'column', justifyContent: 'space-between'}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                <div style={{width: 66, height: 66, borderRadius: 18, background: tl.c, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <Icon size={40} color="#140826" />
                </div>
                <div style={{fontSize: 52, fontWeight: 900, color: '#fff'}}>{tl.t}</div>
              </div>
              <ToolDemo i={i} at={at} color={tl.c} />
            </div>
          );
        })}
      </div>
      {/* every reel of this page */}
      {grid > 0 ? (
        <div style={{position: 'absolute', top: 640, left: 70, right: 70, opacity: grid, transform: `translateY(${(1 - grid) * 160}px)`}}>
          <div dir="rtl" style={{display: 'flex', alignItems: 'center', gap: 16, marginBottom: 22}}>
            <div style={{width: 96, height: 96, borderRadius: 99, padding: 4, background: `linear-gradient(135deg, ${GOLD}, ${VIOLET})`}}>
              <div style={{width: '100%', height: '100%', borderRadius: 99, background: '#140826', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <Img src={staticFile('logo-clean.png')} style={{height: 62}} />
              </div>
            </div>
            <div>
              <div style={{fontSize: 44, fontWeight: 900, color: '#fff', ...LTR}}>arbyte.ir</div>
              <div style={{fontSize: 28, fontWeight: 700, color: 'rgba(255,255,255,0.7)'}}>همه‌ی ریلزها، تدوین با AI</div>
            </div>
          </div>
          <div dir="rtl" style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8}}>
            {PAST.map((t, i) => {
              const q = sp(frame, c.all + 4 + i * 2, 12, 200);
              const self = i === 7;
              return (
                <div key={t} style={{position: 'relative', height: 240, borderRadius: 10, overflow: 'hidden', background: self ? `linear-gradient(160deg, ${GOLD}, ${GOLD2})` : `linear-gradient(160deg, ${i % 2 ? '#2a0f55' : '#3b1470'}, #120622)`, border: self ? '3px solid #fff' : '1px solid rgba(255,255,255,0.15)', transform: `scale(${q})`, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: 12}}>
                  <Play size={30} color={self ? '#140826' : '#fff'} fill={self ? '#140826' : '#fff'} style={{position: 'absolute', top: 12, left: 12}} />
                  <div style={{position: 'absolute', top: 12, right: 12, display: 'flex', alignItems: 'center', gap: 4, padding: '3px 10px', borderRadius: 999, background: self ? '#140826' : `${GOLD}33`, border: `1px solid ${GOLD}`, fontSize: 18, fontWeight: 800, color: GOLD, ...LTR}}>
                    <Sparkles size={16} color={GOLD} /> AI
                  </div>
                  <div style={{fontSize: 30, fontWeight: 900, color: self ? '#140826' : '#fff', lineHeight: 1.3}}>{t}</div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const ToolDemo: React.FC<{i: number; at: number; color: string}> = ({i, at, color}) => {
  const frame = useCurrentFrame();
  const bass = useBass();
  const t = frame - at;
  if (t < 0) return <div style={{height: 150}} />;
  if (i === 0) {
    const ws = ['هیچ', 'تدوینگری', 'ادیتش', 'نکرده'];
    const k = Math.floor(t / 9) % (ws.length + 2);
    return (
      <div dir="rtl" style={{height: 150, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 8}}>
        {ws.map((w, j) => (
          <span key={w} style={{fontSize: 36, fontWeight: 900, padding: '2px 10px', borderRadius: 10, color: j <= k ? '#fff' : 'rgba(255,255,255,0.35)', background: j === k ? color : 'transparent'}}>
            {w}
          </span>
        ))}
      </div>
    );
  }
  if (i === 1) {
    const x = (Math.sin(t / 10) + 1) / 2;
    return (
      <svg width="100%" height={150} viewBox="0 0 400 150">
        <path d="M 10 130 C 140 130, 160 20, 390 20" fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" />
        {[10, 390].map((cx, j) => (
          <rect key={j} x={cx - 10} y={(j ? 20 : 130) - 10} width={20} height={20} fill="#fff" transform={`rotate(45 ${cx} ${j ? 20 : 130})`} />
        ))}
        <circle cx={10 + x * 380} cy={130 - (1 - Math.pow(1 - x, 2.2)) * 110} r={16} fill={color} style={{filter: `drop-shadow(0 0 8px ${color})`}} />
      </svg>
    );
  }
  if (i === 2) {
    return (
      <div style={{height: 150, display: 'flex', alignItems: 'center', gap: 6}}>
        {Array.from({length: 18}, (_, j) => {
          const h = 20 + Math.abs(Math.sin(j * 1.3 + t / 6)) * 70 + bass * 50 * Math.abs(Math.cos(j));
          return <div key={j} style={{flex: 1, height: h, borderRadius: 4, background: color, boxShadow: `0 0 8px ${color}`}} />;
        })}
      </div>
    );
  }
  return (
    <div style={{height: 150, display: 'flex', justifyContent: 'center'}}>
      <div style={{width: 100, height: 150, borderRadius: 12, overflow: 'hidden', border: `3px solid ${color}`, position: 'relative', background: '#cdb4f5'}}>
        <Img src={staticFile('video8/cover/photo1080.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        <div style={{position: 'absolute', top: 8, left: 4, right: 4, fontSize: 13, fontWeight: 900, color: '#fff', textAlign: 'center', textShadow: '0 1px 4px #000'}}>هیچ تدوینگری</div>
      </div>
    </div>
  );
};

// ── taste loop ───────────────────────────────────────────────────────────
const TasteFx: React.FC<{c: {bad: number; worse: number; final: number; end: number}}> = ({c}) => {
  const frame = useCurrentFrame();
  const bubbles = [
    {t: 'این خوب نیست', icon: X, at: c.bad, x: 60, y: 1040, rot: -4, col: RED},
    {t: 'این بده، دوباره', icon: RotateCcw, at: c.worse, x: 430, y: 1180, rot: 3, col: RED},
  ];
  const fly = frame >= c.final ? ease((frame - c.final) / 14) : 0;
  const vers = frame >= c.final ? 4 : frame >= c.worse ? 3 : frame >= c.bad ? 2 : 1;
  const leave = interpolate(frame, [c.end - 8, c.end], [1, 0], clamp);
  return (
    <AbsoluteFill style={{zIndex: 36, opacity: leave}}>
      {bubbles.map((b, i) => {
        if (frame < b.at - 2) return null;
        const q = sp(frame, b.at - 2, 11, 200);
        const Icon = b.icon;
        return (
          <div key={b.t} dir="rtl" style={{position: 'absolute', top: b.y - fly * 900, left: b.x, transform: `scale(${q * (1 - fly * 0.5)}) rotate(${b.rot + fly * (i ? 40 : -40)}deg)`, opacity: q * (1 - fly)}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '16px 28px', borderRadius: '30px 30px 8px 30px', background: 'linear-gradient(135deg, #6d28d9, #9D4EDD)', boxShadow: `0 16px 40px rgba(0,0,0,0.5), 0 0 24px ${b.col}66`, fontSize: 48, fontWeight: 900, color: '#fff', whiteSpace: 'nowrap'}}>
              <Icon size={44} color="#fff" style={{padding: 4, borderRadius: 99, background: b.col}} /> {b.t}
            </div>
          </div>
        );
      })}
      {frame >= c.bad - 6 ? (
        <div style={{position: 'absolute', top: 300, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 12, ...LTR}}>
          {[1, 2, 3, 4].map((v) => {
            const on = v <= vers;
            const fin = v === 4;
            const q = on ? sp(frame, fin ? c.final : v === 3 ? c.worse : v === 2 ? c.bad : c.bad - 6, 12, 200) : 0;
            return (
              <div key={v} style={{display: 'flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 999, background: fin && on ? GOLD : 'rgba(14,6,30,0.85)', border: `2px solid ${on ? (fin ? GOLD : RED) : 'rgba(255,255,255,0.2)'}`, fontFamily: MONO, fontSize: 30, fontWeight: 800, color: fin && on ? '#140826' : '#fff', transform: `scale(${0.7 + q * 0.3})`, opacity: on ? 1 : 0.35, boxShadow: fin && on ? `0 0 30px ${GOLD}` : 'none'}}>
                v{v} {on ? fin ? <Check size={26} color="#140826" /> : <X size={26} color={RED} /> : null}
              </div>
            );
          })}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ── next: clean vs clutter ───────────────────────────────────────────────
const NextFx: React.FC<{c: {clutter: number; real: number; end: number}}> = ({c}) => {
  const frame = useCurrentFrame();
  const leave = interpolate(frame, [c.end - 8, c.end], [1, 0], clamp);
  if (frame < c.clutter - 4) return null;
  const words = ['۱۰۰ تا ابزار', 'ترفند مخفی', 'پرامپت جادویی', '۲۰ تا تب باز', 'هوش مصنوعی رایگان', 'کد عجیب'];
  const clean = ease((frame - (c.real - 12)) / 12);
  const q = sp(frame, c.clutter - 4, 12, 180);
  return (
    <AbsoluteFill style={{zIndex: 36, opacity: leave}}>
      {words.map((w, i) => {
        const a = (i / words.length) * Math.PI * 2 + frame / 40;
        const r = 330 * (1 - clean);
        return (
          <div key={w} dir="rtl" style={{position: 'absolute', top: 560 + Math.sin(a) * r * 0.5 - 30, left: 540 + Math.cos(a) * r - 150, width: 300, display: 'flex', justifyContent: 'center', opacity: q * (1 - clean), transform: `scale(${q * (1 - clean * 0.6)}) rotate(${Math.sin(a) * 8}deg)`}}>
            <div style={{padding: '8px 18px', borderRadius: 14, background: 'rgba(255,77,109,0.18)', border: `2px dashed ${RED}`, fontSize: 32, fontWeight: 800, color: 'rgba(255,255,255,0.85)', whiteSpace: 'nowrap', textDecoration: 'line-through'}}>{w}</div>
          </div>
        );
      })}
      <Stamp at={c.real} color={GREEN} top={1090} size={56} rot={-2}>
        <BadgeCheck size={54} color={GREEN} /> نتیجه‌ی واقعی
      </Stamp>
    </AbsoluteFill>
  );
};

// ── CTA ──────────────────────────────────────────────────────────────────
const TYPE = 'پرامپت';
const CtaFx: React.FC<{c: {start: number; word: number; comment: number; send: number; end: number}}> = ({c}) => {
  const frame = useCurrentFrame();
  const bass = useBass();
  const box = sp(frame, c.start, 13, 150);
  const typed = Math.round(interpolate(frame, [c.word - 2, c.word + 18], [0, TYPE.length], clamp));
  const sent = frame >= c.comment + 10;
  const tap = sent ? interpolate(frame - (c.comment + 10), [0, 4, 10], [1, 0.8, 1], clamp) : 1;
  const posted = sent ? sp(frame, c.comment + 14, 12, 180) : 0;
  const dm = frame >= c.send ? sp(frame, c.send, 13, 160) : 0;
  const heart = posted > 0 ? Math.sin(Math.min(1, (frame - c.comment - 14) / 20) * Math.PI) : 0;
  return (
    <AbsoluteFill style={{zIndex: 45}}>
      {/* the DM arriving */}
      {dm > 0 ? (
        <div style={{position: 'absolute', top: 210 + (1 - dm) * -260, left: 40, right: 40}}>
          <div dir="rtl" style={{display: 'flex', alignItems: 'center', gap: 16, padding: '16px 22px', borderRadius: 30, background: 'rgba(250,246,255,0.96)', boxShadow: `0 20px 50px rgba(0,0,0,0.45), 0 0 ${20 + bass * 30}px ${GOLD}88`}}>
            <div style={{width: 76, height: 76, borderRadius: 99, background: '#140826', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
              <Img src={staticFile('logo-clean.png')} style={{height: 52}} />
            </div>
            <div style={{flex: 1}}>
              <div style={{fontSize: 30, fontWeight: 900, color: '#140826', ...LTR, textAlign: 'right'}}>arbyte.ir</div>
              <div style={{fontSize: 32, fontWeight: 700, color: '#3b2a55'}}>📩 پرامپت کامل تدوین برات ارسال شد</div>
            </div>
            <MessageCircle size={44} color={NEON} />
          </div>
        </div>
      ) : null}
      {/* comment composer */}
      <div style={{position: 'absolute', left: 50, right: 50, top: 1330, transform: `translateY(${(1 - box) * 420}px)`, opacity: box}}>
        {posted > 0 ? (
          <div dir="rtl" style={{display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16, transform: `translateY(${(1 - posted) * 60}px)`, opacity: posted}}>
            <div style={{width: 64, height: 64, borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `linear-gradient(135deg, ${COLORS.neonHot}, ${NEON})`}}>
              <User size={36} color="#fff" />
            </div>
            <div style={{padding: '10px 24px', borderRadius: 24, background: 'rgba(14,6,30,0.88)', border: '2px solid rgba(255,255,255,0.2)'}}>
              <div style={{fontSize: 24, fontWeight: 700, color: 'rgba(255,255,255,0.6)'}}>شما · همین الان</div>
              <div style={{fontSize: 48, fontWeight: 900, color: GOLD}}>{TYPE}</div>
            </div>
            <Heart size={50} color={RED} fill={heart > 0.1 ? RED : 'transparent'} style={{transform: `scale(${1 + heart * 0.5})`}} />
          </div>
        ) : null}
        <div style={{borderRadius: 999, padding: '14px 18px', background: 'rgba(14,6,30,0.93)', border: `3px solid ${GOLD}`, boxShadow: `0 0 ${30 + bass * 30}px ${GOLD}88`}}>
          <div dir="rtl" style={{display: 'flex', alignItems: 'center', gap: 16}}>
            <div style={{width: 72, height: 72, borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `linear-gradient(135deg, ${COLORS.neonHot}, ${NEON})`}}>
              <User size={40} color="#fff" />
            </div>
            <div style={{flex: 1, fontSize: 54, fontWeight: 900, color: typed && !sent ? '#fff' : 'rgba(255,255,255,0.5)'}}>
              {typed && !sent ? <span style={{color: GOLD}}>{TYPE.slice(0, typed)}</span> : 'کامنت بنویس…'}
              {!sent && Math.floor(frame / 12) % 2 === 0 ? <span style={{color: GOLD}}>|</span> : null}
            </div>
            <div style={{width: 92, height: 92, borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', background: typed === TYPE.length && !sent ? `linear-gradient(135deg, #FFE08A, ${GOLD2})` : 'rgba(255,255,255,0.12)', transform: `scale(${tap})`}}>
              <Send size={44} color={typed === TYPE.length && !sent ? '#140826' : '#fff'} style={{transform: 'scaleX(-1)'}} />
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{start: number}> = ({start}) => {
  const frame = useCurrentFrame();
  const bass = useBass();
  const p = interpolate(frame - start, [0, 10], [0, 1], clamp);
  const s1 = sp(frame, start + 2, 12, 170);
  return (
    <AbsoluteFill style={{zIndex: 48}}>
      <AbsoluteFill style={{background: 'radial-gradient(80% 60% at 50% 45%, rgba(30,10,60,0.93), rgba(8,4,17,0.97))', opacity: p}} />
      <div dir="rtl" style={{position: 'absolute', top: 520, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, transform: `scale(${0.7 + s1 * 0.3})`, opacity: p}}>
        <Img src={staticFile('logo-clean.png')} style={{height: 170, filter: `drop-shadow(0 0 ${20 + bass * 30}px ${VIOLET})`}} />
        <div style={{fontSize: 56, fontWeight: 900, color: '#fff'}}>پرامپت این ریلز رو می‌خوای؟</div>
        <div style={{padding: '16px 64px', borderRadius: 999, background: `linear-gradient(135deg, #FFE08A, ${GOLD2})`, boxShadow: `0 0 ${50 + bass * 40}px ${GOLD}`, fontSize: 104, fontWeight: 900, color: '#140826'}}>پرامپت</div>
        <div style={{fontSize: 44, fontWeight: 900, color: GOLD}}>رو کامنت کن 👇</div>
        <div style={{marginTop: 24, fontSize: 34, fontWeight: 800, color: 'rgba(255,255,255,0.8)'}}>آربایت · فناوری با ظرافت</div>
      </div>
    </AbsoluteFill>
  );
};

// ── captions ─────────────────────────────────────────────────────────────
const kwColor = (w: string): string | null => {
  const n = normalize(w);
  const has = (ks: string[]) => ks.some((k) => n.startsWith(normalize(k)));
  if (has(['AI', 'کلاد', 'هیچوقت'])) return GOLD;
  if (has(['تدوینگری', 'ادیت'])) return RED;
  if (has(['سلیقه'])) return GOLD;
  if (has(['ناقص', 'دوربین'])) return RED;
  if (has(['زیرنویس', 'موشن', 'موزیک', 'کاور'])) return VIOLET;
  if (has(['آربایت'])) return VIOLET;
  if (has(['واقعی'])) return GREEN;
  if (has(['«پرامپت»', 'پرامپت', 'کامنت'])) return GOLD;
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
    if (prev && (w.seg !== prev.seg || w.start - prev.end > 0.4 || cur.length >= 3 || chars > 20)) flush();
    cur.push(w);
    if (/[.!?؟،؛:]$/.test(w.word)) flush();
  }
  flush();
  for (let i = 0; i < out.length; i++) {
    const nx = out[i + 1];
    out[i].end = nx ? Math.min(nx.start, out[i].end + 0.4) : out[i].end + 0.5;
  }
  return out;
};

const Captions: React.FC<{words: Word[]; hide: (frame: number) => boolean; bottom: (frame: number) => number}> = ({words, hide, bottom}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const chunks = useMemo(() => chunk(words), [words]);
  const c = chunks.find((x) => t >= x.start - 0.04 && t < x.end);
  if (!c || hide(frame)) return null;
  const enter = sp(frame, f(c.start - 0.04), 13, 170);
  return (
    <div dir="rtl" style={{position: 'absolute', left: 50, right: 50, bottom: bottom(frame), display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px 18px', transform: `translateY(${(1 - enter) * 50}px) scale(${0.85 + enter * 0.15})`, opacity: Math.min(1, enter * 1.5), zIndex: 40}}>
      {c.words.map((w, i) => {
        const spoken = t >= w.start;
        const live = spoken && t < w.end + 0.06;
        const col = kwColor(w.word);
        const wp = sp(frame, f(w.start), 12, 200);
        const latin = /^[A-Za-z]/.test(w.word);
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              fontSize: col ? 84 : 76,
              fontWeight: 900,
              lineHeight: 1.3,
              padding: col ? '0 18px' : '0 2px',
              borderRadius: 20,
              color: spoken ? (col === GOLD || col === GREEN ? '#140826' : '#fff') : 'rgba(255,255,255,0.45)',
              background: col && spoken ? `linear-gradient(135deg, ${col}, ${col}CC)` : 'transparent',
              boxShadow: col && spoken ? `0 0 ${24 + wp * 24}px ${col}, inset 0 1px 0 rgba(255,255,255,0.45)` : undefined,
              transform: `scale(${live ? 1 + 0.12 * wp : 1}) rotate(${col && live ? -2 : 0}deg)`,
              WebkitTextStroke: col && spoken && (col === GOLD || col === GREEN) ? undefined : '2px rgba(10,4,20,0.6)',
              paintOrder: 'stroke fill',
              textShadow: col && spoken && (col === GOLD || col === GREEN) ? 'none' : live ? '0 0 24px rgba(255,255,255,0.8), 0 5px 18px rgba(0,0,0,0.85)' : '0 5px 18px rgba(0,0,0,0.85)',
              ...(latin ? LTR : {}),
            }}
          >
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

// ── root ─────────────────────────────────────────────────────────────────
const FACE = {x: 555, y: 960};
const CIRCLE = {x: 40, y: 230, d: 320};
const FACE_SPAN = 520;
const ORIGIN_Y = 0.5; // zoom anchor (face height)

export const NoEditor: React.FC<V8Props> = ({duration, words, segments, beats, downbeats, hasMusic, musicStart, wave, rawDuration}) => {
  const frame = useCurrentFrame();
  const seg = (n: string) => segments.find((s) => s.name === n) ?? {name: n, start: 0, end: 0, cuts: []};
  const cue = (sg: string, keys: string[], fb: number, nth = 0) => {
    const ks = keys.map(normalize);
    const ws = words.filter((x) => x.seg === sg && ks.some((k) => normalize(x.word).startsWith(k)));
    const w = ws[nth] ?? ws[0];
    return f(w ? w.start : fb);
  };
  const cueEnd = (sg: string, keys: string[], fb: number, nth = 0) => {
    const ks = keys.map(normalize);
    const ws = words.filter((x) => x.seg === sg && ks.some((k) => normalize(x.word).startsWith(k)));
    const w = ws[nth] ?? ws[0];
    return f(w ? w.end : fb);
  };
  const S = {hook: seg('hook'), listen: seg('listen'), tools: seg('tools'), taste: seg('taste'), next: seg('next'), cta: seg('cta')};
  const total = f(duration + TAIL8);
  const hookLine2 = cue('hook', ['من'], 2.57);

  const c = {
    hook: {hich: cue('hook', ['هیچ'], 1.03), edit: cue('hook', ['ادیت'], 1.67), end: hookLine2},
    prompt: {
      start: hookLine2 - 4,
      files: cue('hook', ['فایلها'], 3.1),
      claude: cue('hook', ['کلاد'], 3.8),
      ask: [cue('hook', ['بهترین'], 4.6), cue('hook', ['موشن'], 6.14), cue('hook', ['صدا'], 7.32)],
      askEnd: [cueEnd('hook', ['کن'], 6.0, 0), cueEnd('hook', ['بساز'], 7.0), cueEnd('hook', ['کن'], 8.3, 1)],
      send: cueEnd('hook', ['کن'], 8.3, 1) + 4,
      end: f(S.hook.end) + 4,
    },
    listen: {start: f(S.listen.start), listen: cue('listen', ['خودش'], 8.51), incomplete: cue('listen', ['جملههای'], 9.81), camera: cue('listen', ['جاهایی'], 11.33), cut: cue('listen', ['برید'], 13.11), end: f(S.listen.end)},
    tools: {start: f(S.tools.start), tools: [cue('tools', ['زیرنویس'], 13.61), cue('tools', ['موشن'], 14.17), cue('tools', ['موزیک'], 14.61), cue('tools', ['کاور'], 15.37)], all: cue('tools', ['همهی'], 15.83), end: f(S.tools.end)},
    taste: {start: f(S.taste.start), ai: cue('taste', ['AI'], 19.36), taste: cue('taste', ['سلیقه'], 20.6), man: cue('taste', ['من'], 21.78), bad: cue('taste', ['خوب'], 24.0), worse: cue('taste', ['بده'], 24.86), final: cue('taste', ['تهش'], 25.36), end: f(S.taste.end)},
    next: {start: f(S.next.start), arbyte: cue('next', ['آربایت'], 28.34), clutter: cue('next', ['بدون'], 30.44), real: cue('next', ['واقعی'], 32.1), end: f(S.next.end)},
    cta: {start: f(S.cta.start), word: cue('cta', ['«پرامپت»', 'پرامپت'], 35.21, 1), comment: cue('cta', ['کامنت'], 36.07), send: cue('cta', ['ارسال'], 37.55), end: total},
  };

  // PiP while the raw take is analysed
  const pipStart = c.listen.start;
  const pipEnd = c.tools.start;
  const pipIn = ease((frame - (pipStart - 8)) / 16);
  const pipOut = ease((frame - (pipEnd - 6)) / 10);
  const pip = frame < pipEnd + 4 ? Math.max(0, pipIn) * (1 - Math.max(0, pipOut)) : 0;
  const toolsOn = frame >= c.tools.start - 2 && frame < c.tools.end + 2;

  // camera moves: cut punches + slow push, closer for the second hook
  const cuts = Object.values(S).flatMap((s) => [s.start, ...(s.cuts ?? [])]).map(f).sort((a, b) => a - b);
  let since = 999;
  cuts.forEach((x) => {
    if (frame >= x) since = frame - x;
  });
  const open = interpolate(frame, [0, 26], [1.25, 1], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)});
  const overshoot = interpolate(since, [0, 4, 12], [1.04, 0.99, 1], clamp);
  const segZoom = (fr: number) => {
    if (fr < c.prompt.start) return 1;
    if (fr < c.listen.start) return interpolate(fr, [c.prompt.start, c.listen.start], [1.0, 1.06]);
    if (fr < c.taste.start) return 1;
    if (fr < c.taste.final) return interpolate(fr, [c.taste.start, c.taste.final], [1.16, 1.24]);
    if (fr < c.next.start) return interpolate(fr, [c.taste.final, c.taste.final + 14], [1.24, 1.02], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)});
    if (fr < c.cta.start) return interpolate(fr, [c.next.start, c.cta.start], [1.04, 1.1]);
    return interpolate(fr, [c.cta.start, total], [1.08, 1.0], clamp);
  };
  const zoom = (frame < 26 ? open : 1) * segZoom(frame) * overshoot;

  const box = {x: lerp(0, CIRCLE.x, pip), y: lerp(0, CIRCLE.y, pip), w: lerp(1080, CIRCLE.d, pip), h: lerp(1920, CIRCLE.d, pip), r: lerp(0, CIRCLE.d / 2, pip)};
  const sc = lerp(zoom, CIRCLE.d / FACE_SPAN, pip);
  const ax = lerp(540, FACE.x, pip);
  const ay = lerp(1920 * ORIGIN_Y, FACE.y, pip);
  const vidLeft = lerp(540 * (1 - zoom), box.w / 2 - ax * sc, pip);
  const vidTop = lerp(1920 * ORIGIN_Y * (1 - zoom), box.h / 2 - ay * sc, pip);

  const beat = pulseAt(frame, beats, 7);
  const down = pulseAt(frame, downbeats, 10);
  const bigCuts = [c.prompt.start + 4, c.listen.start, c.tools.start, c.taste.start, c.taste.final, c.next.start, c.cta.start];
  const sinceBig = Math.min(...bigCuts.map((x) => (frame >= x ? frame - x : 999)), frame + 999);
  const flash = interpolate(sinceBig, [0, 3, 12], [0.55, 0.25, 0], clamp);

  const talk = words.map((w) => [w.start - 0.1, w.end + 0.16] as const);
  const last = words[words.length - 1];
  const musicVol = (fr: number) => {
    let s = 0;
    for (let i = -8; i <= 8; i++) {
      const t = (fr + i) / FPS;
      const on = talk.some(([a, b]) => t >= a && t <= b);
      const lastEnd = last ? last.end : duration;
      const b0 = t < 0.06 ? 0.5 : on ? 0.07 : t > lastEnd ? 0.32 : 0.2;
      const tot = duration + TAIL8;
      s += t > tot - 0.6 ? b0 * Math.max(0, (tot - t) / 0.6) : b0;
    }
    return s / 17;
  };

  const sfx: {at: number; src: string; vol: number}[] = [
    {at: 0, src: 'whoosh', vol: 0.4},
    {at: c.hook.hich + 4, src: 'error', vol: 0.22},
    {at: c.hook.edit, src: 'impact', vol: 0.45},
    {at: c.prompt.start, src: 'whoosh', vol: 0.32},
    ...[0, 1, 2].map((i) => ({at: c.prompt.files + i * 5, src: 'pop', vol: 0.26})),
    ...c.prompt.askEnd.map((x) => ({at: x, src: 'click', vol: 0.24})),
    {at: c.prompt.send, src: 'ding', vol: 0.28},
    {at: c.listen.start - 6, src: 'whoosh', vol: 0.34},
    ...[0, 1, 2, 3].map((i) => ({at: c.listen.incomplete + i * 5 + 6, src: 'error', vol: 0.12})),
    ...[0, 1, 2].map((i) => ({at: c.listen.camera + i * 6, src: 'pop', vol: 0.24})),
    {at: c.listen.cut, src: 'impact', vol: 0.4},
    {at: c.tools.start - 6, src: 'whoosh', vol: 0.34},
    ...c.tools.tools.map((x) => ({at: x - 2, src: 'pop', vol: 0.28})),
    {at: c.tools.all, src: 'whoosh', vol: 0.3},
    {at: c.taste.start - 4, src: 'whoosh', vol: 0.3},
    {at: c.taste.taste, src: 'impact', vol: 0.36},
    {at: c.taste.bad - 2, src: 'error', vol: 0.22},
    {at: c.taste.worse - 2, src: 'error', vol: 0.22},
    {at: c.taste.final, src: 'ding', vol: 0.34},
    {at: c.next.arbyte - 4, src: 'impact', vol: 0.3},
    {at: c.next.real, src: 'impact', vol: 0.36},
    {at: c.cta.start - 4, src: 'whoosh', vol: 0.32},
    ...[0, 1, 2, 3, 4, 5].map((i) => ({at: c.cta.word + i * 3, src: 'click', vol: 0.18})),
    {at: c.cta.comment + 10, src: 'pop', vol: 0.3},
    {at: c.cta.send, src: 'ding', vol: 0.32},
  ];

  const fullFrame = pip < 0.02 && !toolsOn;
  const endAt = f(duration) + 2;
  const tSec = frame / FPS;
  const gold = frame >= c.taste.final && frame < c.next.start ? 1 : 0;
  const hudOn = (frame < c.listen.start - 6 || (frame >= c.taste.start && frame < c.cta.start)) && !toolsOn ? 1 : 0;

  const capHide = (fr: number) => fr >= endAt;
  const capBottom = (fr: number) => (fr >= c.cta.start - 4 ? 700 : fr >= c.listen.start && fr < c.listen.end ? 300 : fr >= c.tools.start && fr < c.tools.end ? 300 : 400);

  return (
    <BeatProvider beats={beats} downbeats={downbeats}>
      <BassProvider enabled={hasMusic} musicStartFrame={0} musicTrimFrames={f(musicStart)} src={MUSIC_SRC}>
        <AbsoluteFill style={{background: COLORS.bgDeep, fontFamily: "'Vazirmatn', sans-serif", overflow: 'hidden'}}>
          <AbsoluteFill style={{transform: `scale(${1 + beat * 0.004 + down * 0.01})`}}>
            {pip > 0.02 ? <Background intensity={1.2} /> : null}
            {!toolsOn || pip > 0.02 ? (
              <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: box.r, overflow: 'hidden', zIndex: pip > 0.02 ? 30 : 0, boxShadow: pip > 0.02 ? `0 0 0 ${6 * pip}px #fff, 0 0 ${40 * pip}px ${CYAN}` : undefined}}>
                <div style={{position: 'absolute', left: vidLeft, top: vidTop, width: 1080 * sc, height: 1920 * sc}}>
                  <OffthreadVideo src={staticFile('video8/edit.mp4')} muted style={{width: '100%', height: '100%'}} />
                </div>
              </div>
            ) : null}
            {fullFrame ? <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(21,9,43,0.30) 0%, transparent 16%, transparent 70%, rgba(8,4,17,0.55) 100%)'}} /> : null}

            {/* behind the head */}
            {fullFrame && frame < c.hook.end + 6 ? <BehindHook c={c.hook} /> : null}
            {fullFrame && frame >= c.taste.ai - 4 && frame < c.taste.man + 30 ? <BehindTaste c={{ai: c.taste.ai, taste: c.taste.taste, end: c.taste.man + 30}} /> : null}
            {fullFrame && frame >= c.next.arbyte - 8 && frame < c.next.clutter + 4 ? <BehindNext c={{start: c.next.start, arbyte: c.next.arbyte, end: c.next.clutter + 4}} /> : null}
            {fullFrame ? (
              <AbsoluteFill style={{transform: `scale(${zoom})`, transformOrigin: `50% ${ORIGIN_Y * 100}%`, WebkitMaskImage: 'linear-gradient(180deg, #000 0px, #000 1080px, transparent 1240px)', zIndex: 2}}>
                <OffthreadVideo src={staticFile('video8/cutout.webm')} transparent muted style={{width: 1080, height: 1920}} />
              </AbsoluteFill>
            ) : null}

            {frame >= c.prompt.start && frame < c.prompt.end + 2 ? <PromptPanel c={c.prompt} /> : null}
            {frame >= c.listen.start - 8 && frame < c.listen.end + 2 ? <ListenStage c={c.listen} wave={wave} rawDuration={rawDuration} outDuration={duration} /> : null}
            {toolsOn ? <ToolsStage c={c.tools} /> : null}
            {frame >= c.taste.bad - 8 && frame < c.next.start + 2 ? <TasteFx c={{bad: c.taste.bad, worse: c.taste.worse, final: c.taste.final, end: c.next.start + 2}} /> : null}
            {frame >= c.taste.final && frame < c.next.start ? (
              <Stamp at={c.taste.final + 6} color={GOLD} top={390} size={52}>
                <BadgeCheck size={50} color={GOLD} /> نسخه‌ی نهایی
              </Stamp>
            ) : null}
            {frame >= c.next.clutter - 6 && frame < c.next.end + 2 ? <NextFx c={{clutter: c.next.clutter, real: c.next.real, end: c.next.end + 2}} /> : null}
            {frame >= c.cta.start - 4 && frame < endAt + 12 ? <CtaFx c={c.cta} /> : null}

            <Hud t={tSec} gold={gold} opacity={hudOn} />
            <Captions words={words} hide={capHide} bottom={capBottom} />
            {frame >= endAt ? <EndCard start={endAt} /> : null}
            <RenderSweep />
          </AbsoluteFill>
          {flash > 0 ? <AbsoluteFill style={{background: 'radial-gradient(circle, rgba(255,255,255,0.9), rgba(255,197,61,0.35) 45%, transparent 80%)', opacity: flash, mixBlendMode: 'screen', zIndex: 50}} /> : null}

          <Audio src={staticFile('video8/voice.wav')} />
          {hasMusic ? <Audio src={staticFile(MUSIC_SRC)} trimBefore={f(musicStart)} volume={musicVol} /> : null}
          {sfx.map((s, i) => (
            <Sequence key={i} from={Math.max(0, s.at)} durationInFrames={FPS} layout="none">
              <Audio src={staticFile(`video2/sfx/${s.src}.wav`)} volume={s.vol} />
            </Sequence>
          ))}
        </AbsoluteFill>
      </BassProvider>
    </BeatProvider>
  );
};
