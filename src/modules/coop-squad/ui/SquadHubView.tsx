import { useCallback, useEffect, useState } from 'react';
import type { BattleMode, PlayerProgress, Subject, UserProfile } from '@core/types';
import { repository } from '@core/repository';
import { appStore } from '@core/store';
import { getAssetUrl } from '@data/assets/assetManifest';
import { LeafyNpcBubble } from '@modules/narrative';
import { soundVfx } from '@modules/sound-vfx';
import type { RaidBattleContext } from '@modules/battle/ui/BattleView';
import {
  computeEffectiveDailyDamageCap,
  CHEER_PRESETS,
  getTodayDateKey,
  SQUAD_NPC_LINES,
} from '../logic/squadEngine';
import type { MemberContribution, Squad, TradeOffer } from '../logic/squadEngine';
import { TradingPostView } from './TradingPostView';
import { isSubFeatureEnabledGlobal } from '@modules/index';
import { PeerProfileModal } from '@modules/character-profile';
import {
  ArrowLeft,
  Flame,
  Gift,
  Package,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';

interface SquadHubViewProps {
  user: UserProfile;
  token: string;
  progress: PlayerProgress;
  battleEnabled?: boolean;
  onStartRaidBattle: (subject: BattleMode, raidContext: RaidBattleContext) => void;
  onBack: () => void;
}

const SUBJECT_SHIELDS: Array<{ id: Subject; label: string; color: string; bar: string }> = [
  { id: 'mandarin', label: '國語迷霧盾', color: 'text-rose-700 bg-rose-50 border-rose-200', bar: 'bg-rose-500' },
  { id: 'math', label: '數學迷霧盾', color: 'text-blue-700 bg-blue-50 border-blue-200', bar: 'bg-blue-500' },
  { id: 'social', label: '社會迷霧盾', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', bar: 'bg-emerald-500' },
];

export function SquadHubView({
  user,
  token,
  progress,
  battleEnabled = true,
  onStartRaidBattle,
  onBack,
}: SquadHubViewProps) {
  const [subView, setSubView] = useState<'hub' | 'trading'>('hub');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [squad, setSquad] = useState<Squad | null>(null);
  const [contributions, setContributions] = useState<MemberContribution[]>([]);
  const [tradeOffers, setTradeOffers] = useState<TradeOffer[]>([]);
  const [memberNames, setMemberNames] = useState<Record<string, string>>({});
  const [selectedCheer, setSelectedCheer] = useState<string>(CHEER_PRESETS[0]);
  const [inspectPeerId, setInspectPeerId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const loadSquad = useCallback(async () => {
    setLoading(true);
    try {
      const res = await repository.fetchMySquad(token);
      if (res.ok) {
        setSquad(res.squad);
        setContributions(res.contributions ?? []);
        setTradeOffers(res.tradeOffers ?? []);
        setMemberNames(res.memberNames ?? {});
      } else if (res.error) {
        setNotice(`⚠️ ${res.error}`);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadSquad();
  }, [loadSquad]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-slate-500 font-bold">
        正在連線至守望者小隊營地…
      </div>
    );
  }

  if (!squad) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-5">
        <button
          type="button"
          onClick={onBack}
          className="clay-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border-2 border-blue-200 text-sm font-bold text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" /> 返回大廳
        </button>
        <div className="clay-card p-8 text-center space-y-3">
          <Users className="w-12 h-12 mx-auto text-indigo-500" />
          <h2 className="font-display text-xl font-extrabold text-slate-900">
            尚未分配至守望者小隊
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            請等候老師在「教師管理後台 → 守望者小隊」完成全班 3～5 人編組後，點擊重新整理即可與隊友接力討伐混淆巨獸！
          </p>
          <button
            type="button"
            onClick={() => void loadSquad()}
            className="clay-btn px-5 py-2.5 rounded-xl bg-indigo-600 border-indigo-800 text-white text-sm font-extrabold"
          >
            重新檢查分組
          </button>
        </div>
      </div>
    );
  }

  if (subView === 'trading') {
    return (
      <TradingPostView
        squad={squad}
        user={user}
        token={token}
        progress={progress}
        contributions={contributions}
        tradeOffers={tradeOffers}
        onRefresh={loadSquad}
        onBackToHub={() => setSubView('hub')}
      />
    );
  }

  const todayKey = getTodayDateKey();
  const capInfo = computeEffectiveDailyDamageCap(squad.boss.maxHp, squad.memberIds, contributions);
  const dailyCap = capInfo.dailyCap;
  const myContrib = contributions.find((c) => c.userId === user.userId);
  const myTodayDamage = myContrib?.dailyDamageMap?.[todayKey] ?? 0;
  const remainingCap = Math.max(0, dailyCap - myTodayDamage);
  const hitCap = remainingCap <= 0;

  const bossHpPct = Math.max(0, Math.min(100, Math.round((squad.boss.currentHp / Math.max(1, squad.boss.maxHp)) * 100)));
  const bossDefeated = squad.boss.currentHp <= 0;
  const alreadyClaimed = (squad.rewardClaimedUserIds ?? []).includes(user.userId);
  const raidBgUrl = getAssetUrl('backgrounds', 'bg-raid');
  const raidBossUrl = getAssetUrl('monsters', 'raid_chaos_behemoth');

  // 葉芽動態情境台詞
  const leafyLine = bossDefeated
    ? { id: 'sq-win', text: SQUAD_NPC_LINES.boss_defeated, mood: 'glow' as const }
    : hitCap
      ? { id: 'sq-cap', text: SQUAD_NPC_LINES.daily_cap_reached, mood: 'battle' as const }
      : tradeOffers.some((o) => o.fromUserId !== user.userId)
        ? { id: 'sq-trade', text: SQUAD_NPC_LINES.trade_received, mood: 'glow' as const }
        : { id: 'sq-prog', text: SQUAD_NPC_LINES.teammate_progress, mood: 'battle' as const };

  function launchSubjectRelay(mode: BattleMode) {
    if (!squad || bossDefeated || hitCap) return;
    soundVfx.playClick();
    const isMixed = mode === 'demon';
    // 混合隨機模式自動優先協助削減剩餘最多的迷霧護盾
    const targetShieldSubject: Subject = isMixed
      ? (['mandarin', 'math', 'social'] as const).reduce((best, s) =>
          (squad.boss.shields[s]?.current ?? 0) > (squad.boss.shields[best]?.current ?? 0) ? s : best,
        'mandarin' as Subject)
      : mode;

    onStartRaidBattle(mode, {
      squadId: squad.squadId,
      squadName: squad.name,
      bossName: squad.boss.name,
      bossCurrentHp: squad.boss.currentHp,
      bossMaxHp: squad.boss.maxHp,
      isWeakened: squad.boss.isWeakened,
      remainingDailyCap: remainingCap,
      cheerTag: selectedCheer,
      damageMultiplier: isMixed ? 1.2 : 1,
      onRelayComplete: async ({ damageDealt, correctCount, answeredCount, cheerTag }) => {
        const res = await repository.submitSquadRelayAttack(
          {
            squadId: squad.squadId,
            subject: targetShieldSubject,
            damageDealt,
            correctCount,
            answeredCount,
            cheerTag,
          },
          token,
        );
        if (!res.ok) return `⚠️ 接力同步失敗：${res.error ?? '未知錯誤'}`;
        if (res.bossDefeatedNow) return '🏆 你完成了最後一擊！成功擊敗組隊魔王，快回小隊領取全隊獎勵！';
        if (res.shieldBrokenNow) return `💥 破盾成功！本次有效同步輸出 ${res.effectiveDamage} 點傷害！`;
        if (res.hitDailyCap) return `⚡ 已達今日單人輸出上限（本次同步 ${res.effectiveDamage} 傷害），把接力棒交給隊友吧！`;
        return `✅ 已將 ${res.effectiveDamage} 點接力傷害${isMixed ? '（含混合模式 ×1.2 加成）' : ''}同步至小隊戰場！`;
      },
    });
  }

  async function handleClaimReward() {
    if (!squad) return;
    setBusy(true);
    setNotice('');
    try {
      const res = await repository.claimSquadBossReward(squad.squadId, token);
      if (!res.ok) {
        soundVfx.playWrong();
        setNotice(`⚠️ ${res.error ?? '領取失敗'}`);
        return;
      }
      if (res.progress) {
        await appStore.updateProgress(() => res.progress!, 'squad_boss_reward');
      }
      if (res.squad) setSquad(res.squad);
      soundVfx.playVictory();
      setNotice(
        `🎉 領取全隊討伐獎勵成功！獲得 +${res.rewardCoins} 星光碎片、+${res.rewardExp} 智慧共鳴，以及戰術道具【${res.tacticalItemName}】×1！`,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleAdvanceBoss() {
    if (!squad) return;
    setBusy(true);
    setNotice('');
    try {
      const res = await repository.advanceSquadBoss(squad.squadId, token);
      if (!res.ok || !res.squad) {
        setNotice(`⚠️ ${res.error ?? '召喚下一階魔王失敗'}`);
        return;
      }
      setSquad(res.squad);
      soundVfx.playMountSummon();
      setNotice(`🔥 已召喚下一階魔王【${res.squad.boss.name}】！全員再度集結！`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
      {/* 頂部導覽 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="clay-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border-2 border-blue-200 border-b-blue-300 text-sm font-bold text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" /> 返回大廳
          </button>
          <div>
            <h2 className="font-display text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" /> {squad.name}・守望者接力討伐
            </h2>
            <p className="text-xs text-slate-500">
              輪班接力打魔王！不同時間上線也能共享魔王血條與破盾進度
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isSubFeatureEnabledGlobal('coop-squad.trade') && (
          <button
            type="button"
            onClick={() => {
              soundVfx.playClick();
              setSubView('trading');
            }}
            className="clay-btn relative inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 border-amber-600 text-slate-900 text-xs sm:text-sm font-extrabold"
          >
            <Package className="w-4 h-4" /> 營地物資交換架
            {tradeOffers.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px]">
                {tradeOffers.length}
              </span>
            )}
          </button>
          )}
          <button
            type="button"
            onClick={() => void loadSquad()}
            className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> 同步戰況
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-800">
          {notice}
        </div>
      )}

      {/* 葉芽小隊專屬對話氣泡 */}
      <LeafyNpcBubble line={leafyLine} compact />

      {/* 組隊魔王大舞台 */}
      <section className="relative overflow-hidden rounded-[26px] border-2 border-indigo-400 shadow-xl bg-slate-950 text-white">
        {raidBgUrl && (
          <img
            src={raidBgUrl}
            alt="真理之樹團戰祭壇"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        )}
        <div className="relative z-10 bg-gradient-to-t from-slate-950/92 via-slate-950/55 to-slate-950/35 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row items-center justify-between gap-5">
            <div className="space-y-2 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                <span className="px-3 py-0.5 rounded-full bg-indigo-500/80 text-xs font-extrabold">
                  第 {squad.raidTier} 階・守望者團戰
                </span>
                {squad.boss.isWeakened && !bossDefeated && (
                  <span className="px-3 py-0.5 rounded-full bg-amber-400 text-slate-900 text-xs font-extrabold animate-pulse">
                    ⚡ 護盾全破・虛弱狀態（全隊傷害 ×1.8！）
                  </span>
                )}
                {bossDefeated && (
                  <span className="px-3 py-0.5 rounded-full bg-emerald-400 text-slate-900 text-xs font-extrabold">
                    🏆 魔王已被討伐！
                  </span>
                )}
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-amber-200 drop-shadow">
                {squad.boss.name}
              </h3>
              <p className="text-xs text-slate-200">
                小隊成員：{squad.memberIds.map((uid) => memberNames[uid] ?? uid).join('、')}
              </p>
            </div>

            {raidBossUrl && (
              <img
                src={raidBossUrl}
                alt={squad.boss.name}
                className={`w-64 sm:w-72 h-auto object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.65)] ${
                  bossDefeated ? 'grayscale opacity-45' : 'animate-[float_3s_ease-in-out_infinite]'
                }`}
              />
            )}
          </div>

          {/* 共享魔王血條 */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold">
              <span className="inline-flex items-center gap-1.5 text-rose-300">
                <Flame className="w-4 h-4" /> 小隊共享魔王血量
              </span>
              <span className="font-display text-amber-200">
                {squad.boss.currentHp.toLocaleString()} / {squad.boss.maxHp.toLocaleString()} ({bossHpPct}%)
              </span>
            </div>
            <div className="h-5 rounded-full bg-slate-800/90 p-1 overflow-hidden border border-slate-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-600 via-orange-500 to-amber-400 transition-all duration-500"
                style={{ width: `${bossHpPct}%` }}
              />
            </div>
          </div>

          {/* 三科迷霧護盾 */}
          <div className="grid sm:grid-cols-3 gap-3">
            {SUBJECT_SHIELDS.map((sh) => {
              const st = squad.boss.shields[sh.id];
              const pct = Math.max(0, Math.min(100, Math.round((st.current / Math.max(1, st.max)) * 100)));
              const broken = st.current <= 0;
              return (
                <div key={sh.id} className="rounded-2xl bg-slate-900/75 border border-white/15 p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="inline-flex items-center gap-1 text-white">
                      <Shield className="w-3.5 h-3.5 text-amber-300" /> {sh.label}
                    </span>
                    <span className={broken ? 'text-emerald-300' : 'text-slate-200'}>
                      {broken ? '✓ 已擊破' : `剩 ${st.current} / ${st.max} 題`}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-700 overflow-hidden">
                    <div className={`h-full rounded-full ${sh.bar} transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 勝利領獎 / 選擇學科接力出擊 */}
      {!isSubFeatureEnabledGlobal('coop-squad.raid') ? (
        <section className="clay-card p-5 text-center text-sm font-bold text-slate-500">
          老師目前已暫停「小隊接力討伐魔王」出擊功能，請稍後再來挑戰！
        </section>
      ) : bossDefeated ? (
        <section className="clay-card p-6 text-center space-y-4 bg-gradient-to-r from-amber-50 to-emerald-50 border-amber-300">
          <Trophy className="w-12 h-12 mx-auto text-amber-500" />
          <h3 className="font-display text-xl font-extrabold text-slate-900">
            全隊大勝利！{squad.boss.name} 已被驅散！
          </h3>
          <div className="flex flex-wrap justify-center gap-3">
            {alreadyClaimed ? (
              <span className="px-5 py-2.5 rounded-xl bg-emerald-100 text-emerald-800 text-sm font-extrabold">
                ✅ 你已領取本輪全隊討伐獎勵
              </span>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleClaimReward()}
                className="clay-btn px-6 py-3 rounded-2xl bg-amber-400 border-amber-600 text-slate-900 text-sm font-extrabold inline-flex items-center gap-2"
              >
                <Gift className="w-4 h-4" /> 領取全隊討伐獎勵（星光＋共鳴＋戰術道具）
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleAdvanceBoss()}
              className="clay-btn px-6 py-3 rounded-2xl bg-indigo-600 border-indigo-800 text-white text-sm font-extrabold inline-flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" /> 召喚第 {squad.raidTier + 1} 階更強魔王
            </button>
          </div>
        </section>
      ) : (
        <section className="clay-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Swords className="w-4 h-4 text-blue-600" /> 選擇擅長領域・發動接力出擊
              </h3>
              <p className="text-xs text-slate-500">
                擊破三科護盾可讓魔王進入虛弱狀態（傷害 ×1.8）；每人每日最高輸出 {Math.round(capInfo.capRatio * 100)}% 血量，確保全隊一起合作！
              </p>
            </div>
            <div className="text-xs font-extrabold px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800">
              今日個人輸出：{myTodayDamage} / {dailyCap}（剩餘 {remainingCap}）
            </div>
          </div>

          {capInfo.inactiveCount > 0 && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-bold text-emerald-800">
              🌿 葉芽小隊保底支援啟動：有 {capInfo.inactiveCount} 位隊友超過 3 天未出擊，你的今日輸出上限已自動放寬至{' '}
              <strong>{Math.round(capInfo.capRatio * 100)}%</strong>（{dailyCap} 傷害），不讓認真挑戰的你卡關！
            </div>
          )}

          {/* 預設正向罐頭應援標籤（禁止自由打字） */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-600">留給下一位接力隊友的應援標籤：</span>
            <div className="flex flex-wrap gap-2">
              {CHEER_PRESETS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedCheer(tag)}
                  className={`px-3 py-1.5 rounded-full text-xs font-extrabold border-2 transition cursor-pointer ${
                    selectedCheer === tag
                      ? 'bg-indigo-600 border-indigo-700 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-indigo-50'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { id: 'mandarin' as BattleMode, label: '國語接力出擊', sub: '破除國語迷霧盾', cls: 'bg-rose-500 border-rose-700' },
              { id: 'math' as BattleMode, label: '數學接力出擊', sub: '破除數學迷霧盾', cls: 'bg-blue-600 border-blue-800' },
              { id: 'social' as BattleMode, label: '社會接力出擊', sub: '破除社會迷霧盾', cls: 'bg-emerald-600 border-emerald-800' },
              { id: 'demon' as BattleMode, label: '🎲 混合隨機抽題', sub: '國數社隨機抽題・對魔王傷害 ×1.2！', cls: 'bg-gradient-to-r from-violet-600 to-fuchsia-600 border-violet-800' },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                disabled={hitCap || !battleEnabled}
                onClick={() => launchSubjectRelay(b.id)}
                className={`clay-btn p-4 rounded-2xl text-white text-left space-y-1 disabled:bg-slate-300 disabled:border-slate-400 ${b.cls}`}
              >
                <div className="font-display text-base font-extrabold">{b.label}</div>
                <div className="text-xs opacity-90">
                  {!battleEnabled
                    ? '戰鬥模組目前由老師暫停中（可照常使用物資交換架）'
                    : hitCap
                      ? '今日能量已達上限，換隊友接力！'
                      : b.sub}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 隊員貢獻榜 & 接力留聲機日誌 */}
      <div className="grid md:grid-cols-2 gap-4">
        <section className="clay-card p-5 space-y-3">
          <h3 className="font-display text-base font-extrabold text-slate-900">🛡️ 小隊成員貢獻度</h3>
          <div className="space-y-2">
            {squad.memberIds.map((uid) => {
              const c = contributions.find((x) => x.userId === uid);
              const isInactive = (squad.inactiveMemberIds ?? []).includes(uid);
              return (
                <div
                  key={uid}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs"
                >
                  <div className="font-extrabold text-slate-800 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundVfx.playClick();
                        setInspectPeerId(uid);
                      }}
                      title="點擊查看隊友冒險名片"
                      className="hover:text-indigo-600 underline decoration-dotted underline-offset-2 cursor-pointer"
                    >
                      {memberNames[uid] ?? uid}
                    </button>
                    {uid === user.userId && (
                      <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 text-[10px]">我</span>
                    )}
                    {isInactive && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px]">請假</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 font-bold text-slate-600">
                    <span>答題 {c?.totalAnswered ?? 0}</span>
                    <span className="text-rose-600">輸出 {c?.totalDamage ?? 0}</span>
                    <span className="text-amber-700">互助 {c?.totalTrades ?? 0}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="clay-card p-5 space-y-3">
          <h3 className="font-display text-base font-extrabold text-slate-900">📢 接力留聲機・最新戰報</h3>
          {(squad.relayLogs ?? []).length === 0 ? (
            <p className="text-xs text-slate-500 font-semibold py-4 text-center">
              尚無接力戰報，快發動第一棒攻擊替小隊開局吧！
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {(squad.relayLogs ?? []).slice(0, 10).map((log) => (
                <div key={log.logId} className="rounded-xl bg-indigo-50/70 border border-indigo-200 px-3 py-2 text-xs">
                  <div className="flex items-center justify-between font-extrabold text-slate-800">
                    <span>
                      ⚔️ {log.displayName} 造成 <span className="text-rose-600">{log.damageDealt}</span> 點傷害
                      {log.shieldBroken && <span className="ml-1 text-amber-700">💥 破盾！</span>}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {log.createdAt ? log.createdAt.slice(5, 16).replace('T', ' ') : ''}
                    </span>
                  </div>
                  <div className="text-indigo-700 font-bold mt-0.5">「{log.cheerTag}」</div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {inspectPeerId && (
        <PeerProfileModal
          targetUserId={inspectPeerId}
          token={token}
          onClose={() => setInspectPeerId(null)}
        />
      )}
    </div>
  );
}
