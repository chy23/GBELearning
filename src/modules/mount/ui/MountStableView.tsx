import { useState } from 'react';
import type { PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import { getRarityLabel, getTotalBadges } from '@data/catalogs/equipmentCatalog';
import { MOUNT_BY_ID, MOUNT_CATALOG } from '@data/catalogs/mountCatalog';
import { soundVfx } from '@modules/sound-vfx';
import { getGrowthState, getMountPatrolBonusPct } from '@modules/growth-synergy';
import { equipMount, getEquippedMount, unlockMount } from '../logic/mountEngine';
import { MountPreview } from './MountPreview';
import { ArrowLeft, Award, Check, Coins, Compass, Sparkles } from 'lucide-react';

interface MountStableViewProps {
  progress: PlayerProgress;
  onBack: () => void;
}

export function MountStableView({ progress, onBack }: MountStableViewProps) {
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [dashing, setDashing] = useState(false);

  const ownedIds = new Set((progress.mounts ?? []).map((m) => m.mountId));
  const equipped = getEquippedMount(progress);
  const totalBadges = getTotalBadges(progress.badges);
  const todayKey = `mount_patrol_${new Date().toISOString().slice(0, 10)}`;
  const patrolUsed = progress.dailyBattleCounts?.[todayKey] ?? 0;
  const patrolRemaining = Math.max(0, 2 - patrolUsed);

  async function handleMountPatrol() {
    if (!equipped || patrolRemaining <= 0 || busy) return;
    setBusy(true);
    setDashing(true);
    soundVfx.playMountSummon();
    window.setTimeout(() => setDashing(false), 850);
    try {
      const patrolPct = getMountPatrolBonusPct(equipped.mountId);
      const coinsFound = Math.round(60 * (1 + patrolPct));
      const foundFruit = Math.random() < 0.45 ? 1 : 0;
      const mountName = MOUNT_BY_ID[equipped.mountId]?.name ?? '坐騎';
      await appStore.updateProgress((prev) => {
        const g = getGrowthState(prev);
        return {
          ...prev,
          coins: prev.coins + coinsFound,
          dailyBattleCounts: {
            ...(prev.dailyBattleCounts ?? {}),
            [todayKey]: (prev.dailyBattleCounts?.[todayKey] ?? 0) + 1,
          },
          growth: {
            ...g,
            wisdomFruits: g.wisdomFruits + foundFruit,
          },
          updatedAt: new Date().toISOString(),
        };
      }, `mount_patrol_${equipped.mountId}`);
      soundVfx.playLoot();
      setNotice(
        `🗺️ 【${mountName}】完成巡邏尋寶！帶回 +${coinsFound} 星光碎片${
          foundFruit > 0 ? ' ＋ 🍎 智慧果實 ×1（可餵寵物進化）' : ''
        }！`,
      );
    } finally {
      setBusy(false);
    }
  }

  function handleDashShowcase() {
    soundVfx.playMountSummon();
    setDashing(true);
    window.setTimeout(() => setDashing(false), 850);
  }

  async function handleUnlock(mountId: string, currency: 'coins' | 'badges') {
    setBusy(true);
    setNotice('');
    try {
      const res = unlockMount(progress, mountId, currency);
      if (!res.ok || !res.nextProgress) {
        soundVfx.playWrong();
        setNotice(res.error ?? '解鎖失敗');
        return;
      }
      soundVfx.playMountSummon();
      await appStore.updateProgress(() => res.nextProgress!, `mount_unlock_${mountId}`);
      setNotice(`成功召喚坐騎【${MOUNT_BY_ID[mountId]?.name}】並已自動騎乘！`);
    } finally {
      setBusy(false);
    }
  }

  async function handleEquip(mountId: string | null) {
    soundVfx.playMountSummon();
    await appStore.updateProgress((prev) => equipMount(prev, mountId), `mount_equip_${mountId ?? 'none'}`);
    setNotice(mountId ? `已騎乘【${MOUNT_BY_ID[mountId]?.name}】，戰力與掉寶幸運即時生效！` : '已收起坐騎。');
  }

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
              <Compass className="w-5 h-5 text-blue-600" /> 奇幻坐騎廄舍
            </h2>
            <p className="text-xs text-slate-500">
              收集並騎乘專屬冒險坐騎，直接為主角帶來大幅血量、防禦、攻擊與掉寶幸運加成！
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-100 border-2 border-amber-300 text-amber-900 text-sm font-display font-extrabold">
            <Coins className="w-4 h-4 text-amber-600" /> {progress.coins}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-indigo-50 border-2 border-indigo-200 text-indigo-800 text-sm font-display font-extrabold">
            <Award className="w-4 h-4 text-indigo-500" /> 徽章 {totalBadges}
          </span>
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-800">
          {notice}
        </div>
      )}

      {equipped && MOUNT_BY_ID[equipped.mountId] && (
        <div className="clay-card p-5 space-y-4 bg-gradient-to-r from-blue-50 via-white to-amber-50 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className={`transition-transform duration-500 ${
                  dashing ? 'translate-x-10 -translate-y-2 scale-110' : ''
                }`}
              >
                <MountPreview mountId={equipped.mountId} className="w-28 h-24 shrink-0" animate />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700">
                  <Sparkles className="w-3 h-3" /> 目前騎乘中・{MOUNT_BY_ID[equipped.mountId].speedTag}
                </span>
                <h3 className="font-display text-xl font-extrabold text-slate-900 mt-1">
                  {MOUNT_BY_ID[equipped.mountId].name}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  攻 +{MOUNT_BY_ID[equipped.mountId].atk}・防 +{MOUNT_BY_ID[equipped.mountId].def}・幸 +
                  {MOUNT_BY_ID[equipped.mountId].luck}・血 +{MOUNT_BY_ID[equipped.mountId].hp}・
                  <span className="font-extrabold text-indigo-700">
                    ⚡ 防線巡邏收益 +{Math.round(getMountPatrolBonusPct(equipped.mountId) * 100)}%
                  </span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy || patrolRemaining <= 0}
                onClick={() => void handleMountPatrol()}
                className="clay-btn px-4 py-2 rounded-xl bg-indigo-600 border-indigo-800 disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 text-white text-xs font-extrabold"
              >
                🗺️ 派出巡邏尋寶（今日剩 {patrolRemaining}/2 次）
              </button>
              <button
                type="button"
                onClick={handleDashShowcase}
                className="clay-btn px-3.5 py-2 rounded-xl bg-amber-400 border-amber-600 text-slate-900 text-xs font-extrabold"
              >
                🚀 試乘衝刺
              </button>
              <button
                type="button"
                onClick={() => void handleEquip(null)}
                className="clay-btn px-3.5 py-2 rounded-xl bg-slate-200 border-slate-300 text-slate-700 text-xs font-extrabold"
              >
                暫時收起坐騎
              </button>
            </div>
          </div>

          {/* 坐騎四大實用功能說明條 */}
          <div className="grid sm:grid-cols-4 gap-2 text-[11px] font-bold text-slate-700 pt-2 border-t border-blue-100">
            <div className="rounded-xl bg-white/80 px-3 py-2 border border-blue-100">
              ⚔️ <strong>全屬性戰力</strong>：騎乘直接提升攻／防／血／掉寶幸運
            </div>
            <div className="rounded-xl bg-white/80 px-3 py-2 border border-blue-100">
              ⚡ <strong>刷關收益加成</strong>：戰鬥＆巡邏星光與經驗 +{Math.round(getMountPatrolBonusPct(equipped.mountId) * 100)}%
            </div>
            <div className="rounded-xl bg-white/80 px-3 py-2 border border-blue-100">
              🗺️ <strong>每日巡邏尋寶</strong>：免費帶回星光碎片＆機率撿回智慧果實
            </div>
            <div className="rounded-xl bg-white/80 px-3 py-2 border border-blue-100">
              ✨ <strong>套裝共鳴條件</strong>：搭配武器與寵物觸發【星空學者／破霧先鋒】
            </div>
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {MOUNT_CATALOG.map((mnt) => {
          const owned = ownedIds.has(mnt.id);
          const isEquipped = equipped?.mountId === mnt.id;
          const canCoins = mnt.coinPrice !== null && progress.coins >= mnt.coinPrice;
          const canBadges = mnt.badgePrice !== null && totalBadges >= mnt.badgePrice;

          return (
            <div
              key={mnt.id}
              className={`rounded-[22px] p-5 flex flex-col justify-between gap-4 rarity-card-${mnt.rarity} ${
                isEquipped ? 'ring-3 ring-blue-500/40' : ''
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-white/90 border border-slate-200 text-slate-700">
                    {getRarityLabel(mnt.rarity)}・{mnt.speedTag}
                  </span>
                  {isEquipped && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                      <Check className="w-3 h-3" /> 騎乘中
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-center py-2">
                  <MountPreview mountId={mnt.id} className="w-36 h-28" animate />
                </div>

                <h3 className="font-display text-lg font-extrabold text-slate-900">{mnt.name}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{mnt.description}</p>

                <div className="flex flex-wrap gap-1.5 text-[11px] font-extrabold">
                  <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700">攻 +{mnt.atk}</span>
                  <span className="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700">防 +{mnt.def}</span>
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700">幸 +{mnt.luck}</span>
                  <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800">血 +{mnt.hp}</span>
                  <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700">
                    ⚡ 巡邏收益 +{Math.round(getMountPatrolBonusPct(mnt.id) * 100)}%
                  </span>
                </div>
              </div>

              {isEquipped ? (
                <div className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-500 text-xs font-extrabold text-center">
                  目前正在騎乘此坐騎
                </div>
              ) : owned ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleEquip(mnt.id)}
                  className="clay-btn w-full py-2.5 rounded-xl bg-blue-600 border-blue-800 text-white text-xs font-extrabold"
                >
                  立即召喚騎乘
                </button>
              ) : (
                <div className="space-y-1.5">
                  {mnt.coinPrice !== null && (
                    <button
                      type="button"
                      disabled={busy || !canCoins}
                      onClick={() => void handleUnlock(mnt.id, 'coins')}
                      className={`clay-btn w-full py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 ${
                        canCoins
                          ? 'bg-amber-400 border-amber-600 text-slate-900'
                          : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      {canCoins ? `${mnt.coinPrice} 金幣解鎖` : `金幣不足（需 ${mnt.coinPrice}）`}
                    </button>
                  )}
                  {mnt.badgePrice !== null && (
                    <button
                      type="button"
                      disabled={busy || !canBadges}
                      onClick={() => void handleUnlock(mnt.id, 'badges')}
                      className={`clay-btn w-full py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 ${
                        canBadges
                          ? 'bg-blue-600 border-blue-800 text-white'
                          : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Award className="w-3.5 h-3.5" />
                      {canBadges ? `${mnt.badgePrice} 枚徽章召喚` : `徽章不足（需 ${mnt.badgePrice} 枚）`}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
