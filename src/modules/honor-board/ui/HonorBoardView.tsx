import { useCallback, useEffect, useState } from 'react';
import type { UserProfile } from '@core/types';
import { repository } from '@core/repository';
import type { HonorBoardData } from '@core/repository';
import { soundVfx } from '@modules/sound-vfx';
import { isSubFeatureEnabledGlobal } from '@modules/index';
import { PeerProfileModal } from '@modules/character-profile';
import {
  ArrowLeft,
  Award,
  Flame,
  RefreshCw,
  Shield,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';

interface HonorBoardViewProps {
  user: UserProfile;
  token: string;
  onBack: () => void;
}

export function HonorBoardView({ user, token, onBack }: HonorBoardViewProps) {
  const [tab, setTab] = useState<'weekly' | 'dual' | 'squads'>('weekly');
  const [board, setBoard] = useState<HonorBoardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [inspectPeerId, setInspectPeerId] = useState<string | null>(null);
  const allowPeerProfile = isSubFeatureEnabledGlobal('honor-board.peer_profile');

  const loadBoard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await repository.fetchHonorBoard(token);
      if (res.ok && res.board) setBoard(res.board);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  const medal = (idx: number) => (idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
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
              <Trophy className="w-5 h-5 text-amber-500" /> 班級榮譽殿堂（每週進步王・雙軌榜・小組進度）
            </h2>
            <p className="text-xs text-slate-500">
              不管起點在哪裡，只要這週認真答題進步，每個人都能登上榮譽榜！
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadBoard()}
          className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> 更新榜單
        </button>
      </div>

      {/* 三大分頁 */}
      <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1.5 rounded-2xl">
        {[
          { id: 'weekly' as const, label: '📈 每週進步王', active: 'text-emerald-700' },
          { id: 'dual' as const, label: '🏆 雙軌榮譽榜', active: 'text-amber-700' },
          { id: 'squads' as const, label: '🛡️ 小組攻略進度', active: 'text-indigo-700' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              soundVfx.playClick();
              setTab(t.id);
            }}
            className={`py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
              tab === t.id ? `bg-white ${t.active} shadow-xs` : 'text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading || !board ? (
        <div className="clay-card p-12 text-center text-sm font-bold text-slate-500">
          正在統計全班最新榮譽榜…
        </div>
      ) : (
        <>
          {/* 1. 每週進步王 */}
          {tab === 'weekly' && (
            <section className="clay-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-extrabold text-emerald-800 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-600" /> 近 7 天「每週進步王」排行
                </h3>
                <span className="text-[11px] font-bold text-slate-500">
                  計分方式：近 7 天答對題數 ×15 ＋ 總作答題數 ×5
                </span>
              </div>

              {board.weeklyMostImproved.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">本週尚無作答紀錄，快去挑戰關卡搶下第一名！</p>
              ) : (
                <div className="space-y-2">
                  {board.weeklyMostImproved.map((row, idx) => {
                    const isMe = row.userId === user.userId;
                    return (
                      <div
                        key={row.userId}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 border-2 ${
                          isMe
                            ? 'bg-emerald-50 border-emerald-400'
                            : idx < 3
                              ? 'bg-amber-50/60 border-amber-200'
                              : 'bg-white border-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-8 text-center font-display text-base font-extrabold">
                            {medal(idx)}
                          </span>
                          <div>
                            <div className="font-extrabold text-slate-900 text-sm">
                              {allowPeerProfile ? (
                              <button
                                type="button"
                                onClick={() => {
                                  soundVfx.playClick();
                                  setInspectPeerId(row.userId);
                                }}
                                title="點擊查看同學冒險名片"
                                className="hover:text-indigo-700 underline decoration-dotted underline-offset-2 cursor-pointer"
                              >
                                {row.seatNo ? `${row.seatNo}號 ` : ''}
                                {row.displayName}
                              </button>
                              ) : (
                                <span>
                                  {row.seatNo ? `${row.seatNo}號 ` : ''}
                                  {row.displayName}
                                </span>
                              )}
                              {isMe && (
                                <span className="ml-1.5 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px]">
                                  我
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 font-semibold">
                              Lv.{row.level}・本週作答 {row.weeklyAnswered} 題・答對 {row.weeklyCorrect} 題（{row.weeklyRate}%）
                            </div>
                          </div>
                        </div>
                        <div className="font-display text-base font-extrabold text-emerald-700">
                          +{row.growthScore} 成長分
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* 2. 雙軌榮譽榜（總戰力榜 ＋ 勤學正確率榜） */}
          {tab === 'dual' && (
            <div className="grid md:grid-cols-2 gap-4">
              <section className="clay-card p-5 space-y-3">
                <h3 className="font-display text-base font-extrabold text-amber-800 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" /> 榮譽軌一：智慧總戰力榜
                </h3>
                <div className="space-y-2">
                  {board.powerRankings.map((row, idx) => (
                    <div
                      key={row.userId}
                      className={`flex items-center justify-between rounded-xl px-3 py-2.5 border text-xs ${
                        row.userId === user.userId
                          ? 'bg-amber-50 border-amber-400 font-extrabold'
                          : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 text-center font-display font-extrabold">{medal(idx)}</span>
                        <span className="font-extrabold text-slate-800">
                          {row.seatNo ? `${row.seatNo}號 ` : ''}
                          {row.displayName}
                        </span>
                      </div>
                      <span className="font-bold text-amber-800">
                        Lv.{row.level}・通關 {row.totalFloors} 關
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="clay-card p-5 space-y-3">
                <h3 className="font-display text-base font-extrabold text-blue-800 flex items-center gap-2">
                  <Award className="w-5 h-5 text-blue-500" /> 榮譽軌二：近 7 天精準勤學榜
                </h3>
                <div className="space-y-2">
                  {board.diligenceRankings.map((row, idx) => (
                    <div
                      key={row.userId}
                      className={`flex items-center justify-between rounded-xl px-3 py-2.5 border text-xs ${
                        row.userId === user.userId
                          ? 'bg-blue-50 border-blue-400 font-extrabold'
                          : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 text-center font-display font-extrabold">{medal(idx)}</span>
                        <span className="font-extrabold text-slate-800">
                          {row.seatNo ? `${row.seatNo}號 ` : ''}
                          {row.displayName}
                        </span>
                      </div>
                      <span className="font-bold text-blue-700">
                        正確率 {row.weeklyRate}%（{row.weeklyAnswered} 題）
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* 3. 小組攻略進度榜 */}
          {tab === 'squads' && (
            <section className="clay-card p-5 space-y-4">
              <h3 className="font-display text-base font-extrabold text-indigo-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" /> 全班守望者小組攻略進度
              </h3>
              {board.squadProgress.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  老師尚未於後台建立守望者小隊分組，建立後即會即時顯示各組討伐進度！
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {board.squadProgress.map((sq, idx) => (
                    <div
                      key={sq.squadId}
                      className="rounded-2xl bg-gradient-to-br from-indigo-50/70 to-white border-2 border-indigo-200 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-display font-extrabold text-slate-900 text-base flex items-center gap-1.5">
                          <span>{medal(idx)}</span>
                          <span>{sq.name}</span>
                        </div>
                        <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-600 text-white">
                          第 {sq.raidTier} 階・{sq.memberCount} 人
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5 text-rose-500" /> {sq.bossName}
                        </span>
                        <span className="text-indigo-700">攻略 {sq.progressPct}%</span>
                      </div>
                      <div className="h-3 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-rose-500 transition-all"
                          style={{ width: `${sq.progressPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Shield className="w-3.5 h-3.5 text-amber-500" /> 已破護盾：{sq.brokenShields} / 3
                        </span>
                        <span>
                          {sq.currentHp <= 0
                            ? '🏆 本階已討伐！'
                            : `剩餘血量 ${sq.currentHp.toLocaleString()} / ${sq.maxHp.toLocaleString()}`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}

      {allowPeerProfile && inspectPeerId && (
        <PeerProfileModal
          targetUserId={inspectPeerId}
          token={token}
          onClose={() => setInspectPeerId(null)}
        />
      )}
    </div>
  );
}
