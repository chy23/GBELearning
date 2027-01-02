import { useEffect, useRef, useState } from 'react';
import type { BattleMode, PlayerProgress, Question, UserProfile } from '@core/types';
import { repository } from '@core/repository';
import { appStore } from '@core/store';
import { eventBus } from '@core/event-bus';
import { ZhuyinText } from '@core/zhuyin/ZhuyinText';
import { MathRichText } from '@core/zhuyin/MathRichText';
import {
  buildBattleDeck,
  getQuestionTypeLabel,
  getSubjectLabel,
  loadSubjectQuestions,
  resolveQuestionImageUrl,
} from '@modules/question-bank';
import { soundVfx } from '@modules/sound-vfx';
import { getActivePet } from '@modules/pet';
import { getEquippedMount } from '@modules/mount';
import { isNovicePlayer } from '@modules/economy-shop';
import { filterQuestionsByScope, loadLocalQuestionScope } from '@modules/question-bank-manager';
import { getStoryWorldRuntime } from '@modules/story-theme';
import { isSubFeatureEnabledGlobal } from '@modules/index';
import { getUnlockedBattleSkills } from '@modules/skills';
import type { SkillComputedStats } from '@modules/skills';
import {
  evaluateActiveSynergies,
  getEquippedPassives,
  getPetEvolutionStage,
  getPetRoleInfo,
  getSubjectWeaponBonusMult,
} from '@modules/growth-synergy';
import {
  consumeTacticalItem,
  getTacticalItemCounts,
  TACTICAL_ITEMS,
} from '@modules/coop-squad/logic/tacticalCatalog';
import type { TacticalItemId } from '@modules/coop-squad/logic/tacticalCatalog';
import { getAssetUrl } from '@data/assets/assetManifest';
import {
  getNpcLine,
  getStageIntroLine,
  LeafyNpcBubble,
} from '@modules/narrative';
import type { LeafyDialogueLine } from '@modules/narrative';
import {
  acknowledgeExplanation,
  applyRewardsAndWrongBook,
  calculateBattleRewards,
  createBattleState,
  submitBattleAnswer,
} from '../logic/battleEngine';
import type { BattleRewards, BattleState, BattleVisualCue } from '../types';
import { BattlePhaserCanvas } from './BattlePhaserCanvas';
import {
  ArrowLeft,
  Flame,
  Heart,
  ShieldAlert,
  Sparkles,
  Trophy,
  Send,
  BookOpenCheck,
  Search,
} from 'lucide-react';

export interface RaidBattleContext {
  squadId: string;
  squadName: string;
  bossName: string;
  bossCurrentHp: number;
  bossMaxHp: number;
  isWeakened: boolean;
  remainingDailyCap: number;
  cheerTag: string;
  /** 混合隨機抽題模式對組隊魔王的額外傷害倍率（預設 1，混合模式為 1.2） */
  damageMultiplier?: number;
  onRelayComplete: (result: {
    damageDealt: number;
    correctCount: number;
    answeredCount: number;
    cheerTag: string;
  }) => Promise<string | null>;
}

interface BattleViewProps {
  subject: BattleMode;
  isReviewMode: boolean;
  user: UserProfile;
  token: string;
  progress: PlayerProgress;
  skillsEnabled?: boolean;
  petEnabled?: boolean;
  mountEnabled?: boolean;
  raidContext?: RaidBattleContext | null;
  onExit: () => void;
}

function getModeLabel(mode: BattleMode): string {
  const world = getStoryWorldRuntime();
  if (mode === 'demon') return world.terms.hiddenRealmTitle;
  return world.subjectCards[mode].title;
}

export function BattleView({
  subject,
  isReviewMode,
  user,
  token,
  progress,
  skillsEnabled = true,
  petEnabled = true,
  mountEnabled = true,
  raidContext = null,
  onExit,
}: BattleViewProps) {
  const [battle, setBattle] = useState<BattleState | null>(null);
  const [loading, setLoading] = useState(true);
  const [shortInput, setShortInput] = useState('');
  const [cue, setCue] = useState<BattleVisualCue | null>(null);
  const [savedRewards, setSavedRewards] = useState<BattleRewards | null>(null);
  const [wrongStreak, setWrongStreak] = useState(0);
  const [magnifierLeft, setMagnifierLeft] = useState(1);
  const [eliminatedOpt, setEliminatedOpt] = useState<string | null>(null);
  const [skillCooldowns, setSkillCooldowns] = useState<Record<string, number>>({});
  const [primedSkillId, setPrimedSkillId] = useState<string | null>(null);
  const [activeShield, setActiveShield] = useState<{ pct: number; turns: number } | null>(null);
  const [skillBanner, setSkillBanner] = useState<string>('');
  const [helpPanel, setHelpPanel] = useState<'skills' | 'items' | null>(null);
  const [wisdomPotionActive, setWisdomPotionActive] = useState(false);
  const [guardianLeafActive, setGuardianLeafActive] = useState(false);
  const [hourglassActive, setHourglassActive] = useState(false);
  const [firstWrongShieldUsed, setFirstWrongShieldUsed] = useState(false);
  const [lastWrongDamageTaken, setLastWrongDamageTaken] = useState(0);
  const [petFlameTriggered, setPetFlameTriggered] = useState(false);
  const [petWisdomCooldown, setPetWisdomCooldown] = useState(0);
  const [raidSyncNote, setRaidSyncNote] = useState<string>('');
  const raidTotalDamageRef = useRef(0);
  const tacticalCounts = getTacticalItemCounts(progress.inventoryIds);
  const battleSkills = getUnlockedBattleSkills(progress);
  const equippedPassives = getEquippedPassives(progress);
  const activeSynergies = evaluateActiveSynergies(progress);
  const activePetObj = petEnabled ? getActivePet(progress) : null;
  const petStage = activePetObj ? getPetEvolutionStage(activePetObj.level) : null;
  const petRoleInfo = activePetObj ? getPetRoleInfo(activePetObj.speciesId) : null;
  const activeWorld = getStoryWorldRuntime();
  const [leafyLine, setLeafyLine] = useState<LeafyDialogueLine>(() => ({
    id: `intro-${subject}`,
    text: getStageIntroLine(subject, Math.max(1, progress.floors?.[subject] ?? 1), isReviewMode),
    mood: isReviewMode ? 'battle' : 'glow',
  }));

  const questionStartRef = useRef<number>(Date.now());
  const settledRef = useRef(false);

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      let allQuestions: Question[];
      if (subject === 'demon') {
        const [m, ma, s] = await Promise.all([
          loadSubjectQuestions('mandarin', token),
          loadSubjectQuestions('math', token),
          loadSubjectQuestions('social', token),
        ]);
        allQuestions = [...m, ...ma, ...s];
      } else {
        allQuestions = await loadSubjectQuestions(subject, token);
      }
      const scopedQuestions = isReviewMode
        ? allQuestions
        : filterQuestionsByScope(allQuestions, loadLocalQuestionScope());
      const deck = buildBattleDeck(scopedQuestions, {
        count: 24,
        wrongBookOnly: isReviewMode,
        wrongBook: progress.wrongBook,
      });
      if (!active) return;
      if (deck.length === 0) {
        setBattle(null);
      } else {
        const initial = createBattleState(subject, deck, progress, isReviewMode);
        if (raidContext) {
          initial.monster = {
            ...initial.monster,
            id: 'raid_chaos_behemoth',
            name: raidContext.bossName,
            maxHp: Math.max(1, raidContext.bossMaxHp),
          };
          initial.monsterHp = Math.max(1, raidContext.bossCurrentHp);
          initial.minQuestionsRequired = 6;
        }
        setBattle(initial);
        questionStartRef.current = Date.now();
      }
      setLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, [subject, isReviewMode]);

  // 戰鬥結束時自動結算獎勵、寫入錯題本與 AnswerLogs，並自動同步至 Google 試算表
  useEffect(() => {
    if (!battle) return;
    if ((battle.status !== 'victory' && battle.status !== 'defeat') || settledRef.current) return;
    settledRef.current = true;

    if (battle.status === 'victory') {
      soundVfx.playVictory();
      setCue({ id: Date.now(), type: 'victory' });
      setLeafyLine(getNpcLine('victory_clear'));
    } else {
      soundVfx.playDefeat();
      setLeafyLine(getNpcLine('defeat_retreat'));
    }

    const todayKey = `${new Date().toISOString().slice(0, 10)}_${subject}`;
    const todayCount = progress.dailyBattleCounts[todayKey] ?? 0;
    const rewards = calculateBattleRewards(battle, todayCount, progress.inventoryIds, progress.heroClass, progress);
    if (battle.status === 'victory' && rewards.lootDrop) {
      window.setTimeout(() => soundVfx.playLoot(), 450);
    }
    setSavedRewards(rewards);

    void appStore.updateProgress(
      (prev) => applyRewardsAndWrongBook(prev, battle, rewards),
      battle.status === 'victory' ? 'battle_victory' : 'battle_defeat',
    );
    if (!appStore.getState().isTeacherPreview) {
      void repository.appendAnswerLogs(battle.logs, token);
    }
    if (raidContext) {
      const correctCount = battle.logs.filter((l) => l.isCorrect).length;
      setRaidSyncNote('⏳ 正在自動同步全班魔王最新血量…');
      void raidContext
        .onRelayComplete({
          damageDealt: raidTotalDamageRef.current,
          correctCount,
          answeredCount: battle.logs.length,
          cheerTag: raidContext.cheerTag,
        })
        .then((msg) => {
          if (msg) setRaidSyncNote(msg);
        });
    }

    if (battle.status === 'victory') {
      eventBus.emit('battle:won', {
        subject: subject === 'demon' ? 'mandarin' : subject,
        coinsEarned: rewards.coinsEarned,
        expEarned: rewards.expEarned,
        badgeEarned: rewards.badgeEarned,
      });
    } else {
      eventBus.emit('battle:lost', { subject: subject === 'demon' ? 'mandarin' : subject });
    }
  }, [battle, progress.dailyBattleCounts, subject, token]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-500 font-semibold">
        正在準備{getModeLabel(subject)}挑戰關卡…
      </div>
    );
  }

  if (!battle) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-lg font-extrabold text-slate-800">目前 Google 試算表尚未匯入此領域題庫！</p>
        <p className="text-xs text-slate-500">
          請老師登入教師管理後台 →「試算表題庫」上傳本機 CSV／JSON 題庫檔匯入試算表後，即可立即開始挑戰。
        </p>
        <button
          type="button"
          onClick={onExit}
          className="clay-btn px-5 py-2.5 rounded-xl bg-blue-600 border-blue-800 text-white font-bold"
        >
          返回大廳
        </button>
      </div>
    );
  }

  const currentQuestion = battle.deck[battle.currentIndex];
  const heroHpPct = Math.round((battle.heroHp / battle.heroMaxHp) * 100);
  const monsterHpPct = Math.round((battle.monsterHp / battle.monster.maxHp) * 100);

  function handleCastOrPrimeSkill(computed: SkillComputedStats) {
    if (!battle || battle.status !== 'answering') return;
    const { skill } = computed;
    if ((skillCooldowns[skill.id] ?? 0) > 0) return;

    // 1. 純回血／護盾技能：點擊立即施放！
    if (skill.kind === 'heal' || skill.kind === 'buff_heal') {
      const healAmt = Math.max(10, Math.round(battle.heroMaxHp * computed.healPct));
      const nextHp = Math.min(battle.heroMaxHp, battle.heroHp + healAmt);
      setBattle({ ...battle, heroHp: nextHp });
      if (computed.shieldPct > 0) {
        setActiveShield({ pct: computed.shieldPct, turns: 2 });
      }
      setSkillCooldowns((prev) => ({ ...prev, [skill.id]: skill.cooldownTurns }));
      soundVfx.playPetHappy();
      const shieldText = computed.shieldPct > 0 ? `並獲得 ${Math.round(computed.shieldPct * 100)}% 減傷護盾（2 回合）` : '';
      const msg = `${skill.emoji} 發動【${skill.name} Lv.${computed.level}】！回復 ${healAmt} 血量${shieldText}！`;
      setSkillBanner(msg);
      setLeafyLine({ id: `sk-${Date.now()}`, text: msg, mood: 'glow' });
      return;
    }

    // 2. 攻擊／複合技能：點擊「蓄力啟用」，下一題答對瞬間施放！
    soundVfx.playClick();
    if (primedSkillId === skill.id) {
      setPrimedSkillId(null);
      setSkillBanner('');
    } else {
      setPrimedSkillId(skill.id);
      setSkillBanner(`${skill.emoji} 已蓄力【${skill.name} Lv.${computed.level}】！下一題答對立即施放（${computed.damageMultiplier}× 傷害）！`);
    }
  }

  function handleAnswer(answerText: string) {
    if (!battle || battle.status !== 'answering' || !answerText.trim()) return;
    const elapsedSec = (Date.now() - questionStartRef.current) / 1000;
    let next = submitBattleAnswer(battle, user.userId, answerText, elapsedSec);
    setShortInput('');
    setEliminatedOpt(null);
    questionStartRef.current = Date.now();

    if (next.lastOutcome?.isCorrect) {
      // 答對一題：所有技能冷卻 -1、寵物主動技冷卻 -1
      const nextCooldowns: Record<string, number> = {};
      for (const [sid, cd] of Object.entries(skillCooldowns)) {
        if (cd > 1) nextCooldowns[sid] = cd - 1;
      }
      if (petWisdomCooldown > 0) setPetWisdomCooldown((c) => Math.max(0, c - 1));

      // 若有使用「智慧藥水」、蓄力技能、裝備被動、套裝共鳴或寵物戰鬥技，立即結算強化
      const primed = primedSkillId ? battleSkills.find((s) => s.skill.id === primedSkillId) : null;
      const potionMult = wisdomPotionActive ? 2 : 1;
      if (wisdomPotionActive) {
        setWisdomPotionActive(false);
      }
      if (hourglassActive) {
        setHourglassActive(false);
      }

      const bannerParts: string[] = [];
      let totalBoostedDmg = next.lastOutcome.damageDealt;
      let totalHealAmt = 0;
      let triggeredCrit = next.lastOutcome.isCrit;

      if (primed || potionMult > 1) {
        const skillMult = primed ? primed.damageMultiplier : 1;
        const critBoost = primed?.skill.guaranteedCrit && !triggeredCrit ? 1.25 : 1;
        totalBoostedDmg = Math.max(
          totalBoostedDmg + 5,
          Math.round(totalBoostedDmg * skillMult * potionMult * critBoost),
        );
        triggeredCrit = triggeredCrit || Boolean(primed?.skill.guaranteedCrit) || potionMult > 1;
        if (primed && primed.healPct > 0) {
          totalHealAmt += Math.round(next.heroMaxHp * primed.healPct);
        }
        if (primed && primed.shieldPct > 0) {
          setActiveShield({ pct: primed.shieldPct, turns: 2 });
        }
        if (primed && primed.bonusCoins > 0) {
          void appStore.updateProgress(
            (prev) => ({ ...prev, coins: prev.coins + primed.bonusCoins, updatedAt: new Date().toISOString() }),
            `skill_bonus_coins_${primed.skill.id}`,
          );
        }
        if (primed) {
          nextCooldowns[primed.skill.id] = primed.skill.cooldownTurns;
          setPrimedSkillId(null);
        }
        const prefix = primed ? `${primed.skill.emoji} 施放【${primed.skill.name}】` : '🧪 智慧藥水爆發！';
        bannerParts.push(
          `${prefix}${potionMult > 1 && primed ? '＋智慧藥水×2' : ''}（${totalBoostedDmg} 傷害${totalHealAmt > 0 ? `＋回血 ${totalHealAmt}` : ''}${primed && primed.bonusCoins > 0 ? `＋星光 ${primed.bonusCoins}` : ''}）`,
        );
      }

      // 裝備被動＆套裝共鳴加成（領域克制 +15%、3 連擊星光閃電 +50%、傳說首擊 1.5×、共鳴連擊 +10%）
      const subjectMult = currentQuestion ? getSubjectWeaponBonusMult(progress, currentQuestion.subject) : 1;
      const synergyComboBonus = activeSynergies.reduce((sum, s) => sum + s.comboDmgBonusPct, 0);
      const synergyFirstHitBonus = activeSynergies.reduce((sum, s) => sum + s.firstHitBonusPct, 0);
      const firstHitMult =
        next.answeredCount === 1 ? equippedPassives.firstHitCritMult * (1 + synergyFirstHitBonus) : 1;
      const comboLightningBonus =
        next.combo > 0 && next.combo % 3 === 0 ? equippedPassives.combo3LightningPct : 0;
      const synergyComboMult = next.combo >= 3 ? 1 + synergyComboBonus : 1;

      const passiveMult = subjectMult * firstHitMult * (1 + comboLightningBonus) * synergyComboMult;
      if (passiveMult > 1.01) {
        totalBoostedDmg = Math.round(totalBoostedDmg * passiveMult);
        if (firstHitMult > 1.05) {
          triggeredCrit = true;
          bannerParts.push('⚔️ 破霧重擊首擊爆發！');
        }
        if (comboLightningBonus > 0) {
          triggeredCrit = true;
          bannerParts.push('⚡ 3 連擊星光閃電追加 +50% 傷害！');
        }
        if (subjectMult > 1.01) {
          bannerParts.push('✒️ 語文武器克制 +15%！');
        }
        if (synergyComboMult > 1.01) {
          bannerParts.push('✨ 套裝共鳴連擊增傷！');
        }
      }

      // 寵物戰鬥被動技：治癒型（3 連對回血）、攻擊型（隨機烈焰噴吐固定傷害）
      if (petEnabled && activePetObj && petRoleInfo && petStage) {
        if (petRoleInfo.role === 'healing' && next.combo > 0 && next.combo % 3 === 0) {
          const petHeal = Math.round(15 * petStage.skillBoostMult);
          totalHealAmt += petHeal;
          bannerParts.push(`💚 寵物發動【${petRoleInfo.skillName}】回復 ${petHeal} HP！`);
        } else if (
          petRoleInfo.role === 'attack' &&
          !petFlameTriggered &&
          next.answeredCount >= 2 &&
          Math.random() < 0.45
        ) {
          const flameDmg = Math.round((50 + Math.floor(Math.random() * 51)) * petStage.skillBoostMult);
          totalBoostedDmg += flameDmg;
          setPetFlameTriggered(true);
          bannerParts.push(`🔥 寵物發動【${petRoleInfo.skillName}】追加 ${flameDmg} 點固定傷害！`);
        }
      }

      if (raidContext?.damageMultiplier && raidContext.damageMultiplier > 1) {
        totalBoostedDmg = Math.round(totalBoostedDmg * raidContext.damageMultiplier);
        bannerParts.push(`🎲 混合隨機抽題加成（對魔王傷害 ×${raidContext.damageMultiplier}）！`);
      }

      const extraDmg = Math.max(0, totalBoostedDmg - next.lastOutcome.damageDealt);
      if (extraDmg > 0 || totalHealAmt > 0 || triggeredCrit !== next.lastOutcome.isCrit) {
        const nextMonsterHp = Math.max(0, next.monsterHp - extraDmg);
        const nextHeroHp = Math.min(next.heroMaxHp, next.heroHp + totalHealAmt);
        const nextStatus =
          nextMonsterHp <= 0 && next.answeredCount >= next.minQuestionsRequired ? 'victory' : next.status;
        next = {
          ...next,
          monsterHp: nextMonsterHp,
          heroHp: nextHeroHp,
          status: nextStatus,
          lastOutcome: {
            ...next.lastOutcome,
            damageDealt: totalBoostedDmg,
            isCrit: triggeredCrit,
          },
        };
      }
      setSkillBanner(bannerParts.join(' '));

      if (raidContext && next.lastOutcome) {
        raidTotalDamageRef.current += next.lastOutcome.damageDealt;
        // 接力戰答滿 6 題（或直接擊破頭目）即完成本次接力出擊
        if (next.answeredCount >= next.minQuestionsRequired || next.monsterHp <= 0) {
          next = { ...next, status: 'victory' };
        }
      }

      setSkillCooldowns(nextCooldowns);
      setBattle(next);
      setWrongStreak(0);
      if (next.combo > 0 && next.combo % 3 === 0) {
        setLeafyLine(getNpcLine('combo_3'));
      } else {
        setLeafyLine(getNpcLine('single_correct'));
      }
      if (next.lastOutcome?.isCrit || primed || potionMult > 1) {
        soundVfx.playCrit();
        setCue({ id: Date.now(), type: 'hero_crit', damage: next.lastOutcome?.damageDealt ?? 0 });
      } else {
        soundVfx.playCorrect();
        setCue({ id: Date.now(), type: 'hero_attack', damage: next.lastOutcome?.damageDealt ?? 0 });
      }
    } else {
      if (petWisdomCooldown > 0) setPetWisdomCooldown((c) => Math.max(0, c - 1));

      // 優先檢查「守護葉片」→ 次檢查「韌性披風首次免傷」→ 再檢查「聖光護盾」
      if (guardianLeafActive && next.lastOutcome && next.lastOutcome.damageTaken > 0) {
        const savedHp = next.lastOutcome.damageTaken;
        const nextHeroHp = Math.min(next.heroMaxHp, next.heroHp + savedHp);
        next = {
          ...next,
          heroHp: nextHeroHp,
          status: nextHeroHp > 0 && next.status === 'defeat' ? 'showing_explanation' : next.status,
          lastOutcome: { ...next.lastOutcome, damageTaken: 0 },
        };
        setGuardianLeafActive(false);
        setLastWrongDamageTaken(0);
        setSkillBanner(`🍃 守護葉片發光！完全抵擋了本次 ${savedHp} 點迷霧反噬傷害！`);
      } else if (
        equippedPassives.firstWrongShield &&
        !firstWrongShieldUsed &&
        next.lastOutcome &&
        next.lastOutcome.damageTaken > 0
      ) {
        const savedHp = next.lastOutcome.damageTaken;
        const nextHeroHp = Math.min(next.heroMaxHp, next.heroHp + savedHp);
        next = {
          ...next,
          heroHp: nextHeroHp,
          status: nextHeroHp > 0 && next.status === 'defeat' ? 'showing_explanation' : next.status,
          lastOutcome: { ...next.lastOutcome, damageTaken: 0 },
        };
        setFirstWrongShieldUsed(true);
        setLastWrongDamageTaken(0);
        setSkillBanner(`🛡️ 披風擋下了迷霧！本關首次答錯自動免傷（抵擋 ${savedHp} 點傷害）！`);
      } else if (activeShield && activeShield.turns > 0 && next.lastOutcome && next.lastOutcome.damageTaken > 0) {
        // 答錯時若有護盾，減免本次迷霧反噬傷害
        const reduced = Math.max(5, Math.round(next.lastOutcome.damageTaken * (1 - activeShield.pct)));
        const savedHp = next.lastOutcome.damageTaken - reduced;
        const nextHeroHp = Math.min(next.heroMaxHp, next.heroHp + savedHp);
        next = {
          ...next,
          heroHp: nextHeroHp,
          status: nextHeroHp > 0 && next.status === 'defeat' ? 'showing_explanation' : next.status,
          lastOutcome: { ...next.lastOutcome, damageTaken: reduced },
        };
        setActiveShield(activeShield.turns > 1 ? { ...activeShield, turns: activeShield.turns - 1 } : null);
        setLastWrongDamageTaken(reduced);
        setSkillBanner(`🛡️ 聖光護盾抵擋了 ${savedHp} 點迷霧反噬傷害！`);
      } else {
        setLastWrongDamageTaken(next.lastOutcome?.damageTaken ?? 0);
      }

      setBattle(next);
      const nextWrong = wrongStreak + 1;
      setWrongStreak(nextWrong);
      setLeafyLine(getNpcLine(nextWrong >= 2 ? 'wrong_streak_comfort' : 'single_wrong'));
      soundVfx.playWrong();
      setCue({ id: Date.now(), type: 'monster_attack', damage: next.lastOutcome?.damageTaken ?? 0 });
    }
  }

  function handleUseTacticalItem(itemId: TacticalItemId) {
    if (!battle || battle.status !== 'answering') return;
    if ((tacticalCounts[itemId] ?? 0) <= 0) return;

    if (itemId === 'tac_magnifier') {
      if (!currentQuestion || currentQuestion.type !== 'choice' || eliminatedOpt) {
        setSkillBanner('🔍 破霧放大鏡僅能於選擇題（尚未排除選項時）使用喔！');
        return;
      }
      const wrongOptions = currentQuestion.options.filter((opt) => opt !== currentQuestion.answer);
      if (wrongOptions.length === 0) return;
      const picked = wrongOptions[Math.floor(Math.random() * wrongOptions.length)];
      setEliminatedOpt(picked);
      setSkillBanner('🔍 使用背包【破霧放大鏡】！成功排除一個錯誤選項！');
      setLeafyLine(getNpcLine('magnifier_used'));
    } else if (itemId === 'tac_wisdom_potion') {
      if (wisdomPotionActive) return;
      setWisdomPotionActive(true);
      setSkillBanner('🧪 喝下【智慧藥水】！下一題答對傷害 ×2 倍！');
      setLeafyLine({ id: `tac-${Date.now()}`, text: '智慧藥水發光了！下一題答對直接雙倍重擊！', mood: 'battle' });
    } else if (itemId === 'tac_guardian_leaf') {
      if (guardianLeafActive) return;
      setGuardianLeafActive(true);
      setSkillBanner('🍃 啟動【守護葉片】！若接下來答錯將完全抵擋扣血一次！');
      setLeafyLine({ id: `tac-${Date.now()}`, text: '有我的守護葉片罩著，放心動腦作答吧！', mood: 'glow' });
    } else if (itemId === 'tac_hourglass') {
      if (hourglassActive) return;
      setHourglassActive(true);
      questionStartRef.current = Date.now();
      setSkillBanner('⏳ 啟動【時光沙漏】！本題思考時間已重置延長，冷靜作答吧！');
      setLeafyLine({ id: `tac-${Date.now()}`, text: '時間慢下來啦～深呼吸把題目看清楚喔！', mood: 'glow' });
    }

    soundVfx.playLoot();
    void appStore.updateProgress(
      (prev) => {
        const res = consumeTacticalItem(prev, itemId);
        return res.ok && res.nextProgress ? res.nextProgress : prev;
      },
      `use_tactical_${itemId}`,
    );
  }

  function handleUseMagnifier() {
    if (!currentQuestion || currentQuestion.type !== 'choice' || magnifierLeft <= 0 || eliminatedOpt) return;
    const wrongOptions = currentQuestion.options.filter((opt) => opt !== currentQuestion.answer);
    if (wrongOptions.length === 0) return;
    const picked = wrongOptions[Math.floor(Math.random() * wrongOptions.length)];
    setEliminatedOpt(picked);
    setMagnifierLeft((n) => n - 1);
    soundVfx.playLoot();
    setLeafyLine(getNpcLine('magnifier_used'));
  }

  function handleUsePetWisdomSkill() {
    if (
      !currentQuestion ||
      currentQuestion.type !== 'choice' ||
      eliminatedOpt ||
      petWisdomCooldown > 0 ||
      !petRoleInfo ||
      petRoleInfo.role !== 'wisdom'
    ) {
      return;
    }
    const wrongOptions = currentQuestion.options.filter((opt) => opt !== currentQuestion.answer);
    if (wrongOptions.length === 0) return;
    const picked = wrongOptions[Math.floor(Math.random() * wrongOptions.length)];
    setEliminatedOpt(picked);
    setPetWisdomCooldown(5);
    soundVfx.playPetHappy();
    setSkillBanner(`🦉 寵物發動【${petRoleInfo.skillName}】！幫你刪除一個錯誤選項（冷卻 5 題）！`);
    setLeafyLine(getNpcLine('magnifier_used'));
  }

  function handleNextAfterExplanation() {
    if (!battle) return;
    let nextState = acknowledgeExplanation(battle);
    if (equippedPassives.reviewHealHalf && lastWrongDamageTaken > 0) {
      const healAmt = Math.max(5, Math.round(lastWrongDamageTaken * 0.5));
      nextState = {
        ...nextState,
        heroHp: Math.min(nextState.heroMaxHp, nextState.heroHp + healAmt),
      };
      setSkillBanner(`✨ 智慧護符發光！完成弱點解析回復 50% 血量（+${healAmt} HP）！`);
      soundVfx.playPetHappy();
    }
    // 世界王／小隊接力戰若最後一題答錯，看完解析後依然正常結算本輪累積傷害，不卡關
    if (
      raidContext &&
      nextState.status !== 'defeat' &&
      nextState.answeredCount >= nextState.minQuestionsRequired
    ) {
      nextState = { ...nextState, status: 'victory' };
    }
    setLastWrongDamageTaken(0);
    setBattle(nextState);
    questionStartRef.current = Date.now();
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" /> 撤退回大廳
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-slate-800 text-white">
            {getModeLabel(subject)}・第 {battle.floor} 層
          </span>
          <span
            className={`px-3 py-1 rounded-full text-xs font-extrabold ${
              battle.answeredCount >= battle.minQuestionsRequired
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-sky-100 text-sky-800'
            }`}
          >
            已答 {battle.answeredCount} / 至少 {battle.minQuestionsRequired} 題
          </span>
          {isReviewMode && (
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-rose-100 text-rose-700">
              錯題複習戰（獎勵 ×2）
            </span>
          )}
          {battle.combo > 0 && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-800">
              <Flame className="w-3.5 h-3.5 text-orange-500" /> {battle.combo} 連擊
            </span>
          )}
        </div>
      </div>

      {/* 血條 HUD */}
      <div className="clay-card grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
        <div>
          <div className="flex items-center justify-between text-xs font-extrabold mb-1.5">
            <span className="text-slate-800 flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-rose-500 fill-rose-500" /> {user.displayName} (Lv.{progress.level})
            </span>
            <span className="font-display text-emerald-700">
              {battle.heroHp} / {battle.heroMaxHp}
            </span>
          </div>
          <div className="h-4 rounded-full bg-slate-200/80 p-0.5 overflow-hidden shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
              style={{ width: `${heroHpPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-extrabold mb-1.5">
            <span className="text-slate-800">{battle.monster.name}</span>
            <span className="font-display text-rose-600">
              {battle.monsterHp <= 0 && battle.answeredCount < battle.minQuestionsRequired
                ? `已擊倒・封印中（還差 ${battle.minQuestionsRequired - battle.answeredCount} 題）`
                : `${battle.monsterHp} / ${battle.monster.maxHp}`}
            </span>
          </div>
          <div className="h-4 rounded-full bg-slate-200/80 p-0.5 overflow-hidden shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-600 to-pink-500 transition-all duration-300"
              style={{ width: `${monsterHpPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 過關條件即時提示（若怪物先歸零但未滿 8 題，或已滿 8 題但怪物未倒） */}
      {battle.status === 'answering' && battle.monsterHp <= 0 && battle.answeredCount < battle.minQuestionsRequired && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-2.5 text-xs font-extrabold text-amber-900 flex items-center justify-between">
          <span>✨ 怪物已被擊倒！再完成 {battle.minQuestionsRequired - battle.answeredCount} 題即可完成封印並晉升第 {battle.floor + 1} 層！</span>
          <span>({battle.answeredCount}/{battle.minQuestionsRequired})</span>
        </div>
      )}

      {/* Phaser 3 戰鬥舞台（主角＋出戰寵物＋騎乘坐騎 聯手出擊） */}
      <BattlePhaserCanvas
        subject={subject}
        avatar={progress.avatar}
        equipment={progress.equipment}
        monster={battle.monster}
        activePet={petEnabled ? getActivePet(progress) : null}
        equippedMountId={mountEnabled ? (getEquippedMount(progress)?.mountId ?? null) : null}
        bgAssetId={raidContext ? 'bg-raid' : undefined}
        isNovice={isNovicePlayer(progress)}
        cue={cue}
      />

      {/* 引路人夥伴：葉芽即時對話氣泡 */}
      <LeafyNpcBubble line={leafyLine} compact />

      {/* 答題區 / 錯題解析區 / 結算區 */}
      {battle.status === 'answering' && currentQuestion && (
        <div className="clay-card p-6 space-y-5">
          {/* 遊戲化高對比「主動技能＋戰術道具」RPG 戰鬥指令台 */}
          {(() => {
            const allowActiveSkills =
              skillsEnabled && isSubFeatureEnabledGlobal('battle.active_skills') && battleSkills.length > 0;
            const allowTacticalItems =
              isSubFeatureEnabledGlobal('battle.tactical_items') &&
              Object.values(tacticalCounts).some((n) => n > 0);
            if (!allowActiveSkills && !allowTacticalItems) return null;
            return (
            <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-3.5 sm:p-4 text-white border-2 border-indigo-400/50 shadow-lg space-y-3">
              {/* 主動技能列 */}
              {allowActiveSkills && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-amber-300 tracking-wide">
                      <span>⚡ 主動技能</span>
                      <button
                        type="button"
                        onClick={() => {
                          soundVfx.playClick();
                          setHelpPanel((cur) => (cur === 'skills' ? null : 'skills'));
                        }}
                        aria-label="查看主動技能說明"
                        className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-black border transition cursor-pointer ${
                          helpPanel === 'skills'
                            ? 'bg-amber-400 border-amber-200 text-slate-950'
                            : 'bg-white/15 border-white/35 text-amber-200 hover:bg-white/25'
                        }`}
                      >
                        ?
                      </button>
                      <span className="text-[11px] font-semibold text-indigo-200">
                        （回血／護盾立即施放；攻擊技點擊蓄力後答對觸發）
                      </span>
                    </div>
                    {activeShield && (
                      <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 shadow-xs">
                        🛡️ 護盾啟動中（減傷 {Math.round(activeShield.pct * 100)}%・剩 {activeShield.turns} 回合）
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {battleSkills.map((sk) => {
                      const cd = skillCooldowns[sk.skill.id] ?? 0;
                      const isPrimed = primedSkillId === sk.skill.id;
                      const isHeal = sk.skill.kind === 'heal' || sk.skill.kind === 'buff_heal';
                      const statBadges: string[] = [];
                      if (sk.damageMultiplier > 0) {
                        statBadges.push(`傷害 ${sk.damageMultiplier}×${sk.skill.guaranteedCrit ? '（必暴）' : ''}`);
                      }
                      if (sk.healPct > 0) statBadges.push(`回血 ${Math.round(sk.healPct * 100)}%`);
                      if (sk.shieldPct > 0) statBadges.push(`減傷護盾 ${Math.round(sk.shieldPct * 100)}%`);
                      if (sk.bonusCoins > 0) statBadges.push(`額外金幣 +${sk.bonusCoins}`);
                      statBadges.push(`冷卻 ${sk.skill.cooldownTurns} 題`);
                      return (
                        <div key={sk.skill.id} className="relative group">
                          <button
                            type="button"
                            disabled={cd > 0}
                            onClick={() => handleCastOrPrimeSkill(sk)}
                            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold border-b-4 transition cursor-pointer ${
                              cd > 0
                                ? 'bg-slate-800/80 border-slate-950 text-slate-400 cursor-not-allowed'
                                : isPrimed
                                  ? 'bg-amber-400 border-amber-600 text-slate-950 ring-2 ring-amber-200 scale-105 shadow-md shadow-amber-400/30 animate-pulse'
                                  : isHeal
                                    ? 'bg-gradient-to-b from-emerald-400 to-emerald-500 border-emerald-700 text-slate-950 shadow-md shadow-emerald-500/25 hover:brightness-110 active:translate-y-0.5'
                                    : 'bg-gradient-to-b from-indigo-500 to-violet-600 border-indigo-900 text-white shadow-md shadow-indigo-500/30 hover:brightness-110 active:translate-y-0.5'
                            }`}
                          >
                            <span className="text-base leading-none">{sk.skill.emoji}</span>
                            <span>{sk.skill.name}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                cd > 0
                                  ? 'bg-slate-700 text-slate-300'
                                  : isPrimed
                                    ? 'bg-slate-950 text-amber-300'
                                    : isHeal
                                      ? 'bg-emerald-950/20 text-emerald-950'
                                      : 'bg-white/20 text-white'
                              }`}
                            >
                              {cd > 0 ? `冷卻 ${cd}` : isPrimed ? '🔥 蓄力就緒' : `Lv.${sk.level}`}
                            </span>
                          </button>

                          {/* 滑鼠懸停半透明對話框（桌機滑鼠移入顯示） */}
                          <div
                            role="tooltip"
                            className="hidden sm:block pointer-events-none opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 z-40 w-64 rounded-2xl bg-slate-950/88 backdrop-blur-md border border-indigo-300/45 px-3.5 py-2.5 text-left text-white shadow-2xl"
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-xs font-extrabold text-amber-300">
                                {sk.skill.emoji} {sk.skill.name}
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-white/15 text-indigo-100">
                                Lv.{sk.level}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-100/95 leading-relaxed">{sk.skill.description}</p>
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {statBadges.map((b) => (
                                <span
                                  key={b}
                                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-500/30 border border-indigo-300/30 text-indigo-100"
                                >
                                  {b}
                                </span>
                              ))}
                            </div>
                            <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-[6px] border-x-transparent border-t-[6px] border-t-slate-950/90" />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 觸控／點擊「？」展開之半透明主動技能總覽說明 */}
                  {helpPanel === 'skills' && (
                    <div className="rounded-2xl bg-slate-950/80 backdrop-blur-md border border-indigo-300/40 p-3.5 space-y-2.5 shadow-xl">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-amber-300">
                          ⚡ 主動技能功能說明（點擊任一技能即可施放或蓄力）
                        </span>
                        <button
                          type="button"
                          onClick={() => setHelpPanel(null)}
                          className="text-[11px] font-extrabold px-2 py-0.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                        >
                          ✕ 關閉
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {battleSkills.map((sk) => (
                          <div
                            key={sk.skill.id}
                            className="rounded-xl bg-white/8 border border-white/12 px-3 py-2 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-1 text-xs font-extrabold text-white">
                              <span>
                                {sk.skill.emoji} {sk.skill.name}（Lv.{sk.level}）
                              </span>
                              <span className="text-[10px] text-amber-300">冷卻 {sk.skill.cooldownTurns} 題</span>
                            </div>
                            <p className="text-[11px] text-indigo-100/90 leading-relaxed">{sk.skill.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 戰術道具列 */}
              {allowTacticalItems && (
                <div
                  className={`space-y-2 ${
                    allowActiveSkills ? 'pt-3 border-t border-white/15' : ''
                  }`}
                >
                  <div className="inline-flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-amber-300 tracking-wide">
                    <span>🎒 戰術道具</span>
                    <button
                      type="button"
                      onClick={() => {
                        soundVfx.playClick();
                        setHelpPanel((cur) => (cur === 'items' ? null : 'items'));
                      }}
                      aria-label="查看戰術道具說明"
                      className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-black border transition cursor-pointer ${
                        helpPanel === 'items'
                          ? 'bg-amber-400 border-amber-200 text-slate-950'
                          : 'bg-white/15 border-white/35 text-amber-200 hover:bg-white/25'
                      }`}
                    >
                      ?
                    </button>
                    <span className="text-[11px] font-semibold text-indigo-200">（點擊立即使用）</span>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {TACTICAL_ITEMS.map((item) => {
                      const count = tacticalCounts[item.id] ?? 0;
                      if (count <= 0) return null;
                      const iconUrl = getAssetUrl('tactical', item.id);
                      const isActive =
                        (item.id === 'tac_wisdom_potion' && wisdomPotionActive) ||
                        (item.id === 'tac_guardian_leaf' && guardianLeafActive) ||
                        (item.id === 'tac_hourglass' && hourglassActive);
                      return (
                        <div key={item.id} className="relative group">
                          <button
                            type="button"
                            disabled={isActive}
                            onClick={() => handleUseTacticalItem(item.id)}
                            className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold border-b-4 transition cursor-pointer ${
                              isActive
                                ? 'bg-emerald-400 border-emerald-700 text-slate-950 ring-2 ring-emerald-200'
                                : 'bg-gradient-to-b from-amber-300 to-amber-400 border-amber-600 text-slate-950 shadow-md shadow-amber-500/20 hover:brightness-105 active:translate-y-0.5'
                            }`}
                          >
                            {iconUrl ? (
                              <img src={iconUrl} alt={item.name} className="w-6 h-6 object-contain drop-shadow-xs" />
                            ) : (
                              <span className="text-base leading-none">{item.emoji}</span>
                            )}
                            <span>{item.name}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                isActive
                                  ? 'bg-emerald-950 text-emerald-200'
                                  : 'bg-slate-900 text-amber-300'
                              }`}
                            >
                              {isActive ? '✓ 生效中' : `×${count}`}
                            </span>
                          </button>

                          {/* 滑鼠懸停半透明對話框（桌機滑鼠移入顯示） */}
                          <div
                            role="tooltip"
                            className="hidden sm:block pointer-events-none opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 z-40 w-60 rounded-2xl bg-slate-950/88 backdrop-blur-md border border-amber-300/45 px-3.5 py-2.5 text-left text-white shadow-2xl"
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-xs font-extrabold text-amber-300">
                                {item.emoji} {item.name}
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-400/20 text-amber-200">
                                剩餘 ×{count}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-100/95 leading-relaxed">{item.description}</p>
                            <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-[6px] border-x-transparent border-t-[6px] border-t-slate-950/90" />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 觸控／點擊「？」展開之半透明戰術道具總覽說明 */}
                  {helpPanel === 'items' && (
                    <div className="rounded-2xl bg-slate-950/80 backdrop-blur-md border border-amber-300/40 p-3.5 space-y-2.5 shadow-xl">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-amber-300">
                          🎒 戰術道具功能說明（點擊道具按鈕立即生效）
                        </span>
                        <button
                          type="button"
                          onClick={() => setHelpPanel(null)}
                          className="text-[11px] font-extrabold px-2 py-0.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                        >
                          ✕ 關閉
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {TACTICAL_ITEMS.filter((it) => (tacticalCounts[it.id] ?? 0) > 0).map((it) => (
                          <div
                            key={it.id}
                            className="rounded-xl bg-white/8 border border-white/12 px-3 py-2 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-1 text-xs font-extrabold text-white">
                              <span>
                                {it.emoji} {it.name}
                              </span>
                              <span className="text-[10px] text-amber-300">剩餘 ×{tacticalCounts[it.id] ?? 0}</span>
                            </div>
                            <p className="text-[11px] text-indigo-100/90 leading-relaxed">{it.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {skillBanner && (
                <div className="rounded-xl bg-sky-400/20 border border-sky-300/50 px-3 py-2 text-xs font-extrabold text-sky-100">
                  {skillBanner}
                </div>
              )}
            </div>
            );
          })()}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {subject === 'demon' && (
                <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-purple-100 text-purple-800">
                  {getSubjectLabel(currentQuestion.subject)}
                </span>
              )}
              <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-blue-100 text-blue-700">
                {getQuestionTypeLabel(currentQuestion.type)}
              </span>
              <span className="text-xs font-semibold text-slate-500">{currentQuestion.unit}</span>
            </div>
            {battle.lastOutcome?.isCorrect && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5" /> 上題答對！造成 {battle.lastOutcome.damageDealt} 點傷害
              </span>
            )}
          </div>

          <div className="text-lg font-extrabold text-slate-900 leading-relaxed">
            {currentQuestion.subject === 'math' ? (
              <MathRichText text={currentQuestion.stem} />
            ) : (
              <ZhuyinText tokens={currentQuestion.zhuyinTokens} fallbackText={currentQuestion.stem} />
            )}
          </div>

          {currentQuestion.imageUrl && (
            <img
              src={resolveQuestionImageUrl(currentQuestion.imageUrl)}
              alt="題目配圖"
              className="max-h-52 rounded-xl border border-slate-200 mx-auto bg-white p-1"
            />
          )}

          {currentQuestion.type === 'true_false' && (
            <div className="grid grid-cols-2 gap-4">
              {['○ 正確', '✕ 錯誤'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleAnswer(opt)}
                  className={`clay-btn py-5 rounded-2xl text-lg font-extrabold border-2 shadow-xs ${
                    opt.includes('○')
                      ? 'border-emerald-300 border-b-emerald-500 bg-emerald-50 hover:bg-emerald-100 text-emerald-900'
                      : 'border-rose-300 border-b-rose-500 bg-rose-50 hover:bg-rose-100 text-rose-900'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {currentQuestion.type === 'choice' && (
            <div className="space-y-3">
              <div className="flex flex-wrap justify-end gap-2">
                {petEnabled && activePetObj && petRoleInfo?.role === 'wisdom' && activePetObj.level >= 5 && (
                  <button
                    type="button"
                    disabled={petWisdomCooldown > 0 || eliminatedOpt !== null}
                    onClick={handleUsePetWisdomSkill}
                    className="clay-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-violet-100 border-2 border-violet-300 border-b-violet-500 text-violet-900 text-xs font-extrabold disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    🦉 {petRoleInfo.skillName}（{petWisdomCooldown > 0 ? `冷卻 ${petWisdomCooldown} 題` : '寵物免費刪 1 錯選項'}）
                  </button>
                )}
                <button
                  type="button"
                  disabled={magnifierLeft <= 0 || eliminatedOpt !== null}
                  onClick={handleUseMagnifier}
                  className="clay-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-100 border-2 border-amber-300 border-b-amber-500 text-amber-900 text-xs font-extrabold disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Search className="w-3.5 h-3.5" />
                  {activeWorld.terms.magnifierName}（排除 1 個錯誤選項・剩餘 {magnifierLeft}）
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-3.5">
                {currentQuestion.options.map((opt, idx) => {
                  const isEliminated = eliminatedOpt === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isEliminated}
                      onClick={() => handleAnswer(opt)}
                      className={`clay-btn text-left px-4 py-4 min-h-[56px] rounded-2xl border-2 font-bold flex items-start gap-3 ${
                        isEliminated
                          ? 'border-slate-200 bg-slate-100 text-slate-400 line-through opacity-55 cursor-not-allowed'
                          : 'border-blue-200 border-b-blue-300 bg-white hover:border-blue-500 hover:bg-blue-50/70 text-slate-800'
                      }`}
                    >
                      <span className="shrink-0 w-7 h-7 rounded-xl bg-blue-100 text-blue-700 font-display text-xs font-extrabold flex items-center justify-center mt-0.5">
                        {['A', 'B', 'C', 'D'][idx] ?? idx + 1}
                      </span>
                      <span className="leading-snug">
                        <MathRichText text={opt} enabled={currentQuestion.subject === 'math'} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {currentQuestion.type === 'short_answer' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAnswer(shortInput);
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                autoFocus
                value={shortInput}
                onChange={(e) => setShortInput(e.target.value)}
                placeholder="請輸入簡答答案（支援半形或全形）…"
                className="flex-1 px-4 py-3.5 rounded-2xl border-2 border-blue-200 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 text-base font-bold"
              />
              <button
                type="submit"
                disabled={!shortInput.trim()}
                className="clay-btn px-6 py-3.5 rounded-2xl bg-blue-600 border-blue-800 disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 text-white font-extrabold inline-flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" /> 送出攻擊
              </button>
            </form>
          )}
        </div>
      )}

      {/* 答錯強制顯示弱點解析（迷霧反噬） */}
      {battle.status === 'showing_explanation' && battle.lastOutcome && (
        <div className="clay-card border-rose-300 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-rose-700 font-extrabold text-base">
              <ShieldAlert className="w-5 h-5" /> 觸發迷霧反噬！受到 {battle.lastOutcome.damageTaken} 點干擾
            </span>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-700">
              已收錄至「弱點解析」
            </span>
          </div>

          <p className="font-bold text-slate-900 leading-relaxed">
            <MathRichText
              text={battle.lastOutcome.question.stem}
              enabled={battle.lastOutcome.question.subject === 'math'}
            />
          </p>

          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-rose-800">
              <span className="font-extrabold">你的回答：</span>
              <MathRichText
                text={battle.lastOutcome.submittedAnswer || '（空白）'}
                enabled={battle.lastOutcome.question.subject === 'math'}
              />
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-emerald-800">
              <span className="font-extrabold">正確答案：</span>
              <MathRichText
                text={battle.lastOutcome.question.answer}
                enabled={battle.lastOutcome.question.subject === 'math'}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-amber-50 border-2 border-amber-200 p-4 text-sm text-amber-950 leading-relaxed">
            <div className="font-extrabold text-amber-800 mb-1 flex items-center gap-1.5">
              <BookOpenCheck className="w-4 h-4" /> {activeWorld.terms.wrongBookName}（看穿陷阱，下次加倍奉還）
            </div>
            <MathRichText
              text={battle.lastOutcome.question.explanation}
              enabled={battle.lastOutcome.question.subject === 'math'}
            />
          </div>

          <button
            type="button"
            onClick={handleNextAfterExplanation}
            className="clay-btn w-full py-3.5 rounded-2xl bg-slate-900 border-slate-950 text-white font-extrabold"
          >
            我看穿弱點了，繼續破霧反擊
          </button>
        </div>
      )}

      {/* 戰鬥結算（禁止 GAME OVER，戰敗包裝為「情報撤退」） */}
      {(battle.status === 'victory' || battle.status === 'defeat') && savedRewards && (
        <div className="clay-card p-8 text-center space-y-5">
          <div
            className={`w-16 h-16 rounded-3xl mx-auto flex items-center justify-center ${
              battle.status === 'victory' ? 'bg-amber-100 text-amber-600' : 'bg-sky-100 text-sky-600'
            }`}
          >
            <Trophy className="w-9 h-9" />
          </div>
          <div>
            <h3 className="font-display text-2xl font-extrabold text-slate-900">
              {battle.status === 'victory'
                ? '挑戰大成功！所有難題都搞定了！'
                : `${activeWorld.terms.retreatTitle}！${activeWorld.terms.retreatLabel}`}
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              本場成功淨化 {battle.logs.filter((l) => l.isCorrect).length} / {battle.logs.length} 題・最高連擊 {battle.maxCombo}・冒險紀錄已自動同步至雲端
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
            <div className="rounded-2xl bg-amber-50 border-2 border-amber-200 p-3">
              <div className="text-xs text-amber-700 font-bold">{activeWorld.terms.currencyName}</div>
              <div className="font-display text-xl font-extrabold text-amber-800">+{savedRewards.coinsEarned}</div>
            </div>
            <div className="rounded-2xl bg-sky-50 border-2 border-sky-200 p-3">
              <div className="text-xs text-sky-700 font-bold">{activeWorld.terms.expLabel}</div>
              <div className="font-display text-xl font-extrabold text-sky-800">+{savedRewards.expEarned}</div>
            </div>
            <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 p-3">
              <div className="text-xs text-emerald-700 font-bold">領域徽章</div>
              <div className="font-display text-xl font-extrabold text-emerald-800">+{savedRewards.badgeEarned}</div>
            </div>
          </div>

          {savedRewards.lootDrop && (
            <div className="rounded-2xl bg-gradient-to-r from-amber-50 to-yellow-50 border-2 border-amber-300 p-4 max-w-md mx-auto">
              <div className="text-xs font-extrabold text-amber-700">🎁 幸運掉寶觸發！（幸運值 {battle.heroLuck}）</div>
              <div className="text-base font-extrabold text-slate-800 mt-1">
                獲得【{savedRewards.lootDrop.rarity}】{savedRewards.lootDrop.itemName}
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                {savedRewards.lootDrop.isDuplicate
                  ? `你已擁有此裝備，自動轉化為額外 +${savedRewards.lootDrop.bonusCoins} 金幣！`
                  : '已自動放入你的背包，快去「捏臉換裝」或「裝備商店」穿戴提升戰鬥力！'}
              </div>
            </div>
          )}

          {savedRewards.fruitsEarned && savedRewards.fruitsEarned > 0 ? (
            <div className="rounded-2xl bg-gradient-to-r from-lime-50 to-emerald-50 border-2 border-emerald-300 p-4 max-w-md mx-auto">
              <div className="text-xs font-extrabold text-emerald-700">🍎 知識餵養獎勵！</div>
              <div className="text-base font-extrabold text-slate-800 mt-1">
                獲得寵物專屬飼料【智慧果實】× {savedRewards.fruitsEarned}
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                快去「寵物小屋」餵食智慧果實，陪伴你的寵物進化至成長體與覺醒體吧！
              </div>
            </div>
          ) : null}

          {savedRewards.tacticalDrop && (
            <div className="rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-300 p-4 max-w-md mx-auto">
              <div className="text-xs font-extrabold text-emerald-700">🎒 獲得戰術物資！（打怪掉落 5%）</div>
              <div className="text-base font-extrabold text-slate-800 mt-1">
                獲得【{savedRewards.tacticalDrop.itemName}】× 1
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                已放入背包，可於戰鬥中施放或前往「守望者小隊」物資架與隊友交換互助！
              </div>
            </div>
          )}

          {raidContext && (
            <div className="rounded-2xl bg-indigo-50 border-2 border-indigo-300 p-4 max-w-md mx-auto">
              <div className="text-xs font-extrabold text-indigo-700">
                🛡️ 守望者小隊接力同步（{raidContext.squadName}）
              </div>
              <div className="text-sm font-extrabold text-slate-900 mt-1">
                本場接力累積輸出：{raidTotalDamageRef.current} 點傷害！
              </div>
              {raidSyncNote && <div className="text-xs font-bold text-indigo-800 mt-1">{raidSyncNote}</div>}
            </div>
          )}

          {savedRewards.floorAdvanced && !raidContext && (
            <p className="text-sm font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-xl py-2 px-4 inline-block">
              🏰 恭喜通關第 {battle.floor} 層！已解鎖【第 {battle.floor + 1} 層】（下層怪物血量將進一步提升！）
            </p>
          )}

          {battle.status === 'defeat' && (
            <div className="rounded-2xl bg-gradient-to-r from-rose-50 to-amber-50 border-2 border-amber-300 p-4 max-w-md mx-auto text-left space-y-1.5">
              <div className="text-xs font-extrabold text-rose-700">
                💪 勇於挑戰也有保底鼓勵經驗（+{savedRewards.expEarned} {activeWorld.terms.expLabel}）！
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                💡 小撇步：答錯的題目都已收進<strong>「{activeWorld.terms.wrongBookName}」</strong>，前往重新挑戰錯題答對可獲得{' '}
                <strong className="text-rose-600">2 倍經驗值與金幣</strong>，升級速度更快喔！
              </p>
            </div>
          )}

          {battle.masteredWrongIds.length > 0 && (
            <p className="text-sm font-bold text-emerald-700">
              🎉 太棒了！你成功消除了 {battle.masteredWrongIds.length} 題錯題本紀錄！
            </p>
          )}

          <button
            type="button"
            onClick={onExit}
            className="px-8 py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold shadow-sm transition"
          >
            返回冒險大廳
          </button>
        </div>
      )}
    </div>
  );
}
