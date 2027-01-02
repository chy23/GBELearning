import { useCallback, useEffect, useState } from 'react';
import type { Subject, UserProfile } from '@core/types';
import { repository } from '@core/repository';
import type { WorldBossState } from '@core/repository';
import { appStore } from '@core/store';
import { eventBus } from '@core/event-bus';
import { getAssetUrl } from '@data/assets/assetManifest';
import type { RaidBattleContext } from '@modules/battle/ui/BattleView';
import { soundVfx } from '@modules/sound-vfx';
import { getWorldBossScheduleStatus } from '../logic/worldBossSchedule';
import {
  ArrowLeft,
  Clock,
  Flame,
  Gift,
  RefreshCw,
  Swords,
  Trophy,
} from 'lucide-react';

interface WorldBossViewProps {
  user: UserProfile;
  token: string;
  battleEnabled?: boolean;
  onStartWorldBossBattle: (subject: Subject, raidContext: RaidBattleContext) => void;
  onBack: () => void;
}

export function WorldBossView({
  user,
  token,
  battleEnabled = true,
  onStartWorldBossBattle,
  onBack,
}: WorldBossViewProps) {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [forceOpen, setForceOpen] = useState(false);
  const [boss, setBoss] = useState<WorldBossState | null>(null);
  const [notice, setNotice] = useState('');

  const loadBoss = useCallback(async () => {
    setLoading(true);
    try {
      const res = await repository.fetchWorldBoss(token);
      if (res.ok) {
        setIsOpen(res.isOpen);
        setForceOpen(Boolean(res.forceOpen));
        setBoss(res.boss);
      } else if (res.error) {
        setNotice(`⚠️ ${res.error}`);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadBoss();
  }, [loadBoss]);

  // 打完世界王結算回傳或領獎後，自動即時同步最新全班血量與戰報，不需手動按「同步血量」
  useEffect(() => {
    return eventBus.on('world_boss:updated', ({ boss: nextBoss }) => {
      setBoss(nextBoss);
    });
  }, []);

  const schedule = getWorldBossScheduleStatus(Date.now(), forceOpen);
  const effectiveOpen = isOpen || schedule.isOpen;
  const raidBgUrl = getAssetUrl('backgrounds', 'bg-raid');
  const raidBossUrl = getAssetUrl('monsters', 'raid_chaos_behemoth');

  async function handleClaimReward() {
    setBusy(true);
    setNotice('');
    try {
      const res = await repository.claimWorldBossReward(token);
      if (!res.ok) {
        soundVfx.playWrong();
        setNotice(`⚠️ ${res.error ?? '領取失敗'}`);
        return;
      }
      if (res.progress) {
        await appStore.updateProgress(() => res.progress!, 'world_boss_weekend_reward');
      }
      if (res.boss) {
        setBoss(res.boss);
        eventBus.emit('world_boss:updated', { boss: res.boss });
      }
      soundVfx.playVictory();
      setNotice(
        `🎉 成功領取週末世界王全班勝利獎勵！獲得 +${res.rewardCoins} 星光碎片、+${res.rewardExp} 智慧共鳴，以及戰術道具【${(res.tacticalNames ?? []).join('、')}】！`,
      );
    } finally {
      setBusy(false);
    }
  }

  function launchSubjectAttack(subject: Subject) {
    if (!boss || !effectiveOpen || boss.currentHp <= 0 || !battleEnabled) return;
    soundVfx.playClick();
    onStartWorldBossBattle(subject, {
      squadId: `world-${boss.weekendId}`,
      squadName: '全班週末世界魔王戰',
      bossName: boss.bossName,
      bossCurrentHp: boss.currentHp,
      bossMaxHp: boss.maxHp,
      isWeakened: false,
      remainingDailyCap: 8000,
      cheerTag: '全班集火世界大魔王！',
      onRelayComplete: async ({ damageDealt }) => {
        const res = await repository.submitWorldBossHit({ subject, damageDealt }, token);
        if (!res.ok) return `⚠️ 傷害同步失敗：${res.error ?? '未知錯誤'}`;
        if (res.boss) {
          eventBus.emit('world_boss:updated', { boss: res.boss });
        }
        if (res.defeatedNow) return '🏆 你打出了全班最後一擊！成功擊敗本週末世界大魔王，快回去領全班大獎！';
        return `🔥 已對世界大魔王造成 ${res.appliedDamage} 點全班共享傷害！`;
      },
    });
  }

  const hpPct = boss ? Math.max(0, Math.min(100, Math.round((boss.currentHp / Math.max(1, boss.maxHp)) * 100))) : 100;
  const defeated = Boolean(boss && boss.currentHp <= 0);
  const myContrib = boss?.contributions?.[user.userId];
  const alreadyClaimed = Boolean(boss?.rewardClaimedUserIds?.includes(user.userId));
  const topContributors = boss
    ? Object.entries(boss.contributions ?? {})
        .map(([uid, v]) => ({ userId: uid, ...v }))
        .sort((a, b) => b.totalDamage - a.totalDamage)
        .slice(0, 10)
    : [];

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
              <Flame className="w-5 h-5 text-orange-500" /> 週末限時・全班世界魔王戰
            </h2>
            <p className="text-xs text-slate-500">
              {schedule.scheduleLabel}（台灣時間）｜全班一起集火討伐，勝利全員領取週末限定大禮！
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadBoss()}
          className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> 同步血量
        </button>
      </div>

      {/* 開放時段狀態條 */}
      <div
        className={`rounded-2xl border-2 px-4 py-3 text-sm font-extrabold flex flex-wrap items-center justify-between gap-2 ${
          effectiveOpen
            ? 'bg-gradient-to-r from-orange-50 to-amber-50 border-orange-300 text-orange-900'
            : 'bg-slate-100 border-slate-300 text-slate-700'
        }`}
      >
        <span className="inline-flex items-center gap-2">
          <Clock className="w-4 h-4" /> {schedule.statusText}
        </span>
        {myContrib && (
          <span className="text-xs px-3 py-1 rounded-full bg-white border border-orange-200 text-orange-800">
            本週末我的累積傷害：{myContrib.totalDamage.toLocaleString()}（出擊 {myContrib.hits} 次）
          </span>
        )}
      </div>

      {notice && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-800">
          {notice}
        </div>
      )}

      {loading || !boss ? (
        <div className="clay-card p-12 text-center text-sm font-bold text-slate-500">
          正在偵測週末世界大魔王動態…
        </div>
      ) : (
        <>
          <section className="relative overflow-hidden rounded-[26px] border-2 border-orange-400 shadow-xl bg-slate-950 text-white">
            {raidBgUrl && (
              <img
                src={raidBgUrl}
                alt="世界魔王祭壇"
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
            )}
            <div className="relative z-10 bg-gradient-to-t from-slate-950/92 via-slate-950/55 to-slate-950/35 p-6 space-y-5">
              <div className="flex flex-col md:flex-row items-center justify-between gap-5">
                <div className="space-y-2 text-center md:text-left">
                  <span className="inline-block px-3 py-0.5 rounded-full bg-orange-500 text-white text-xs font-extrabold">
                    週末檔期：{boss.weekendId}（六～日 08:00–18:00）
                  </span>
                  <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-amber-200">
                    {boss.bossName}
                  </h3>
                  <p className="text-xs text-slate-200">
                    全班累積出擊人次：{Object.keys(boss.contributions ?? {}).length} 位守望者已參戰
                  </p>
                </div>
                {raidBossUrl && (
                  <img
                    src={raidBossUrl}
                    alt={boss.bossName}
                    className={`w-64 sm:w-72 h-auto object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.7)] ${
                      defeated ? 'grayscale opacity-45' : ''
                    }`}
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold">
                  <span className="text-orange-300">🔥 全班共享世界王血條</span>
                  <span className="font-display text-amber-200">
                    {boss.currentHp.toLocaleString()} / {boss.maxHp.toLocaleString()} ({hpPct}%)
                  </span>
                </div>
                <div className="h-5 rounded-full bg-slate-800/90 p-1 overflow-hidden border border-slate-700">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-red-600 via-orange-500 to-amber-300 transition-all duration-500"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {defeated ? (
            <section className="clay-card p-6 text-center space-y-3 bg-gradient-to-r from-amber-50 to-orange-50 border-amber-300">
              <Trophy className="w-12 h-12 mx-auto text-amber-500" />
              <h3 className="font-display text-xl font-extrabold text-slate-900">
                全班合作勝利！本週末世界大魔王已被擊倒！
              </h3>
              {alreadyClaimed ? (
                <span className="inline-block px-5 py-2.5 rounded-xl bg-emerald-100 text-emerald-800 text-sm font-extrabold">
                  ✅ 你已領取本週末世界王勝利大禮
                </span>
              ) : (
                <button
                  type="button"
                  disabled={busy || !myContrib}
                  onClick={() => void handleClaimReward()}
                  className="clay-btn px-6 py-3 rounded-2xl bg-amber-400 border-amber-600 disabled:bg-slate-200 disabled:border-slate-300 text-slate-900 text-sm font-extrabold inline-flex items-center gap-2"
                >
                  <Gift className="w-4 h-4" />
                  {myContrib ? '領取週末勝利大禮（+300 星光、+200 共鳴、戰術道具×2）' : '本週末需參戰至少 1 次才能領獎'}
                </button>
              )}
            </section>
          ) : (
            <section className="clay-card p-5 space-y-3">
              <h3 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Swords className="w-4 h-4 text-orange-600" /> 選擇科目・集火攻擊世界魔王
              </h3>
              <div className="grid sm:grid-cols-3 gap-3">
                {[
                  { id: 'mandarin' as const, label: '國語集火出擊', cls: 'bg-rose-500 border-rose-700' },
                  { id: 'math' as const, label: '數學集火出擊', cls: 'bg-blue-600 border-blue-800' },
                  { id: 'social' as const, label: '社會集火出擊', cls: 'bg-emerald-600 border-emerald-800' },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    disabled={!effectiveOpen || !battleEnabled}
                    onClick={() => launchSubjectAttack(b.id)}
                    className={`clay-btn p-4 rounded-2xl text-white text-left space-y-1 disabled:bg-slate-300 disabled:border-slate-400 ${b.cls}`}
                  >
                    <div className="font-display text-base font-extrabold">{b.label}</div>
                    <div className="text-xs opacity-90">
                      {!effectiveOpen
                        ? '每週六、日 08:00～18:00 準時開放'
                        : !battleEnabled
                          ? '戰鬥模組目前暫停中'
                          : '答完 6 題即時回傳全班總傷害！'}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* 全班傷害榜 & 最新戰報 */}
          <div className="grid md:grid-cols-2 gap-4">
            <section className="clay-card p-5 space-y-3">
              <h3 className="font-display text-base font-extrabold text-slate-900">🏆 本週末全班輸出貢獻榜</h3>
              {topContributors.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">尚無出擊紀錄，搶當第一位開火勇者！</p>
              ) : (
                <div className="space-y-2">
                  {topContributors.map((c, idx) => (
                    <div
                      key={c.userId}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs border ${
                        c.userId === user.userId ? 'bg-orange-50 border-orange-300 font-extrabold' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <span className="font-extrabold text-slate-800">
                        #{idx + 1} {c.displayName}
                      </span>
                      <span className="font-bold text-rose-600">
                        {c.totalDamage.toLocaleString()} 傷害（{c.hits} 次）
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="clay-card p-5 space-y-3">
              <h3 className="font-display text-base font-extrabold text-slate-900">📢 世界王即時戰報</h3>
              {(boss.recentHits ?? []).length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">等待全班第一位守望者發動攻擊…</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {boss.recentHits.slice(0, 12).map((h) => (
                    <div key={h.id} className="rounded-xl bg-orange-50/70 border border-orange-200 px-3 py-2 text-xs flex justify-between">
                      <span className="font-extrabold text-slate-800">
                        🔥 {h.displayName} 造成 <strong className="text-rose-600">{h.damage}</strong> 傷害
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {h.createdAt ? h.createdAt.slice(5, 16).replace('T', ' ') : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
