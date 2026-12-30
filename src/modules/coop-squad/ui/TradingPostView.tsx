import { useMemo, useState } from 'react';
import type { PlayerProgress, UserProfile } from '@core/types';
import { repository } from '@core/repository';
import { appStore } from '@core/store';
import { getAssetUrl, getGearIconUrl } from '@data/assets/assetManifest';
import {
  EQUIPMENT_BY_ID,
  getRarityLabel,
  STARTER_ITEM_IDS,
} from '@data/catalogs/equipmentCatalog';
import { getInUseCount, getInventoryCounts } from '@modules/economy-shop/logic/backpackEngine';
import { soundVfx } from '@modules/sound-vfx';
import {
  canSwapGearSameTier,
  MAX_DAILY_TRADES,
  getTodayDateKey,
} from '../logic/squadEngine';
import type {
  MemberContribution,
  Squad,
  TradeOffer,
  TradeRequestMode,
} from '../logic/squadEngine';
import {
  getTacticalItemCounts,
  TACTICAL_ITEM_BY_ID,
  TACTICAL_ITEMS,
} from '../logic/tacticalCatalog';
import {
  ArrowLeft,
  ArrowLeftRight,
  Clock,
  Gift,
  Package,
  RefreshCw,
  Shield,
  Undo2,
} from 'lucide-react';

interface TradingPostViewProps {
  squad: Squad;
  user: UserProfile;
  token: string;
  progress: PlayerProgress;
  contributions: MemberContribution[];
  tradeOffers: TradeOffer[];
  onRefresh: () => Promise<void>;
  onBackToHub: () => void;
}

export function TradingPostView({
  squad,
  user,
  token,
  progress,
  contributions,
  tradeOffers,
  onRefresh,
  onBackToHub,
}: TradingPostViewProps) {
  const [tab, setTab] = useState<'consumable' | 'same_tier_gear'>('consumable');
  const [selectedOfferItem, setSelectedOfferItem] = useState('');
  const [requestMode, setRequestMode] = useState<TradeRequestMode>('free_gift');
  const [requestedItemId, setRequestedItemId] = useState('tac_magnifier');
  const [counterGearByOffer, setCounterGearByOffer] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const todayKey = getTodayDateKey();
  const myContrib = contributions.find((c) => c.userId === user.userId);
  const usedTradesToday = myContrib?.dailyTradeMap?.[todayKey] ?? 0;
  const remainingTrades = Math.max(0, MAX_DAILY_TRADES - usedTradesToday);

  const tacticalCounts = useMemo(
    () => getTacticalItemCounts(progress.inventoryIds),
    [progress.inventoryIds],
  );

  // 可上架的未裝備非新手裝備清單
  const tradableGearList = useMemo(() => {
    const counts = getInventoryCounts(progress);
    const list: Array<{ id: string; name: string; rarity: string; rarityLabel: string; count: number }> = [];
    for (const [id, total] of counts.entries()) {
      const gear = EQUIPMENT_BY_ID[id];
      if (!gear) continue;
      if ((STARTER_ITEM_IDS as readonly string[]).includes(id)) continue;
      const inUse = getInUseCount(progress, id);
      const avail = total - inUse;
      if (avail <= 0) continue;
      list.push({
        id,
        name: gear.name,
        rarity: gear.rarity,
        rarityLabel: getRarityLabel(gear.rarity),
        count: avail,
      });
    }
    return list;
  }, [progress]);

  const filteredOffers = tradeOffers.filter((o) =>
    tab === 'consumable' ? o.offerKind === 'consumable' : o.offerKind === 'same_tier_gear',
  );

  function renderItemBadge(itemId: string) {
    const tac = TACTICAL_ITEM_BY_ID[itemId];
    if (tac) {
      const url = getAssetUrl('tactical', tac.id);
      return (
        <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900">
          {url ? (
            <img src={url} alt={tac.name} className="w-6 h-6 object-contain rounded-md bg-amber-50 p-0.5" />
          ) : (
            <span>{tac.emoji}</span>
          )}
          <span>{tac.name}</span>
        </span>
      );
    }
    const gear = EQUIPMENT_BY_ID[itemId];
    if (gear) {
      const url = getGearIconUrl(gear);
      return (
        <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900">
          {url && <img src={url} alt={gear.name} className="w-6 h-6 object-contain rounded-md bg-slate-50 p-0.5" />}
          <span>
            【{getRarityLabel(gear.rarity)}】{gear.name}
          </span>
        </span>
      );
    }
    return <span className="font-bold text-slate-700">{itemId}</span>;
  }

  async function handleCreateOffer() {
    if (!selectedOfferItem || remainingTrades <= 0) return;
    setBusy(true);
    setNotice('');
    try {
      const gear = EQUIPMENT_BY_ID[selectedOfferItem];
      const mode: TradeRequestMode = tab === 'same_tier_gear' ? 'same_rarity_any' : requestMode;
      const res = await repository.createTradeOffer(
        {
          squadId: squad.squadId,
          offerKind: tab,
          offeredItemId: selectedOfferItem,
          offeredRarity: gear?.rarity,
          requestedMode: mode,
          requestedItemId: mode === 'specific' ? requestedItemId : undefined,
        },
        token,
      );
      if (!res.ok) {
        soundVfx.playWrong();
        setNotice(`⚠️ ${res.error ?? '上架失敗'}`);
        return;
      }
      if (res.progress) {
        await appStore.updateProgress(() => res.progress!, 'squad_create_trade');
      }
      soundVfx.playLoot();
      setSelectedOfferItem('');
      setNotice('✅ 已成功放上營地物資交換架！（超過 48 小時無人領取會自動退回你的背包）');
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleAcceptOffer(offer: TradeOffer) {
    if (remainingTrades <= 0) {
      setNotice(`⚠️ 今日交換次數已達上限（${MAX_DAILY_TRADES} 次）`);
      return;
    }
    const counterId = offer.requestedMode === 'same_rarity_any' ? counterGearByOffer[offer.offerId] : undefined;
    if (offer.requestedMode === 'same_rarity_any' && !counterId) {
      setNotice('⚠️ 請先選擇一件與對方相同稀有度的裝備！');
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      const res = await repository.acceptTradeOffer({ offerId: offer.offerId, counterItemId: counterId }, token);
      if (!res.ok) {
        soundVfx.playWrong();
        setNotice(`⚠️ ${res.error ?? '交換失敗'}`);
        return;
      }
      if (res.progress) {
        await appStore.updateProgress(() => res.progress!, 'squad_accept_trade');
      }
      soundVfx.playVictory();
      setNotice('🎉 交換完成！新物資已經送進你的冒險背包了！');
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelOffer(offerId: string) {
    setBusy(true);
    setNotice('');
    try {
      const res = await repository.cancelTradeOffer(offerId, token);
      if (!res.ok) {
        setNotice(`⚠️ ${res.error ?? '撤回失敗'}`);
        return;
      }
      if (res.progress) {
        await appStore.updateProgress(() => res.progress!, 'squad_cancel_trade');
      }
      soundVfx.playClick();
      setNotice('🎒 已撤回掛單，物品已安全退回你的背包！');
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToHub}
            className="clay-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border-2 border-blue-200 border-b-blue-300 text-sm font-bold text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" /> 返回小隊戰況
          </button>
          <div>
            <h2 className="font-display text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-amber-600" /> 營地物資交換架（{squad.name}）
            </h2>
            <p className="text-xs text-slate-500">
              非同步互助交換！每人每日上限 {MAX_DAILY_TRADES} 次・掛單超過 48 小時自動退回原主人背包
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-xs font-extrabold">
            今日剩餘交換：{remainingTrades} / {MAX_DAILY_TRADES} 次
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onRefresh()}
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> 重新整理
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-800">
          {notice}
        </div>
      )}

      {/* 分頁切換 */}
      <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl">
        <button
          type="button"
          onClick={() => {
            setTab('consumable');
            setSelectedOfferItem('');
          }}
          className={`py-2.5 rounded-xl text-sm font-extrabold transition cursor-pointer ${
            tab === 'consumable' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600'
          }`}
        >
          🎒 戰術道具互助 ({tradeOffers.filter((o) => o.offerKind === 'consumable').length})
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('same_tier_gear');
            setSelectedOfferItem('');
          }}
          className={`py-2.5 rounded-xl text-sm font-extrabold transition cursor-pointer ${
            tab === 'same_tier_gear' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
          }`}
        >
          ⚔️ 同階跨職業裝備交換 ({tradeOffers.filter((o) => o.offerKind === 'same_tier_gear').length})
        </button>
      </div>

      {/* 上架交換區 */}
      <section className="clay-card p-5 space-y-4">
        <h3 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
          <Gift className="w-4 h-4 text-amber-500" />
          {tab === 'consumable' ? '上架戰術道具（可指定交換或免費贈送給隊友）' : '上架跨職業裝備（僅限隊友用相同稀有度裝備互換）'}
        </h3>

        {tab === 'consumable' ? (
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">1. 選擇要提供的戰術道具</label>
              <select
                value={selectedOfferItem}
                onChange={(e) => setSelectedOfferItem(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 text-sm font-bold bg-white"
              >
                <option value="">-- 請選擇背包道具 --</option>
                {TACTICAL_ITEMS.map((item) => {
                  const cnt = tacticalCounts[item.id] ?? 0;
                  return (
                    <option key={item.id} value={item.id} disabled={cnt <= 0}>
                      {item.emoji} {item.name}（持有 {cnt}）
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">2. 選擇交換方式</label>
              <select
                value={requestMode}
                onChange={(e) => setRequestMode(e.target.value as TradeRequestMode)}
                className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 text-sm font-bold bg-white"
              >
                <option value="free_gift">🎁 免費贈送給神隊友</option>
                <option value="specific">🔄 指定交換另一種戰術道具</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {requestMode === 'specific' ? '3. 想換到的戰術道具' : '3. 確認上架'}
              </label>
              {requestMode === 'specific' ? (
                <select
                  value={requestedItemId}
                  onChange={(e) => setRequestedItemId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 text-sm font-bold bg-white"
                >
                  {TACTICAL_ITEMS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.emoji} {item.name}
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  disabled={busy || !selectedOfferItem || remainingTrades <= 0}
                  onClick={() => void handleCreateOffer()}
                  className="clay-btn w-full py-2.5 rounded-xl bg-amber-400 border-amber-600 disabled:bg-slate-200 disabled:border-slate-300 text-slate-900 text-sm font-extrabold"
                >
                  放上交換架
                </button>
              )}
            </div>
            {requestMode === 'specific' && (
              <div className="sm:col-span-3 flex justify-end">
                <button
                  type="button"
                  disabled={busy || !selectedOfferItem || remainingTrades <= 0}
                  onClick={() => void handleCreateOffer()}
                  className="clay-btn px-6 py-2.5 rounded-xl bg-amber-400 border-amber-600 disabled:bg-slate-200 disabled:border-slate-300 text-slate-900 text-sm font-extrabold"
                >
                  確認上架交換
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex-1 w-full">
              <label className="block text-xs font-bold text-slate-600 mb-1">
                選擇要交換的未穿戴非新手裝備（系統自動鎖定同階級公平交換）
              </label>
              <select
                value={selectedOfferItem}
                onChange={(e) => setSelectedOfferItem(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 text-sm font-bold bg-white"
              >
                <option value="">-- 請選擇背包中的裝備 --</option>
                {tradableGearList.map((g) => (
                  <option key={g.id} value={g.id}>
                    【{g.rarityLabel}】{g.name}（可交換 {g.count} 件）
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={busy || !selectedOfferItem || remainingTrades <= 0}
              onClick={() => void handleCreateOffer()}
              className="clay-btn px-6 py-2.5 rounded-xl bg-indigo-600 border-indigo-800 disabled:bg-slate-200 disabled:border-slate-300 text-white text-sm font-extrabold shrink-0"
            >
              上架同階交換
            </button>
          </div>
        )}
      </section>

      {/* 目前小隊交換架清單 */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-extrabold text-slate-800 flex items-center gap-2">
          <ArrowLeftRight className="w-4 h-4 text-blue-600" /> 目前小隊物資架上的掛單（{filteredOffers.length} 筆）
        </h3>

        {filteredOffers.length === 0 ? (
          <div className="clay-card p-8 text-center text-sm font-bold text-slate-500">
            目前小隊交換架上還沒有此類掛單，成為第一位分享物資的神隊友吧！
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {filteredOffers.map((offer) => {
              const isMine = offer.fromUserId === user.userId;
              const hoursLeft = Math.max(
                1,
                Math.ceil((Date.parse(offer.expiresAt) - Date.now()) / (3600 * 1000)),
              );
              const matchingGears =
                offer.requestedMode === 'same_rarity_any'
                  ? tradableGearList.filter((g) => canSwapGearSameTier(offer.offeredItemId, g.id))
                  : [];

              return (
                <div key={offer.offerId} className="clay-card p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-extrabold text-indigo-700">
                        {isMine ? '⭐ 我的掛單' : `隊友：${offer.fromDisplayName}`}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500 font-bold">
                        <Clock className="w-3.5 h-3.5" /> 剩約 {hoursLeft} 小時自動退回
                      </span>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500">提供物資：</div>
                      <div>{renderItemBadge(offer.offeredItemId)}</div>
                    </div>

                    <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-emerald-600" />
                      {offer.requestedMode === 'free_gift'
                        ? '交換條件：🎁 隊友免費贈送（直接領取）'
                        : offer.requestedMode === 'specific'
                          ? `交換條件：需提供【${TACTICAL_ITEM_BY_ID[offer.requestedItemId ?? '']?.name ?? offer.requestedItemId}】`
                          : `交換條件：需提供任一件【${offer.offeredRarity ? getRarityLabel(offer.offeredRarity as 'epic') : '同階級'}】非新手裝備`}
                    </div>
                  </div>

                  {isMine ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleCancelOffer(offer.offerId)}
                      className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Undo2 className="w-3.5 h-3.5" /> 撤回掛單並退回背包
                    </button>
                  ) : (
                    <div className="space-y-2">
                      {offer.requestedMode === 'same_rarity_any' && (
                        <select
                          value={counterGearByOffer[offer.offerId] ?? ''}
                          onChange={(e) =>
                            setCounterGearByOffer((prev) => ({ ...prev, [offer.offerId]: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-xl border-2 border-indigo-200 text-xs font-bold bg-white"
                        >
                          <option value="">
                            {matchingGears.length > 0
                              ? '-- 選擇你的同階級裝備來交換 --'
                              : '（背包中尚無同階級未穿戴裝備）'}
                          </option>
                          {matchingGears.map((g) => (
                            <option key={g.id} value={g.id}>
                              【{g.rarityLabel}】{g.name}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        disabled={
                          busy ||
                          remainingTrades <= 0 ||
                          (offer.requestedMode === 'same_rarity_any' && !counterGearByOffer[offer.offerId])
                        }
                        onClick={() => void handleAcceptOffer(offer)}
                        className="clay-btn w-full py-2.5 rounded-xl bg-emerald-500 border-emerald-700 disabled:bg-slate-200 disabled:border-slate-300 text-white text-xs font-extrabold"
                      >
                        {offer.requestedMode === 'free_gift' ? '🎁 感謝隊友・立即領取' : '🔄 確認互換物資'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
