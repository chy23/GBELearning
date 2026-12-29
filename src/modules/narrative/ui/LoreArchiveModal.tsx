import type { PlayerProgress } from '@core/types';
import {
  CONTINENT_LORE_CARDS,
  getCurrentStoryChapter,
  STORY_CHAPTERS,
} from '../data/loreData';
import { BookOpen, Lock, Sparkles, X } from 'lucide-react';

interface LoreArchiveModalProps {
  progress: PlayerProgress;
  onClose: () => void;
}

export function LoreArchiveModal({ progress, onClose }: LoreArchiveModalProps) {
  const currentChapter = getCurrentStoryChapter(progress);
  const unlockedCount = CONTINENT_LORE_CARDS.filter((c) => c.isUnlocked(progress)).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="clay-card max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5" /> 啟蒙大陸・大陸傳說檔案 ({unlockedCount}/{CONTINENT_LORE_CARDS.length})
            </span>
            <h3 className="font-display text-xl font-extrabold text-slate-900 mt-1.5">
              遺忘之霧與真理之樹・冒險章節
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-500 cursor-pointer"
            aria-label="關閉檔案"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4 章節劇情推進條 */}
        <div className="grid sm:grid-cols-2 gap-2.5">
          {STORY_CHAPTERS.map((ch) => {
            const active = ch.step === currentChapter;
            const passed = ch.step < currentChapter;
            return (
              <div
                key={ch.id}
                className={`rounded-2xl border-2 p-3.5 ${
                  active
                    ? 'border-blue-400 bg-blue-50/70'
                    : passed
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-slate-200 bg-slate-50/60 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className={active ? 'text-blue-700' : passed ? 'text-emerald-700' : 'text-slate-500'}>
                    {ch.name}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-slate-200">
                    {active ? '進行中' : passed ? '已完成' : '未抵達'}
                  </span>
                </div>
                <p className="text-[11px] font-bold text-slate-600 mt-1">{ch.subtitle}</p>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{ch.desc}</p>
              </div>
            );
          })}
        </div>

        {/* 大陸傳說檔案卡 */}
        <div className="space-y-2.5">
          <h4 className="font-display font-extrabold text-slate-800 text-sm flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-blue-600" /> 已收集的大陸傳說檔案
          </h4>
          <div className="grid sm:grid-cols-2 gap-3">
            {CONTINENT_LORE_CARDS.map((card) => {
              const unlocked = card.isUnlocked(progress);
              return (
                <div
                  key={card.id}
                  className={`rounded-2xl border-2 p-4 ${
                    unlocked
                      ? 'border-amber-200 bg-gradient-to-br from-amber-50/60 to-white'
                      : 'border-slate-200 bg-slate-100/70 text-slate-400'
                  }`}
                >
                  <div className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                    {!unlocked && <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                    {card.title}
                  </div>
                  <p className="text-xs mt-1.5 leading-relaxed text-slate-600">
                    {unlocked ? card.summary : `尚未解鎖：${card.unlockRequirementText}`}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
