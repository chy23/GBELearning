import { useEffect, useState } from 'react';
import type { PlayerProgress, UserProfile } from '@core/types';
import { repository } from '@core/repository';
import { EQUIPMENT_BY_ID, getRarityLabel } from '@data/catalogs/equipmentCatalog';
import { getGearIconUrl } from '@data/assets/assetManifest';
import { AvatarPreview } from '@modules/avatar';
import { getActivePet, PetPreview } from '@modules/pet';
import { getEquippedMount, MountPreview } from '@modules/mount';
import {
  evaluateActiveSynergies,
  getGearEnhanceLevel,
  getGrowthState,
  getPetEvolutionStage,
} from '@modules/growth-synergy';
import { getStoryWorldRuntime } from '@modules/story-theme';
import { computeCharacterProfileSummary } from '../logic/profileEngine';
import { Clover, Heart, Loader2, Shield, Sparkles, Swords, X } from 'lucide-react';

interface PeerProfileModalProps {
  targetUserId: string;
  token: string;
  onClose: () => void;
}

export function PeerProfileModal({ targetUserId, token, onClose }: PeerProfileModalProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [peerUser, setPeerUser] = useState<UserProfile | null>(null);
  const [peerProgress, setPeerProgress] = useState<PlayerProgress | null>(null);
  const activeWorld = getStoryWorldRuntime();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    void repository.fetchPeerProfile(targetUserId, token).then((res) => {
      if (!active) return;
      if (res.ok && res.user && res.progress) {
        setPeerUser(res.user);
        setPeerProgress(res.progress);
      } else {
        setError(res.error ?? '暫時無法載入隊友名片');
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [targetUserId, token]);

  const summary = peerProgress ? computeCharacterProfileSummary(peerProgress) : null;
  const growth = peerProgress ? getGrowthState(peerProgress) : null;
  const activePet = peerProgress ? getActivePet(peerProgress) : null;
  const equippedMount = peerProgress ? getEquippedMount(peerProgress) : null;
  const synergies = peerProgress ? evaluateActiveSynergies(peerProgress) : [];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border-2 border-indigo-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`px-5 py-4 text-white bg-gradient-to-r ${activeWorld.bannerGradient} flex items-center justify-between`}>
          <div className="font-display font-extrabold text-base flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300" /> 同學冒險名片
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {loading ? (
            <div className="py-12 text-center text-slate-500 text-sm font-bold flex flex-col items-center gap-2">
              <Loader2 className="w-7 h-7 animate-spin text-indigo-500" /> 正在讀取同學名片…
            </div>
          ) : error || !peerUser || !peerProgress || !summary || !growth ? (
            <div className="py-10 text-center text-rose-600 text-sm font-bold">
              ⚠️ {error || '找不到名片資料'}
            </div>
          ) : (
            <>
              <div className="flex items-center gap-4">
                <div className="flex items-end gap-1.5 shrink-0">
                  <div className="w-24 h-28 rounded-2xl bg-indigo-50 border-2 border-indigo-200 flex items-center justify-center p-1">
                    <AvatarPreview
                      avatar={peerProgress.avatar}
                      equipment={peerProgress.equipment}
                      transmog={growth.transmog}
                      heroClass={peerProgress.heroClass}
                      isNovice={summary.isNovice}
                      className="w-20 h-24"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {activePet && (
                      <div className="w-12 h-12 rounded-xl bg-pink-50 border border-pink-200 flex items-center justify-center p-0.5">
                        <PetPreview
                          speciesId={activePet.speciesId}
                          outfitId={activePet.outfitId}
                          accessoryId={activePet.accessoryId}
                          evolutionStage={getPetEvolutionStage(activePet.level).stage}
                          className="w-10 h-10"
                        />
                      </div>
                    )}
                    {equippedMount && (
                      <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center p-0.5">
                        <MountPreview mountId={equippedMount.mountId} className="w-10 h-9" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-extrabold">
                      🏷️ {summary.activeTitle}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-extrabold">
                      Lv.{peerProgress.level} {summary.classLabel}
                    </span>
                  </div>
                  <h4 className="font-display text-xl font-extrabold text-slate-900 truncate">
                    {peerUser.seatNo ? `${peerUser.seatNo}號 ` : ''}
                    {peerUser.displayName}
                  </h4>
                  <p className="text-xs font-bold text-indigo-700 bg-indigo-50 rounded-xl px-2.5 py-1 inline-block">
                    💬 「{summary.activeMotto}」
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2 text-center">
                <div className="rounded-xl bg-slate-900 text-amber-300 p-2">
                  <div className="text-[10px] font-bold">戰力 CP</div>
                  <div className="font-display text-sm font-extrabold">{summary.combatStats.combatPower}</div>
                </div>
                <div className="rounded-xl bg-rose-50 text-rose-700 p-2">
                  <div className="text-[10px] font-bold flex items-center justify-center gap-0.5">
                    <Swords className="w-3 h-3" /> 攻
                  </div>
                  <div className="font-display text-sm font-extrabold">{summary.combatStats.attack}</div>
                </div>
                <div className="rounded-xl bg-sky-50 text-sky-700 p-2">
                  <div className="text-[10px] font-bold flex items-center justify-center gap-0.5">
                    <Shield className="w-3 h-3" /> 防
                  </div>
                  <div className="font-display text-sm font-extrabold">{summary.combatStats.defense}</div>
                </div>
                <div className="rounded-xl bg-emerald-50 text-emerald-700 p-2">
                  <div className="text-[10px] font-bold flex items-center justify-center gap-0.5">
                    <Clover className="w-3 h-3" /> 幸
                  </div>
                  <div className="font-display text-sm font-extrabold">{summary.combatStats.luck}</div>
                </div>
                <div className="rounded-xl bg-amber-50 text-amber-800 p-2">
                  <div className="text-[10px] font-bold flex items-center justify-center gap-0.5">
                    <Heart className="w-3 h-3" /> 血
                  </div>
                  <div className="font-display text-sm font-extrabold">{summary.combatStats.maxHp}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: '武器', id: peerProgress.equipment?.weaponId },
                  { label: '防具', id: peerProgress.equipment?.armorId },
                  { label: '衣服', id: peerProgress.avatar?.outfitId },
                  { label: '飾品', id: peerProgress.equipment?.accessoryId },
                ].map(({ label, id }) => {
                  const item = id ? EQUIPMENT_BY_ID[id] : null;
                  const enhLv = id ? getGearEnhanceLevel(peerProgress, id) : 0;
                  const iconUrl = item ? getGearIconUrl(item) : null;
                  return (
                    <div key={label} className="rounded-xl bg-slate-50 border border-slate-200 p-2 flex items-center gap-2">
                      {iconUrl && <img src={iconUrl} alt={item?.name ?? label} className="w-8 h-8 object-contain shrink-0" />}
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-slate-500">
                          {label} {item ? `・${getRarityLabel(item.rarity)}` : ''}
                        </div>
                        <div className="text-xs font-extrabold text-slate-800 truncate">
                          {item ? item.name : '未穿戴'}
                          {enhLv > 0 && <span className="ml-1 text-amber-600">+{enhLv}</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {synergies.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {synergies.map((syn) => (
                    <span
                      key={syn.id}
                      className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[11px] font-extrabold"
                    >
                      {syn.emoji} {syn.name}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
