import { useEffect, useRef, useState } from 'react';
import type { PetState, PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import { soundVfx } from '@modules/sound-vfx';
import { getPetEvolutionStage } from '@modules/growth-synergy';
import {
  DAILY_PET_PLAY_REWARD_LIMIT,
  getTodayPetPlayCount,
  rewardPetPlayAffection,
} from '../logic/petEngine';
import { PetPreview } from './PetPreview';
import { isSubFeatureEnabledGlobal } from '@modules/index';
import { Film, Gamepad2, Heart, Play, RotateCcw, Sparkles, Trophy } from 'lucide-react';

export type PetVideoSceneId = 'pat' | 'fetch' | 'bath' | 'evolve';

interface PetVideoScene {
  id: PetVideoSceneId;
  title: string;
  emoji: string;
  subtitle: string;
  bgClass: string;
  captions: [string, string, string];
  particles: string[];
}

export const PET_VIDEO_SCENES: PetVideoScene[] = [
  {
    id: 'pat',
    title: '摸摸頭撒嬌短片',
    emoji: '🖐️',
    subtitle: '輕輕摸頭讓寵物開心轉圈、冒出滿滿愛心！',
    bgClass: 'from-pink-100 via-rose-50 to-amber-100',
    captions: [
      '「主人回來啦！快摸摸我的頭～」',
      '「呼嚕呼嚕…好舒服喔，最喜歡你了！」',
      '「✨ 親密度滿滿！今天也要一起破霧闖關！」',
    ],
    particles: ['💖', '💕', '✨', '🌸'],
  },
  {
    id: 'fetch',
    title: '草地星光拋球短片',
    emoji: '🎾',
    subtitle: '在陽光草地丟出星光球，看牠全速衝刺飛撲接住！',
    bgClass: 'from-sky-100 via-emerald-50 to-lime-100',
    captions: [
      '「準備好囉！星光球飛出去啦——！」',
      '「嗖！看我帥氣飛撲接球！！」',
      '「🏆 完美接殺！搖尾巴跑回來找主人討賞！」',
    ],
    particles: ['🎾', '⭐', '💨', '🌿'],
  },
  {
    id: 'bath',
    title: '夢幻泡泡浴短片',
    emoji: '🛁',
    subtitle: '在七彩彩虹泡泡裡玩水甩毛，洗得香噴噴！',
    bgClass: 'from-cyan-100 via-sky-50 to-indigo-100',
    captions: [
      '「噗通！跳進溫溫的彩虹泡泡澡盆～」',
      '「呼呼～吹出好多發光的星光泡泡！」',
      '「🫧 甩甩毛！變得香噴噴又閃亮亮啦！」',
    ],
    particles: ['🫧', '💧', '🌈', '✨'],
  },
  {
    id: 'evolve',
    title: '三階段進化光柱秀',
    emoji: '✨',
    subtitle: '觀看寵物沐浴真理之樹星光、華麗覺醒的專屬短片！',
    bgClass: 'from-indigo-900 via-violet-800 to-amber-600',
    captions: [
      '「真理之樹的星光正在聚集…！」',
      '「🌟 智慧共鳴突破極限！進化光柱降臨！」',
      '「👑 力量覺醒！成為你最強大的冒險夥伴！」',
    ],
    particles: ['✨', '🌟', '👑', '💫'],
  },
];

interface PetPlaygroundTabProps {
  progress: PlayerProgress;
  activePet: PetState;
  initialScene?: PetVideoSceneId | null;
  onNotice: (msg: string) => void;
}

export function PetPlaygroundTab({
  progress,
  activePet,
  initialScene = null,
  onNotice,
}: PetPlaygroundTabProps) {
  const stage = getPetEvolutionStage(activePet.level);
  const usedToday = getTodayPetPlayCount(progress);
  const remainingRewards = Math.max(0, DAILY_PET_PLAY_REWARD_LIMIT - usedToday);

  // ===== 1. 寵物互動短片劇場狀態 =====
  const [activeSceneId, setActiveSceneId] = useState<PetVideoSceneId>(initialScene ?? 'pat');
  const [videoPlaying, setVideoPlaying] = useState<boolean>(Boolean(initialScene));
  const [videoProgress, setVideoProgress] = useState<number>(0); // 0 ~ 100 (5 seconds)
  const [mp4Available, setMp4Available] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // ===== 2. 小遊戲切換：接球 vs 愛心泡泡 =====
  const [gameMode, setGameMode] = useState<'fetch' | 'bubbles'>('fetch');

  // 接球小遊戲狀態
  const [fetchScore, setFetchScore] = useState(0);
  const [ballPos, setBallPos] = useState<{ x: number; y: number } | null>(null);
  const [petX, setPetX] = useState(50);
  const [petJumping, setPetJumping] = useState(false);
  const [fetchDone, setFetchDone] = useState(false);

  // 愛心泡泡拍拍樂狀態
  const [bubbleRunning, setBubbleRunning] = useState(false);
  const [bubbleScore, setBubbleScore] = useState(0);
  const [bubbleTimeLeft, setBubbleTimeLeft] = useState(15);
  const [bubbles, setBubbles] = useState<Array<{ id: number; x: number; y: number; emoji: string }>>([]);
  const [bubbleDone, setBubbleDone] = useState(false);

  const activeScene = PET_VIDEO_SCENES.find((s) => s.id === activeSceneId) ?? PET_VIDEO_SCENES[0];
  const mp4Url = `${import.meta.env.BASE_URL}assets/pets/videos/${activePet.speciesId}_${activeSceneId}.mp4`;

  useEffect(() => {
    if (initialScene) {
      setActiveSceneId(initialScene);
      setVideoProgress(0);
      setVideoPlaying(true);
    }
  }, [initialScene]);

  // 偵測是否存在實體 MP4 影片（未來若放入 public/assets/pets/videos/{speciesId}_{scene}.mp4 會自動優先播放）
  useEffect(() => {
    setMp4Available(false);
  }, [mp4Url]);

  // 互動短片 5 秒時間軸播放
  useEffect(() => {
    if (!videoPlaying || mp4Available) return;
    const timer = window.setInterval(() => {
      setVideoProgress((prev) => {
        if (prev >= 100) {
          setVideoPlaying(false);
          soundVfx.playPetHappy();
          return 100;
        }
        return prev + 2; // 50 steps * 100ms = 5s
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [videoPlaying, mp4Available]);

  // 愛心泡泡小遊戲計時與生成
  useEffect(() => {
    if (!bubbleRunning) return;
    const tick = window.setInterval(() => {
      setBubbleTimeLeft((t) => {
        if (t <= 1) {
          setBubbleRunning(false);
          setBubbles([]);
          return 0;
        }
        return t - 1;
      });
      setBubbles((prev) => {
        const kept = prev.slice(-5);
        return [
          ...kept,
          {
            id: Date.now() + Math.random(),
            x: 12 + Math.floor(Math.random() * 76),
            y: 16 + Math.floor(Math.random() * 62),
            emoji: ['💖', '🎵', '⭐', '💕'][Math.floor(Math.random() * 4)],
          },
        ];
      });
    }, 1000);
    return () => window.clearInterval(tick);
  }, [bubbleRunning]);

  function startScene(sceneId: PetVideoSceneId) {
    setActiveSceneId(sceneId);
    setVideoProgress(0);
    setVideoPlaying(true);
    if (sceneId === 'evolve') soundVfx.playVictory();
    else soundVfx.playPetHappy();
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      void videoRef.current.play().catch(() => {});
    }
  }

  async function grantMiniGameReward(gameTitle: string) {
    const res = rewardPetPlayAffection(progress, activePet.petId, 25);
    if (!res.ok) return;
    if (res.rewarded) {
      soundVfx.playVictory();
      await appStore.updateProgress(() => res.nextProgress, `pet_play_${gameMode}`);
      onNotice(
        res.leveledUp
          ? `🎉 完成【${gameTitle}】！${activePet.nickname} 開心升至 Lv.${res.nextLevel}！（今日剩餘 ${res.remainingToday} 次獎勵）`
          : `🎉 完成【${gameTitle}】！${activePet.nickname} 獲得 +25 親密度！（今日剩餘 ${res.remainingToday} 次獎勵）`,
      );
    } else {
      soundVfx.playPetHappy();
      onNotice(`🎉 完成【${gameTitle}】！${activePet.nickname} 玩得好開心！（今日 3 次親密度獎勵已領完，仍可無限免費遊玩喔）`);
    }
  }

  function handleThrowBall(e: React.MouseEvent<HTMLDivElement>) {
    if (fetchDone) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = Math.max(12, Math.min(88, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const clickY = Math.max(16, Math.min(68, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    soundVfx.playClick();
    setBallPos({ x: clickX, y: clickY });
    setPetX(clickX);
    setPetJumping(true);

    window.setTimeout(() => {
      soundVfx.playPetHappy();
      setBallPos(null);
      setPetJumping(false);
      setFetchScore((s) => {
        const next = s + 1;
        if (next >= 5) {
          setFetchDone(true);
          void grantMiniGameReward('星光接球大作戰');
        }
        return next;
      });
    }, 520);
  }

  function handlePopBubble(id: number) {
    soundVfx.playCoin();
    setBubbles((prev) => prev.filter((b) => b.id !== id));
    setBubbleScore((s) => {
      const next = s + 1;
      if (next >= 10) {
        setBubbleRunning(false);
        setBubbleDone(true);
        setBubbles([]);
        void grantMiniGameReward('愛心泡泡拍拍樂');
      }
      return next;
    });
  }

  function startBubbleGame() {
    soundVfx.playClick();
    setBubbleScore(0);
    setBubbleTimeLeft(15);
    setBubbleDone(false);
    setBubbleRunning(true);
    setBubbles([
      { id: Date.now() + 1, x: 30, y: 35, emoji: '💖' },
      { id: Date.now() + 2, x: 68, y: 45, emoji: '⭐' },
    ]);
  }

  const captionIdx = videoProgress < 35 ? 0 : videoProgress < 75 ? 1 : 2;
  const isDarkStage = activeSceneId === 'evolve';
  const allowCinema = isSubFeatureEnabledGlobal('pet.cinema');
  const allowPlayground = isSubFeatureEnabledGlobal('pet.playground');

  return (
    <div className="space-y-6">
      {/* 區塊一：🎬 寵物互動短片劇場 */}
      {allowCinema && (
      <div className="clay-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Film className="w-5 h-5 text-violet-600" /> 寵物互動短片劇場
            </h3>
            <p className="text-xs text-slate-500">
              點選下方 4 種專屬互動場景，即時播放 {activePet.nickname} 的動畫互動短片（未來上傳實體 MP4 亦會自動優先播放）！
            </p>
          </div>
          <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-violet-100 text-violet-800">
            {stage.label}・Lv.{activePet.level}
          </span>
        </div>

        {/* 4 部互動場景選擇 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PET_VIDEO_SCENES.map((scene) => (
            <button
              key={scene.id}
              type="button"
              onClick={() => startScene(scene.id)}
              className={`p-2.5 rounded-2xl border-2 text-left transition cursor-pointer ${
                activeSceneId === scene.id
                  ? 'bg-violet-50 border-violet-500 text-violet-950 shadow-xs'
                  : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div className="text-base">{scene.emoji}</div>
              <div className="text-xs font-extrabold mt-0.5">{scene.title}</div>
            </button>
          ))}
        </div>

        {/* 短片播放舞台 */}
        <div
          className={`relative rounded-3xl overflow-hidden border-2 border-slate-200 bg-gradient-to-br ${activeScene.bgClass} h-64 sm:h-72 flex flex-col items-center justify-center`}
        >
          {/* 若未來有實體 MP4 影片，隱藏載入成功即自動切換為真影片播放 */}
          <video
            ref={videoRef}
            src={mp4Url}
            playsInline
            controls
            onLoadedData={() => setMp4Available(true)}
            onError={() => setMp4Available(false)}
            className={mp4Available ? 'w-full h-full object-cover' : 'hidden'}
          />

          {!mp4Available && (
            <>
              {/* 動態漂浮粒子 */}
              {videoPlaying && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                  {activeScene.particles.map((p, idx) => (
                    <span
                      key={`${p}-${idx}`}
                      className="absolute text-2xl animate-bounce"
                      style={{
                        left: `${16 + idx * 21}%`,
                        top: `${14 + ((idx * 19 + videoProgress) % 45)}%`,
                        animationDelay: `${idx * 0.15}s`,
                      }}
                    >
                      {p}
                    </span>
                  ))}
                </div>
              )}

              {/* 進化光柱特效 */}
              {activeSceneId === 'evolve' && videoPlaying && (
                <div
                  className="pointer-events-none absolute inset-y-0 w-36 bg-gradient-to-r from-transparent via-amber-300/45 to-transparent blur-md animate-pulse"
                />
              )}

              {/* 主角寵物動態演出 */}
              <div
                className="relative z-10 transition-all duration-300"
                style={{
                  transform: videoPlaying
                    ? activeSceneId === 'fetch'
                      ? `translateX(${Math.sin(videoProgress / 10) * 55}px) translateY(${-Math.abs(Math.cos(videoProgress / 8)) * 22}px)`
                      : activeSceneId === 'evolve'
                        ? `scale(${1 + (videoProgress / 100) * 0.25})`
                        : `translateY(${-Math.abs(Math.sin(videoProgress / 8)) * 12}px)`
                    : 'none',
                }}
              >
                <PetPreview
                  speciesId={activePet.speciesId}
                  outfitId={activePet.outfitId}
                  accessoryId={activePet.accessoryId}
                  evolutionStage={activeSceneId === 'evolve' && videoProgress > 65 ? 'awakened' : stage.stage}
                  className="w-36 h-36 sm:w-40 sm:h-40"
                  animate
                />
              </div>

              {/* 劇中字幕條 */}
              <div
                className={`relative z-20 mt-2 px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold shadow-xs ${
                  isDarkStage ? 'bg-black/60 text-amber-200 border border-amber-400/50' : 'bg-white/90 text-slate-800 border border-slate-200'
                }`}
              >
                {activeScene.captions[captionIdx]}
              </div>

              {/* 底部播放器控制列 */}
              <div className="absolute bottom-3 inset-x-4 z-20 flex items-center gap-3 bg-slate-900/75 backdrop-blur-xs text-white px-3.5 py-2 rounded-2xl">
                <button
                  type="button"
                  onClick={() => startScene(activeSceneId)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-400 text-slate-900 text-xs font-extrabold cursor-pointer shrink-0"
                >
                  {videoPlaying ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {videoPlaying ? '重播' : '播放短片'}
                </button>
                <div className="flex-1 h-2 rounded-full bg-white/25 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-pink-400 transition-all duration-100"
                    style={{ width: `${videoProgress}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] font-bold shrink-0">
                  {((videoProgress / 100) * 5).toFixed(1)}s / 5.0s
                </span>
              </div>
            </>
          )}
        </div>
      </div>
      )}

      {/* 區塊二：🎮 跟寵物玩互動小遊戲 */}
      {allowPlayground && (
      <div className="clay-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-emerald-600" /> 跟寵物玩遊戲（賺親密度＆進化）
            </h3>
            <p className="text-xs text-slate-500">
              陪 {activePet.nickname} 玩小遊戲過關可獲 <strong>+25 親密度</strong>（每日最多領取 {DAILY_PET_PLAY_REWARD_LIMIT} 次，今日剩餘 <strong>{remainingRewards}</strong> 次）！
            </p>
          </div>
          <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setGameMode('fetch')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                gameMode === 'fetch' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              🎾 星光接球大作戰
            </button>
            <button
              type="button"
              onClick={() => setGameMode('bubbles')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                gameMode === 'bubbles' ? 'bg-white text-pink-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              💖 愛心泡泡拍拍樂
            </button>
          </div>
        </div>

        {gameMode === 'fetch' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-extrabold text-slate-700">
              <span>點擊下方草地任意處丟出星光球，讓 {activePet.nickname} 接滿 5 球！</span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                已接住 {fetchScore} / 5 球
              </span>
            </div>

            <div
              onClick={handleThrowBall}
              className="relative h-56 rounded-3xl border-2 border-emerald-300 bg-gradient-to-b from-sky-100 via-emerald-50 to-emerald-200 overflow-hidden cursor-crosshair select-none"
            >
              {/* 飛出的星光球 */}
              {ballPos && (
                <span
                  className="pointer-events-none absolute text-3xl transition-all duration-300 animate-spin"
                  style={{ left: `${ballPos.x}%`, top: `${ballPos.y}%`, transform: 'translate(-50%, -50%)' }}
                >
                  🎾
                </span>
              )}

              {/* 追球奔跑的寵物 */}
              <div
                className="pointer-events-none absolute bottom-3 transition-all duration-500 ease-out"
                style={{
                  left: `${petX}%`,
                  transform: `translateX(-50%) translateY(${petJumping ? '-34px' : '0px'})`,
                }}
              >
                <PetPreview
                  speciesId={activePet.speciesId}
                  outfitId={activePet.outfitId}
                  accessoryId={activePet.accessoryId}
                  evolutionStage={stage.stage}
                  className="w-24 h-24"
                  animate
                />
              </div>

              {fetchDone && (
                <div className="absolute inset-0 bg-emerald-950/45 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-white">
                  <Trophy className="w-10 h-10 text-amber-300" />
                  <div className="font-display text-lg font-extrabold">太棒了！接滿 5 顆星光球！</div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFetchScore(0);
                      setFetchDone(false);
                    }}
                    className="clay-btn px-4 py-1.5 rounded-xl bg-amber-400 border-amber-600 text-slate-900 text-xs font-extrabold"
                  >
                    再玩一輪
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-extrabold text-slate-700">
              <span>在 15 秒內點破 10 顆冒出的愛心泡泡逗 {activePet.nickname} 開心！</span>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-pink-100 text-pink-800">
                  <Heart className="w-3 h-3 inline mr-1 fill-pink-500" /> {bubbleScore} / 10
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-mono">
                  ⏱️ {bubbleTimeLeft}s
                </span>
              </div>
            </div>

            <div className="relative h-56 rounded-3xl border-2 border-pink-300 bg-gradient-to-b from-pink-50 via-rose-50 to-amber-50 overflow-hidden select-none flex items-end justify-center pb-3">
              <PetPreview
                speciesId={activePet.speciesId}
                outfitId={activePet.outfitId}
                accessoryId={activePet.accessoryId}
                evolutionStage={stage.stage}
                className="w-24 h-24 pointer-events-none"
                animate
              />

              {bubbles.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handlePopBubble(b.id)}
                  className="absolute w-12 h-12 rounded-full bg-white/90 border-2 border-pink-300 shadow-md flex items-center justify-center text-2xl hover:scale-110 active:scale-90 transition cursor-pointer animate-bounce"
                  style={{ left: `${b.x}%`, top: `${b.y}%`, transform: 'translate(-50%, -50%)' }}
                >
                  {b.emoji}
                </button>
              ))}

              {!bubbleRunning && (
                <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-white">
                  {bubbleDone ? (
                    <>
                      <Sparkles className="w-10 h-10 text-amber-300" />
                      <div className="font-display text-lg font-extrabold">過關！{activePet.nickname} 開心到飛起來！</div>
                    </>
                  ) : (
                    <div className="font-display text-base font-extrabold">準備好幫 {activePet.nickname} 點愛心泡泡了嗎？</div>
                  )}
                  <button
                    type="button"
                    onClick={startBubbleGame}
                    className="clay-btn px-5 py-2 rounded-xl bg-pink-500 border-pink-700 text-white text-xs font-extrabold"
                  >
                    {bubbleDone ? '再玩一次' : '開始拍拍樂'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
