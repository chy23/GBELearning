import { useState } from 'react';
import type { PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import { getScholarTitle } from '@modules/narrative';
import { soundVfx } from '@modules/sound-vfx';
import { isSubFeatureEnabledGlobal } from '@modules/index';
import {
  claimDailyPatrolQuest,
  computeCollectionStats,
  computeSubjectMastery,
  getDailyPatrolQuests,
} from '../logic/analyticsEngine';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Coins,
  Gift,
  Sparkles,
  Star,
} from 'lucide-react';

interface LearningAnalyticsViewProps {
  progress: PlayerProgress;
  onBack: () => void;
}

export function LearningAnalyticsView({ progress, onBack }: LearningAnalyticsViewProps) {
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const allowDailyQuest = isSubFeatureEnabledGlobal('learning-analytics.daily_quest');
  const allowMastery = isSubFeatureEnabledGlobal('learning-analytics.mastery');

  const masteryRows = computeSubjectMastery(progress);
  const collection = computeCollectionStats(progress);
  const quests = getDailyPatrolQuests(progress);
  const titleInfo = getScholarTitle(progress.level);

  async function handleClaim(questId: string) {
    setBusyId(questId);
    setNotice('');
    try {
      const res = claimDailyPatrolQuest(progress, questId);
      if (!res.ok || !res.nextProgress) {
        soundVfx.playWrong();
        setNotice(res.error ?? '領取失敗');
        return;
      }
      soundVfx.playLoot();
      await appStore.updateProgress(() => res.nextProgress!, `patrol_claim_${questId}`);
      setNotice(
        res.tacticalItemName
          ? `成功領取守護者巡邏獎勵！額外獲得戰術道具【${res.tacticalItemName}】×1（已放入背包，可用於戰鬥與小隊交換）！`
          : '成功領取守護者巡邏獎勵，星光碎片與智慧共鳴已入帳！',
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundVfx.playClick();
              onBack();
            }}
            className="clay-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border-2 border-blue-200 border-b-blue-300 text-sm font-bold text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" /> 返回大廳
          </button>
          <div>
            <h2 className="font-display text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-600" /> 學習分析＆守護者每日巡邏
            </h2>
            <p className="text-xs text-slate-500">
              追蹤三科熟練度星等、完成每日守護者巡邏任務領取額外星光碎片！
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border-2 border-emerald-200 text-emerald-800 text-xs font-extrabold">
          <Sparkles className="w-3.5 h-3.5" /> {titleInfo.title}（Lv.{progress.level}）
        </span>
      </div>

      {notice && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-800">
          {notice}
        </div>
      )}

      {/* 每日守護者巡邏任務 */}
      {allowDailyQuest && (
      <section className="space-y-3">
        <h3 className="font-display text-lg font-extrabold text-slate-800 flex items-center gap-2">
          <Gift className="w-5 h-5 text-amber-500" /> 今日守護者巡邏任務（每日自動重置）
        </h3>
        <div className="grid sm:grid-cols-2 gap-3.5">
          {quests.map((q) => {
            const pct = Math.min(100, Math.round((q.current / q.target) * 100));
            return (
              <div key={q.id} className="clay-card p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display font-extrabold text-slate-900 text-sm">{q.title}</h4>
                    <span className="text-[11px] font-extrabold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                      <Coins className="w-3 h-3" /> +{q.rewardCoins} / 共鳴 +{q.rewardExp}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{q.description}</p>
                  <div className="pt-1">
                    <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
                      <span>巡邏進度</span>
                      <span>
                        {q.current} / {q.target}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {q.claimed ? (
                  <div className="w-full py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-extrabold text-center inline-flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> 今日獎勵已領取
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!q.completed || busyId === q.id}
                    onClick={() => void handleClaim(q.id)}
                    className={`clay-btn w-full py-2 rounded-xl text-xs font-extrabold ${
                      q.completed
                        ? 'bg-amber-400 border-amber-600 text-slate-900'
                        : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {q.completed ? '立即領取巡邏獎勵' : '繼續巡邏中…'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
      )}

      {/* 三大知識領域熟練度分析 */}
      {allowMastery && (
      <>
      <section className="space-y-3">
        <h3 className="font-display text-lg font-extrabold text-slate-800">三大領域熟練度星等</h3>
        <div className="grid md:grid-cols-3 gap-4">
          {masteryRows.map((row) => (
            <div key={row.subject} className="clay-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-500">{row.realmName}</span>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                        row.stageTarget === 45
                          ? 'bg-purple-100 text-purple-700'
                          : row.stageTarget === 30
                            ? 'bg-sky-100 text-sky-700'
                            : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {row.isMaxCleared ? '進階完勝・重刷45關' : row.stageName}
                    </span>
                  </div>
                  <h4 className="font-display text-lg font-extrabold text-slate-900">{row.label}領域</h4>
                </div>
                <div className="flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${i < row.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                  <span>
                    {row.stageName}：已通關 {row.clearedFloors} / {row.stageTarget} 關
                  </span>
                  <span>{row.masteryPct}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"
                    style={{ width: `${row.masteryPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs font-bold pt-1 text-slate-600">
                <span>領域徽章：{row.badges} 枚</span>
                <span className={row.pendingWrongCount > 0 ? 'text-rose-600' : 'text-emerald-600'}>
                  待解析弱點：{row.pendingWrongCount} 題
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 冒險收集度總覽 */}
      <section className="clay-card p-5">
        <h3 className="font-display text-base font-extrabold text-slate-800 mb-3">冒險圖鑑收集度</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="rounded-2xl bg-blue-50 p-3">
            <div className="text-xs font-bold text-blue-700">七階裝備</div>
            <div className="font-display text-xl font-extrabold text-blue-900 mt-0.5">
              {collection.gearOwned} / {collection.gearTotal}
            </div>
          </div>
          <div className="rounded-2xl bg-pink-50 p-3">
            <div className="text-xs font-bold text-pink-700">冒險寵物</div>
            <div className="font-display text-xl font-extrabold text-pink-900 mt-0.5">
              {collection.petsOwned} / {collection.petsTotal}
            </div>
          </div>
          <div className="rounded-2xl bg-emerald-50 p-3">
            <div className="text-xs font-bold text-emerald-700">奇幻坐騎</div>
            <div className="font-display text-xl font-extrabold text-emerald-900 mt-0.5">
              {collection.mountsOwned} / {collection.mountsTotal}
            </div>
          </div>
          <div className="rounded-2xl bg-amber-50 p-3">
            <div className="text-xs font-bold text-amber-700">小島舒適度</div>
            <div className="font-display text-xl font-extrabold text-amber-900 mt-0.5">
              {collection.islandComfort}
            </div>
          </div>
        </div>
      </section>
      </>
      )}
    </div>
  );
}
