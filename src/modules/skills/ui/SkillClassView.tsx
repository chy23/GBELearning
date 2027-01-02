import { useState } from 'react';
import type { HeroClass, PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import { getAssetUrl } from '@data/assets/assetManifest';
import { HERO_CLASSES } from '@data/catalogs/equipmentCatalog';
import { soundVfx } from '@modules/sound-vfx';
import { isSubFeatureEnabledGlobal } from '@modules/index';
import {
  CLASS_ADVANCEMENT_GUIDES,
  CLASS_ADVANCEMENT_LEVEL,
  getNoviceSkills,
  getSkillsByClass,
  MAX_SKILL_LEVEL,
  SKILL_POINTS_PER_LEVEL,
} from '../logic/skillCatalog';
import type { SkillDefinition } from '../logic/skillCatalog';
import {
  canChooseClassAdvancement,
  computeSkillStats,
  getAvailableSkillPoints,
  getTotalEarnedSkillPoints,
  lockInClassAdvancement,
  resetAllSkillPoints,
  upgradeSkillLevel,
} from '../logic/skillEngine';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpCircle,
  Check,
  Compass,
  Lock,
  RotateCcw,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';

interface SkillClassViewProps {
  progress: PlayerProgress;
  onBack: () => void;
}

export function SkillClassView({ progress, onBack }: SkillClassViewProps) {
  const allowClassAdvance = isSubFeatureEnabledGlobal('skills.class_advance');
  const allowUpgrade = isSubFeatureEnabledGlobal('skills.upgrade');
  const canAdvance = allowClassAdvance && canChooseClassAdvancement(progress);
  const [tab, setTab] = useState<'skills' | 'classes'>(() => (canAdvance ? 'classes' : 'skills'));
  const [previewClass, setPreviewClass] = useState<HeroClass>(progress.heroClass ?? 'swordsman');
  const [confirmClass, setConfirmClass] = useState<HeroClass | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const totalSp = getTotalEarnedSkillPoints(progress.level);
  const availableSp = getAvailableSkillPoints(progress);
  const noviceSkills = getNoviceSkills();
  const activeClassSkills = getSkillsByClass(progress.heroClass ?? 'swordsman');

  async function handleUpgrade(skillId: string) {
    setBusy(true);
    setNotice('');
    try {
      const res = upgradeSkillLevel(progress, skillId);
      if (!res.ok || !res.nextProgress) {
        soundVfx.playWrong();
        setNotice(res.error ?? '升級失敗');
        return;
      }
      soundVfx.playEquip();
      await appStore.updateProgress(() => res.nextProgress!, `skill_upgrade_${skillId}`);
      setNotice('✨ 技能升級成功！戰鬥威力與效果已立即提升！');
    } finally {
      setBusy(false);
    }
  }

  async function handleResetSp() {
    if ((progress.spentSkillPoints ?? 0) === 0) return;
    setBusy(true);
    setNotice('');
    try {
      soundVfx.playClick();
      await appStore.updateProgress((prev) => resetAllSkillPoints(prev), 'skill_reset_sp');
      setNotice('🔄 已免費退還所有已分配的技能點，可以重新自由配點！');
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmClassLock(chosen: HeroClass) {
    setBusy(true);
    setNotice('');
    try {
      const res = lockInClassAdvancement(progress, chosen);
      if (!res.ok || !res.nextProgress) {
        soundVfx.playWrong();
        setNotice(res.error ?? '轉職失敗');
        return;
      }
      soundVfx.playVictory();
      await appStore.updateProgress(() => res.nextProgress!, `class_advance_${chosen}`);
      setConfirmClass(null);
      setTab('skills');
      setNotice(
        `🎉 恭喜完成正式轉職！你已成為【${HERO_CLASSES[chosen].name}】，已自動解鎖 Lv.10 職業初級技能並永久鎖定職業！`,
      );
    } finally {
      setBusy(false);
    }
  }

  function renderSkillCard(skill: SkillDefinition) {
    const computed = computeSkillStats(progress, skill);
    const isMax = computed.level >= MAX_SKILL_LEVEL;
    const canUpgrade = computed.unlocked && availableSp >= 1 && !isMax;

    return (
      <div
        key={skill.id}
        className={`clay-card p-4 flex flex-col justify-between gap-3 transition ${
          computed.unlocked ? '' : 'opacity-75 bg-slate-50/90'
        }`}
      >
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${skill.accentClass} text-white flex items-center justify-center text-xl shadow-sm shrink-0`}
              >
                {skill.emoji}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    Lv.{skill.unlockLevel}・{skill.tierLabel}
                  </span>
                  {computed.unlocked ? (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                      技能 Lv.{computed.level} / {MAX_SKILL_LEVEL}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                      <Lock className="w-2.5 h-2.5" /> 未解鎖
                    </span>
                  )}
                </div>
                <h4 className="font-display font-extrabold text-slate-900 text-sm sm:text-base mt-0.5">
                  {skill.name}
                </h4>
              </div>
            </div>
            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 shrink-0">
              冷卻 {skill.cooldownTurns} 題
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">{skill.description}</p>

          {/* 實戰數值標籤 */}
          <div className="flex flex-wrap gap-1.5 text-[11px] font-extrabold">
            {computed.damageMultiplier > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
                ⚔️ 傷害倍率 {computed.damageMultiplier}×
                {skill.guaranteedCrit ? '（必暴）' : ''}
              </span>
            )}
            {computed.healPct > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                💚 回復血量 {Math.round(computed.healPct * 100)}%
              </span>
            )}
            {computed.shieldPct > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                🛡️ 減傷護盾 {Math.round(computed.shieldPct * 100)}%
              </span>
            )}
            {computed.bonusCoins > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-yellow-50 text-amber-800 border border-amber-200">
                💰 額外星光 +{computed.bonusCoins}
              </span>
            )}
          </div>

          {/* 未來 3～5 人組隊預留擴充效果 */}
          <div className="rounded-xl bg-indigo-50/75 border border-indigo-100 px-2.5 py-1.5 text-[11px] text-indigo-800 font-semibold flex items-start gap-1.5">
            <Users className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
            <span>{skill.partyFutureNote}</span>
          </div>
        </div>

        <div className="pt-1">
          {computed.unlocked ? (
            isMax ? (
              <div className="w-full py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold text-center">
                ★ 已修練至滿級 Lv.{MAX_SKILL_LEVEL}
              </div>
            ) : !allowUpgrade ? (
              <div className="w-full py-2 rounded-xl bg-slate-100 text-slate-500 text-xs font-bold text-center">
                老師目前已暫停技能配點升級
              </div>
            ) : (
              <button
                type="button"
                disabled={busy || !canUpgrade}
                onClick={() => void handleUpgrade(skill.id)}
                className={`clay-btn w-full py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  canUpgrade
                    ? 'bg-indigo-600 border-indigo-800 text-white'
                    : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <ArrowUpCircle className="w-3.5 h-3.5" />
                {canUpgrade
                  ? `消耗 1 點技能點升級（→ Lv.${computed.level + 1}）`
                  : '技能點不足（升等獲得 +2 點）'}
              </button>
            )
          ) : (
            <div className="w-full py-2 rounded-xl bg-slate-100 text-slate-500 text-xs font-bold text-center">
              {skill.ownerClass !== 'novice' && !progress.classLocked
                ? `請於 Lv.${CLASS_ADVANCEMENT_LEVEL} 完成正式轉職後解鎖`
                : `達 Lv.${skill.unlockLevel} 自動領悟此技能`}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
      {/* 頂部標題與技能點狀態 */}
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
              <Zap className="w-5 h-5 text-indigo-600" /> 技能與轉職殿堂
            </h2>
            <p className="text-xs text-slate-500">
              Lv.1 回血技、Lv.5 攻擊技、Lv.10 正式轉職（鎖定職業）並於 10／15／25／35／50 等解鎖五階專屬技能；每升 1 級獲得 +{SKILL_POINTS_PER_LEVEL} 技能點！
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-indigo-100 border-2 border-indigo-300 text-indigo-900 text-xs sm:text-sm font-display font-extrabold">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            可用技能點：{availableSp} <span className="text-[11px] font-bold text-indigo-600">/ 共 {totalSp} 點</span>
          </span>
          {allowUpgrade && (progress.spentSkillPoints ?? 0) > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleResetSp()}
              className="clay-btn inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border-slate-300 text-slate-700 text-xs font-extrabold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> 免費重置技能點
            </button>
          )}
        </div>
      </div>

      {/* Lv.10 轉職提示橫幅 */}
      {canAdvance && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border-2 border-amber-300 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="text-xs sm:text-sm font-extrabold text-amber-950">
            🎉 你已達到 Lv.{progress.level}！現在可以參閱四大職業差異與 10～50 等技能發展，並進行「正式轉職儀式」！
          </div>
          <button
            type="button"
            onClick={() => {
              soundVfx.playClick();
              setTab('classes');
            }}
            className="clay-btn px-4 py-1.5 rounded-xl bg-amber-400 border-amber-600 text-slate-900 text-xs font-extrabold cursor-pointer"
          >
            前往挑選職業轉職 →
          </button>
        </div>
      )}

      {notice && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-800">
          {notice}
        </div>
      )}

      {/* 雙分頁切換 */}
      <div className={`grid ${allowClassAdvance ? 'grid-cols-2' : 'grid-cols-1'} gap-2 bg-white/85 border-2 border-blue-100 p-1.5 rounded-2xl`}>
        <button
          type="button"
          onClick={() => {
            soundVfx.playClick();
            setTab('skills');
          }}
          className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
            tab === 'skills' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-indigo-50'
          }`}
        >
          <Zap className="w-4 h-4" /> 我的技能樹＆配點升級
          {allowUpgrade && availableSp > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-300 text-slate-900 text-[10px] font-black">
              +{availableSp}
            </span>
          )}
        </button>
        {allowClassAdvance && (
        <button
          type="button"
          onClick={() => {
            soundVfx.playClick();
            setTab('classes');
          }}
          className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
            tab === 'classes' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-indigo-50'
          }`}
        >
          <Compass className="w-4 h-4" /> 四大職業差異＆轉職儀式
          {canAdvance && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black">
              可轉職
            </span>
          )}
        </button>
        )}
      </div>

      {tab === 'skills' && (
        <div className="space-y-6">
          {/* 1. 全職業統一新手技能 */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-slate-900 text-base flex items-center gap-2">
                🌱 見習冒險者・統一新手技能（Lv.1 回血 / Lv.5 攻擊）
              </h3>
              <span className="text-xs font-bold text-slate-500">所有職業共用，戰鬥中隨時可施放</span>
            </div>
            <div className="grid md:grid-cols-2 gap-4">{noviceSkills.map(renderSkillCard)}</div>
          </section>

          {/* 2. 職業五階專屬技能 */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-extrabold text-slate-900 text-base flex items-center gap-2">
                {progress.classLocked ? (
                  <>
                    🛡️ 【{HERO_CLASSES[progress.heroClass].name}】五階專屬技能（10／15／25／35／50 等）
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                      已正式轉職・職業已鎖定
                    </span>
                  </>
                ) : (
                  <>🔒 職業五階專屬技能（請於 Lv.10 完成正式轉職解鎖）</>
                )}
              </h3>
              {!progress.classLocked && (
                <button
                  type="button"
                  onClick={() => setTab('classes')}
                  className="text-xs font-extrabold text-indigo-600 hover:underline cursor-pointer"
                >
                  查看四大職業技能發展比較 →
                </button>
              )}
            </div>

            {progress.classLocked ? (
              <div className="grid md:grid-cols-2 gap-4">{activeClassSkills.map(renderSkillCard)}</div>
            ) : (
              <div className="clay-card p-6 text-center space-y-3 bg-gradient-to-br from-slate-50 to-indigo-50/70">
                <p className="font-display text-base font-extrabold text-slate-800">
                  {progress.level >= CLASS_ADVANCEMENT_LEVEL
                    ? '你已達成 Lv.10 轉職資格！快前往「四大職業差異＆轉職儀式」挑選你的終身職業吧！'
                    : `目前為 Lv.${progress.level} 見習冒險者，達 Lv.${CLASS_ADVANCEMENT_LEVEL} 即可正式轉職（轉職前可先研究四大職業發展）。`}
                </p>
                <button
                  type="button"
                  onClick={() => setTab('classes')}
                  className="clay-btn px-5 py-2.5 rounded-xl bg-indigo-600 border-indigo-800 text-white text-xs font-extrabold cursor-pointer"
                >
                  前往參閱四大職業差異與發展
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'classes' && (
        <div className="space-y-5">
          {/* 未來 3～5 人組隊預告卡 */}
          <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display font-extrabold text-sm">
                  預留擴充：未來「3～5 人守望者組隊副本」團隊定位
                </div>
                <p className="text-xs text-blue-100 mt-0.5 leading-relaxed">
                  四大職業各司其職（坦護、爆發治療、連擊光環、破防尋寶）；<strong>Lv.10 正式轉職後無法變換職業</strong>，請先點選下方各職業詳細比較 10／15／25／35／50 等完整技能樹！
                </p>
              </div>
            </div>
          </div>

          {/* 四大職業選擇比較卡 */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {CLASS_ADVANCEMENT_GUIDES.map((g) => {
              const emblem = getAssetUrl('hero-classes', `class_${g.id}`);
              const isSelected = previewClass === g.id;
              const isLockedThis = progress.classLocked && progress.heroClass === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    soundVfx.playClick();
                    setPreviewClass(g.id);
                  }}
                  className={`text-left clay-card p-4 space-y-2.5 transition cursor-pointer ${
                    isSelected ? 'ring-3 ring-indigo-500/60 bg-indigo-50/40' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    {emblem ? (
                      <img src={emblem} alt={g.name} className="w-11 h-11 rounded-xl object-contain bg-white p-1 border border-slate-200" />
                    ) : (
                      <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${g.colorClass}`} />
                    )}
                    {isLockedThis && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                        <Check className="w-3 h-3" /> 已轉職
                      </span>
                    )}
                  </div>
                  <div>
                    <h4 className="font-display font-extrabold text-slate-900 text-sm">{g.name}</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{g.tagline}</p>
                  </div>
                  <div className={`text-[10px] font-extrabold px-2 py-1 rounded-lg border ${g.badgeClass}`}>
                    👥 {g.partyRole}
                  </div>
                </button>
              );
            })}
          </div>

          {/* 所選職業詳細發展藍圖與 5 階技能預覽 */}
          {(() => {
            const guide = CLASS_ADVANCEMENT_GUIDES.find((g) => g.id === previewClass) ?? CLASS_ADVANCEMENT_GUIDES[0];
            const classSkills = getSkillsByClass(guide.id);
            const isLockedThis = progress.classLocked && progress.heroClass === guide.id;

            return (
              <div className="clay-card p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                        {guide.name}・完整職業發展藍圖
                      </h3>
                      <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${guide.badgeClass}`}>
                        {guide.partyRole}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      <strong>成長特色：</strong>
                      {guide.growthSummary}
                    </p>
                    <p className="text-xs text-indigo-700 font-semibold">
                      <strong>未來 3～5 人組隊協同：</strong>
                      {guide.partySynergy}
                    </p>
                    <p className="text-xs text-slate-500">
                      <strong>適合對象：</strong>
                      {guide.recommendedFor}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {progress.classLocked ? (
                      <div className="px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-extrabold text-slate-600 inline-flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        {isLockedThis
                          ? '你目前就是此職業（已永久鎖定）'
                          : `已轉職為【${HERO_CLASSES[progress.heroClass].name}】，無法更換`}
                      </div>
                    ) : progress.level >= CLASS_ADVANCEMENT_LEVEL ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          soundVfx.playClick();
                          setConfirmClass(guide.id);
                        }}
                        className="clay-btn px-5 py-2.5 rounded-xl bg-amber-400 border-amber-600 text-slate-900 text-xs sm:text-sm font-extrabold cursor-pointer"
                      >
                        ✨ 正式轉職為【{HERO_CLASSES[guide.id].name}】（無法更改）
                      </button>
                    ) : (
                      <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-extrabold text-blue-800">
                        還差 {CLASS_ADVANCEMENT_LEVEL - progress.level} 級即可於 Lv.10 轉職
                      </div>
                    )}
                  </div>
                </div>

                {/* 五階技能完整預覽（10 / 15 / 25 / 35 / 50） */}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {classSkills.map((sk) => (
                    <div
                      key={sk.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                          Lv.{sk.unlockLevel}・{sk.tierLabel}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">冷卻 {sk.cooldownTurns} 題</span>
                      </div>
                      <div className="font-display font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                        <span>{sk.emoji}</span> {sk.name}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">{sk.description}</p>
                      <p className="text-[10px] text-indigo-700 font-semibold">👥 {sk.partyFutureNote}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 轉職二次確認彈窗（提醒轉職後永久鎖定） */}
      {confirmClass && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="clay-card max-w-md w-full p-6 space-y-4 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h3 className="font-display text-xl font-extrabold text-slate-900">
              確定正式轉職為【{HERO_CLASSES[confirmClass].name}】？
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              請注意：<strong>正式轉職後將無法再變換其他職業！</strong>
              <br />
              轉職完成後將立即獲得專屬武器，並解鎖該職業的 Lv.10～Lv.50 五階技能樹。
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmClass(null)}
                className="clay-btn py-2.5 rounded-xl bg-slate-100 border-slate-300 text-slate-700 text-sm font-extrabold cursor-pointer"
              >
                再想想看
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirmClassLock(confirmClass)}
                className="clay-btn py-2.5 rounded-xl bg-indigo-600 border-indigo-800 text-white text-sm font-extrabold cursor-pointer"
              >
                確定轉職！
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
