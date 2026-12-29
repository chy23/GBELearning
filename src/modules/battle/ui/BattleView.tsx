import { useEffect, useRef, useState } from 'react';
import type { BattleMode, PlayerProgress, Question, UserProfile } from '@core/types';
import { repository } from '@core/repository';
import { appStore } from '@core/store';
import { eventBus } from '@core/event-bus';
import { ZhuyinText } from '@core/zhuyin/ZhuyinText';
import {
  buildBattleDeck,
  getQuestionTypeLabel,
  getSubjectLabel,
  loadSubjectQuestions,
} from '@modules/question-bank';
import { soundVfx } from '@modules/sound-vfx';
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
} from 'lucide-react';

interface BattleViewProps {
  subject: BattleMode;
  isReviewMode: boolean;
  user: UserProfile;
  token: string;
  progress: PlayerProgress;
  onExit: () => void;
}

function getModeLabel(mode: BattleMode): string {
  return mode === 'demon' ? '魔界（全科混戰）' : getSubjectLabel(mode);
}

export function BattleView({ subject, isReviewMode, user, token, progress, onExit }: BattleViewProps) {
  const [battle, setBattle] = useState<BattleState | null>(null);
  const [loading, setLoading] = useState(true);
  const [shortInput, setShortInput] = useState('');
  const [cue, setCue] = useState<BattleVisualCue | null>(null);
  const [savedRewards, setSavedRewards] = useState<BattleRewards | null>(null);

  const questionStartRef = useRef<number>(Date.now());
  const settledRef = useRef(false);

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      let allQuestions: Question[];
      if (subject === 'demon') {
        const [m, ma, s] = await Promise.all([
          loadSubjectQuestions('mandarin'),
          loadSubjectQuestions('math'),
          loadSubjectQuestions('social'),
        ]);
        allQuestions = [...m, ...ma, ...s];
      } else {
        allQuestions = await loadSubjectQuestions(subject);
      }
      const deck = buildBattleDeck(allQuestions, {
        count: 24,
        wrongBookOnly: isReviewMode,
        wrongBook: progress.wrongBook,
      });
      if (!active) return;
      if (deck.length === 0) {
        setBattle(null);
      } else {
        setBattle(createBattleState(subject, deck, progress, isReviewMode));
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
    } else {
      soundVfx.playDefeat();
    }

    const todayKey = `${new Date().toISOString().slice(0, 10)}_${subject}`;
    const todayCount = progress.dailyBattleCounts[todayKey] ?? 0;
    const rewards = calculateBattleRewards(battle, todayCount, progress.inventoryIds, progress.heroClass);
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
        <p className="text-lg font-bold text-slate-700">目前沒有可挑戰的題目！</p>
        <button
          type="button"
          onClick={onExit}
          className="px-5 py-2.5 rounded-xl bg-sky-500 text-white font-bold"
        >
          返回大廳
        </button>
      </div>
    );
  }

  const currentQuestion = battle.deck[battle.currentIndex];
  const heroHpPct = Math.round((battle.heroHp / battle.heroMaxHp) * 100);
  const monsterHpPct = Math.round((battle.monsterHp / battle.monster.maxHp) * 100);

  function handleAnswer(answerText: string) {
    if (!battle || battle.status !== 'answering' || !answerText.trim()) return;
    const elapsedSec = (Date.now() - questionStartRef.current) / 1000;
    const next = submitBattleAnswer(battle, user.userId, answerText, elapsedSec);
    setBattle(next);
    setShortInput('');
    questionStartRef.current = Date.now();

    if (next.lastOutcome?.isCorrect) {
      if (next.lastOutcome.isCrit) {
        soundVfx.playCrit();
        setCue({ id: Date.now(), type: 'hero_crit', damage: next.lastOutcome.damageDealt });
      } else {
        soundVfx.playCorrect();
        setCue({ id: Date.now(), type: 'hero_attack', damage: next.lastOutcome.damageDealt });
      }
    } else {
      soundVfx.playWrong();
      setCue({ id: Date.now(), type: 'monster_attack', damage: next.lastOutcome?.damageTaken ?? 0 });
    }
  }

  function handleNextAfterExplanation() {
    if (!battle) return;
    setBattle(acknowledgeExplanation(battle));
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
              {battle.monsterHp} / {battle.monster.maxHp}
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

      {/* Phaser 3 戰鬥舞台 */}
      <BattlePhaserCanvas
        subject={subject}
        avatar={progress.avatar}
        equipment={progress.equipment}
        monster={battle.monster}
        cue={cue}
      />

      {/* 答題區 / 錯題解析區 / 結算區 */}
      {battle.status === 'answering' && currentQuestion && (
        <div className="clay-card p-6 space-y-5">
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
            <ZhuyinText tokens={currentQuestion.zhuyinTokens} fallbackText={currentQuestion.stem} />
          </div>

          {currentQuestion.imageUrl && (
            <img
              src={currentQuestion.imageUrl}
              alt="題目配圖"
              className="max-h-52 rounded-xl border border-slate-200 mx-auto"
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
            <div className="grid sm:grid-cols-2 gap-3.5">
              {currentQuestion.options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleAnswer(opt)}
                  className="clay-btn text-left px-4 py-4 min-h-[56px] rounded-2xl border-2 border-blue-200 border-b-blue-300 bg-white hover:border-blue-500 hover:bg-blue-50/70 font-bold text-slate-800 flex items-start gap-3"
                >
                  <span className="shrink-0 w-7 h-7 rounded-xl bg-blue-100 text-blue-700 font-display text-xs font-extrabold flex items-center justify-center mt-0.5">
                    {['A', 'B', 'C', 'D'][idx] ?? idx + 1}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </button>
              ))}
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

      {/* 答錯強制顯示錯題說明 */}
      {battle.status === 'showing_explanation' && battle.lastOutcome && (
        <div className="clay-card border-rose-300 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-rose-700 font-extrabold text-base">
              <ShieldAlert className="w-5 h-5" /> 答錯了！受到 {battle.lastOutcome.damageTaken} 點反擊
            </span>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-700">
              已自動記錄至錯題本
            </span>
          </div>

          <p className="font-bold text-slate-900">{battle.lastOutcome.question.stem}</p>

          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-rose-800">
              <span className="font-extrabold">你的回答：</span>
              {battle.lastOutcome.submittedAnswer || '（空白）'}
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-emerald-800">
              <span className="font-extrabold">正確答案：</span>
              {battle.lastOutcome.question.answer}
            </div>
          </div>

          <div className="rounded-2xl bg-amber-50 border-2 border-amber-200 p-4 text-sm text-amber-950 leading-relaxed">
            <div className="font-extrabold text-amber-800 mb-1 flex items-center gap-1.5">
              <BookOpenCheck className="w-4 h-4" /> 錯題說明（請先看懂再繼續）
            </div>
            {battle.lastOutcome.question.explanation}
          </div>

          <button
            type="button"
            onClick={handleNextAfterExplanation}
            className="clay-btn w-full py-3.5 rounded-2xl bg-slate-900 border-slate-950 text-white font-extrabold"
          >
            我看懂了，繼續下一回合
          </button>
        </div>
      )}

      {/* 戰鬥結算 */}
      {(battle.status === 'victory' || battle.status === 'defeat') && savedRewards && (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-md space-y-5">
          <div
            className={`w-16 h-16 rounded-3xl mx-auto flex items-center justify-center ${
              battle.status === 'victory' ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-500'
            }`}
          >
            <Trophy className="w-9 h-9" />
          </div>
          <div>
            <h3 className="text-2xl font-extrabold text-slate-800">
              {battle.status === 'victory' ? '挑戰成功！打敗怪物了！' : '差一點點！整理錯題再戰一次！'}
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              本場答對 {battle.logs.filter((l) => l.isCorrect).length} / {battle.logs.length} 題・最高連擊 {battle.maxCombo}・資料已自動同步至雲端
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3">
              <div className="text-xs text-amber-700 font-bold">獲得金幣</div>
              <div className="text-xl font-extrabold text-amber-800">+{savedRewards.coinsEarned}</div>
            </div>
            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3">
              <div className="text-xs text-sky-700 font-bold">獲得經驗</div>
              <div className="text-xl font-extrabold text-sky-800">+{savedRewards.expEarned}</div>
            </div>
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3">
              <div className="text-xs text-emerald-700 font-bold">領域徽章</div>
              <div className="text-xl font-extrabold text-emerald-800">+{savedRewards.badgeEarned}</div>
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

          {savedRewards.floorAdvanced && (
            <p className="text-sm font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-xl py-2 px-4 inline-block">
              🏰 恭喜通關第 {battle.floor} 層！已解鎖【第 {battle.floor + 1} 層】（下層怪物血量將進一步提升！）
            </p>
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
