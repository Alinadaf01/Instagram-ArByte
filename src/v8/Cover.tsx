import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {AudioLines, Scissors, Sparkles, Wand2} from 'lucide-react';
import {COLORS} from '../config';
import {loadFonts} from '../lib/fonts';

loadFonts();

// Cover for reel #8 on the presenter's own frame (no grade). Headline on the
// wall above the head (inside the 4:5 grid band 285–1635); the cut-out
// head overlaps the bottom of «AI» so it reads as part of the set.
const GOLD = '#FFC53D';
const GOLD2 = '#FFB020';
const VIOLET = '#C77DFF';
const CYAN = '#22D3EE';
const RED = '#FF4D6D';

export const NoEditorCover: React.FC = () => (
  <AbsoluteFill style={{fontFamily: "'Vazirmatn', sans-serif", background: COLORS.bgDeep}}>
    <Img src={staticFile('video8/cover/photo1080.jpg')} style={{width: 1080, height: 1920}} />
    <AbsoluteFill style={{background: 'radial-gradient(80% 22% at 50% 24%, rgba(21,9,43,0.78), rgba(21,9,43,0.35) 62%, transparent 90%)'}} />
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(21,9,43,0.55) 0%, transparent 26%, transparent 64%, rgba(8,4,17,0.8) 100%)'}} />
    <div dir="rtl" style={{position: 'absolute', top: 290, left: 0, right: 0, textAlign: 'center'}}>
      <div style={{display: 'inline-flex', alignItems: 'center', gap: 12, padding: '8px 30px', borderRadius: 999, background: 'rgba(8,4,17,0.85)', border: `3px solid ${GOLD}`, boxShadow: `0 0 30px ${GOLD}99`, fontSize: 44, fontWeight: 900, color: '#fff'}}>
        <Sparkles size={42} color={GOLD} /> ساخته‌شده با <span style={{direction: 'ltr', color: GOLD}}>Claude</span>
      </div>
      <div style={{marginTop: 16, fontSize: 108, fontWeight: 900, lineHeight: 1.12, color: '#fff', textShadow: `0 0 24px ${COLORS.neon}, 0 8px 22px rgba(0,0,0,0.6)`}}>
        <span style={{color: '#fff'}}>هیچ </span>
        <span style={{color: RED, textShadow: `0 0 26px ${RED}, 0 8px 22px rgba(0,0,0,0.6)`}}>تدوینگری</span>
        <br />
        ادیتش نکرده
      </div>
      <div style={{marginTop: -24, fontSize: 250, fontWeight: 900, lineHeight: 1.05, direction: 'ltr', background: `linear-gradient(180deg, #FFF3C4, ${GOLD} 45%, ${GOLD2})`, WebkitBackgroundClip: 'text', color: 'transparent', filter: `drop-shadow(0 0 40px ${GOLD}AA)`}}>AI</div>
    </div>
    <Img src={staticFile('video8/cover/cutout.png')} style={{position: 'absolute', inset: 0, width: 1080, height: 1920}} />
    <div dir="rtl" style={{position: 'absolute', top: 1430, left: 30, right: 30, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14}}>
      {(
        [
          [Scissors, 'انتخاب برداشت', GOLD],
          [AudioLines, 'تمیزکاری صدا', CYAN],
          [Wand2, 'موشن', VIOLET],
        ] as const
      ).map(([Icon, t, c]) => (
        <div key={t} style={{display: 'flex', alignItems: 'center', gap: 10, padding: '10px 22px', borderRadius: 999, background: 'rgba(8,4,17,0.88)', border: `3px solid ${c}`, boxShadow: `0 0 24px ${c}`, fontSize: 40, fontWeight: 900, color: '#fff'}}>
          <Icon size={38} color={c} />
          {t}
        </div>
      ))}
    </div>
    <div dir="rtl" style={{position: 'absolute', top: 1560, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div style={{padding: '8px 30px', borderRadius: 999, background: 'rgba(8,4,17,0.85)', border: `2px solid ${VIOLET}`, fontSize: 38, fontWeight: 900, color: '#fff'}}>
        پرامپتش رو <span style={{color: GOLD}}>رایگان</span> می‌دم 👇
      </div>
    </div>
  </AbsoluteFill>
);
