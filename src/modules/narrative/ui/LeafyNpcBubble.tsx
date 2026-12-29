import { useEffect, useState } from 'react';
import { LEAFY_NPC } from '../data/loreData';
import type { LeafyDialogueLine, LeafyMood } from '../data/loreData';

interface LeafyNpcBubbleProps {
  line: LeafyDialogueLine;
  compact?: boolean;
  onNextLine?: () => void;
}

function LeafyAvatarSvg({ mood }: { mood: LeafyMood }) {
  const leafColor = mood === 'battle' ? '#FBBF24' : mood === 'sweat' ? '#93C5FD' : '#34D399';
  const leafTilt = mood === 'sweat' ? 'rotate(18 40 20)' : mood === 'battle' ? 'rotate(-10 40 20)' : '';
  return (
    <svg viewBox="0 0 80 80" className="w-12 h-12" role="img" aria-label="葉芽精靈">
      {/* 頭頂發光嫩葉 */}
      <g transform={leafTilt}>
        <path d="M40 26 Q38 14 48 8 Q54 18 42 26 Z" fill={leafColor} stroke="#064E3B" strokeWidth="2.4" />
        <path d="M40 26 Q30 16 24 14 Q26 24 38 26 Z" fill="#6EE7B7" stroke="#064E3B" strokeWidth="2.2" />
      </g>
      {/* 圓滾滾精靈身體 */}
      <circle cx="40" cy="48" r="22" fill="#ECFDF5" stroke="#065F46" strokeWidth="2.8" />
      <ellipse cx="40" cy="54" rx="15" ry="10" fill="#D1FAE5" />
      {/* 表情 */}
      {mood === 'sweat' ? (
        <>
          <path d="M29 45 Q33 41 37 45" fill="none" stroke="#064E3B" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M43 45 Q47 41 51 45" fill="none" stroke="#064E3B" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M36 55 Q40 52 44 55" fill="none" stroke="#064E3B" strokeWidth="2.4" strokeLinecap="round" />
          {/* 小汗滴 */}
          <path d="M58 34 Q63 40 58 44 Q53 40 58 34 Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.5" />
        </>
      ) : mood === 'battle' ? (
        <>
          <circle cx="33" cy="46" r="3.4" fill="#064E3B" />
          <circle cx="47" cy="46" r="3.4" fill="#064E3B" />
          <line x1="28" y1="39" x2="37" y2="42" stroke="#064E3B" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="52" y1="39" x2="43" y2="42" stroke="#064E3B" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M35 55 Q40 60 45 55" fill="none" stroke="#064E3B" strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="33" cy="46" r="3.6" fill="#064E3B" />
          <circle cx="47" cy="46" r="3.6" fill="#064E3B" />
          <circle cx="34.2" cy="44.8" r="1.3" fill="#FFFFFF" />
          <circle cx="48.2" cy="44.8" r="1.3" fill="#FFFFFF" />
          <path d="M34 54 Q40 60 46 54" fill="none" stroke="#064E3B" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      <ellipse cx="26" cy="52" rx="3.5" ry="2" fill="#FB7185" opacity="0.55" />
      <ellipse cx="54" cy="52" rx="3.5" ry="2" fill="#FB7185" opacity="0.55" />
    </svg>
  );
}

const MOOD_RING: Record<LeafyMood, string> = {
  glow: 'border-emerald-300 shadow-[0_0_20px_rgba(52,211,153,0.45)]',
  battle: 'border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.45)]',
  sweat: 'border-sky-300 shadow-[0_0_18px_rgba(125,211,252,0.42)]',
};

const MOOD_TAG: Record<LeafyMood, { label: string; cls: string }> = {
  glow: { label: '葉芽・共鳴發光', cls: 'text-emerald-300' },
  battle: { label: '葉芽・破霧應援', cls: 'text-amber-300' },
  sweat: { label: '葉芽・暖心擋招', cls: 'text-sky-300' },
};

/**
 * 毛玻璃引路人「葉芽 (Leafy)」對話氣泡元件（支援打字機特效與 reduced-motion）
 */
export function LeafyNpcBubble({ line, compact = false, onNextLine }: LeafyNpcBubbleProps) {
  const [displayed, setDisplayed] = useState(line.text);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayed(line.text);
      setTyping(false);
      return;
    }

    setDisplayed('');
    setTyping(true);
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      setDisplayed(line.text.slice(0, idx));
      if (idx >= line.text.length) {
        window.clearInterval(timer);
        setTyping(false);
      }
    }, 26);

    return () => window.clearInterval(timer);
  }, [line.id, line.text]);

  const tag = MOOD_TAG[line.mood];

  return (
    <div className="flex items-end gap-3 w-full">
      <button
        type="button"
        onClick={onNextLine}
        title={`${LEAFY_NPC.profile.name}（${LEAFY_NPC.profile.title}）`}
        className={`w-14 h-14 rounded-full shrink-0 flex items-center justify-center bg-slate-900/90 border-2 transition cursor-pointer hover:scale-105 ${MOOD_RING[line.mood]}`}
      >
        <LeafyAvatarSvg mood={line.mood} />
      </button>

      <div
        className={`flex-1 rounded-[20px] rounded-bl-sm bg-slate-900/88 backdrop-blur-md border border-white/20 shadow-lg text-slate-50 ${
          compact ? 'px-4 py-2.5' : 'px-5 py-3.5'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className={`text-[11px] font-extrabold tracking-wide ${tag.cls}`}>{tag.label}</span>
          {onNextLine && (
            <button
              type="button"
              onClick={onNextLine}
              className="text-[11px] font-bold text-slate-300 hover:text-white transition cursor-pointer"
            >
              點小芽聊聊 ▸
            </button>
          )}
        </div>
        <p className={`${compact ? 'text-xs sm:text-sm' : 'text-sm'} leading-relaxed font-medium text-slate-100`}>
          {displayed}
          {typing && <span className="inline-block ml-0.5 text-emerald-300 animate-pulse">▍</span>}
        </p>
      </div>
    </div>
  );
}
