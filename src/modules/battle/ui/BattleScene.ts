import Phaser from 'phaser';
import type { AvatarConfig, BattleMode, EquipmentSlots, PetState } from '@core/types';
import { getAssetUrl, getHeroSpriteUrl } from '@data/assets/assetManifest';
import { isFlyingPet } from '@data/catalogs/petCatalog';
import { isFlyingMount } from '@data/catalogs/mountCatalog';
import {
  bakeFilteredImageCanvas,
  buildAvatarDataUrl,
  getIllustratedHeroCssFilter,
} from '@modules/avatar';
import { getPetBattleTextureUrl } from '@modules/pet';
import { getMountBattleTextureUrl } from '@modules/mount';
import type { BattleVisualCue, MonsterProfile } from '../types';
import { buildMonsterDataUrl } from './MonsterSvg';

/**
 * 各坐騎背鞍精準騎乘座標微調（讓主角腳部與臀部穩穩「坐進」背鞍位置，不懸空）
 */
const MOUNT_SADDLE_OFFSETS: Record<string, { x: number; y: number; heroW: number; heroH: number }> = {
  mnt_deer: { x: -12, y: -12, heroW: 96, heroH: 106 },
  mnt_wolf: { x: -10, y: -10, heroW: 96, heroH: 106 },
  mnt_pegasus: { x: -8, y: -12, heroW: 94, heroH: 104 },
  mnt_griffin: { x: -10, y: -10, heroW: 94, heroH: 104 },
  mnt_mechadragon: { x: -8, y: -12, heroW: 92, heroH: 102 },
  mnt_corgi: { x: -8, y: -10, heroW: 94, heroH: 104 },
  mnt_turtle: { x: -4, y: -14, heroW: 94, heroH: 104 },
  mnt_duck: { x: -6, y: -10, heroW: 92, heroH: 102 },
  mnt_cloud: { x: -2, y: -18, heroW: 98, heroH: 108 },
  mnt_broom: { x: -4, y: -14, heroW: 96, heroH: 106 },
  mnt_scooter: { x: -2, y: -20, heroW: 96, heroH: 106 },
  mnt_whale: { x: -4, y: -16, heroW: 94, heroH: 104 },
};

export interface BattleSceneInitData {
  subject: BattleMode;
  avatar: AvatarConfig;
  equipment: EquipmentSlots;
  monster: MonsterProfile;
  activePet?: PetState | null;
  equippedMountId?: string | null;
  bgAssetId?: string;
  isNovice?: boolean;
}

const ARENA_THEMES: Record<
  BattleMode,
  { skyTop: number; skyBottom: number; hillFar: number; hillNear: number; magicColor: number; spellColor: number }
> = {
  mandarin: {
    skyTop: 0x31102f,
    skyBottom: 0x9f1239,
    hillFar: 0x881337,
    hillNear: 0x4c0519,
    magicColor: 0xfbbf24,
    spellColor: 0xf43f5e,
  },
  math: {
    skyTop: 0x0f172a,
    skyBottom: 0x1d4ed8,
    hillFar: 0x1e3a8a,
    hillNear: 0x0f172a,
    magicColor: 0x38bdf8,
    spellColor: 0x60a5fa,
  },
  social: {
    skyTop: 0x064e3b,
    skyBottom: 0x0d9488,
    hillFar: 0x115e59,
    hillNear: 0x042f2e,
    magicColor: 0x6ee7b7,
    spellColor: 0x34d399,
  },
  demon: {
    skyTop: 0x090418,
    skyBottom: 0x581c87,
    hillFar: 0x450a0a,
    hillNear: 0x1c061f,
    magicColor: 0xf59e0b,
    spellColor: 0xef4444,
  },
};

/**
 * 電影級 Phaser 3 回合制戰鬥舞台（v1.14.0）：
 * - 真騎乘系統：主角實際「騎坐在坐騎背鞍上」一體化行動
 * - 空中／陸地分層：飛天寵物（鳳凰／貓頭鷹／雲龍）與飛天坐騎翱翔高空並投射動態地面陰影；陸地夥伴腳踏實地
 * - 多段式出招動畫：蓄力後拉 → 衝刺／俯衝殘影 → 斬擊光弧與元素爆裂 → 寵物協同俯衝／飛撲連擊 → 俐落歸位
 */
export class BattleScene extends Phaser.Scene {
  private initData!: BattleSceneInitData;

  private riderContainer?: Phaser.GameObjects.Container;
  private heroSprite?: Phaser.GameObjects.Image;
  private mountSprite?: Phaser.GameObjects.Image;
  private petSprite?: Phaser.GameObjects.Image;
  private petShadow?: Phaser.GameObjects.Ellipse;
  private riderShadow?: Phaser.GameObjects.Ellipse;
  private monsterSprite?: Phaser.GameObjects.Image;
  private monsterShadow?: Phaser.GameObjects.Ellipse;
  private heroRing?: Phaser.GameObjects.Ellipse;
  private monsterRing?: Phaser.GameObjects.Ellipse;

  private heroBaseX = 188;
  private heroBaseY = 178;
  private riderBaseY = 178;
  private petBaseX = 278;
  private petBaseY = 212;
  private monsterBaseX = 555;
  private monsterBaseY = 166;

  private isMountFlying = false;
  private isPetFlying = false;
  private isRiderActing = false;
  private isPetActing = false;
  private isMonsterActing = false;
  private isDefeatedMonster = false;

  private animElapsed = 0;
  private trailTimer = 0;
  private trauma = 0;
  private shakeTime = 0;

  private heroTexKey = '';
  private petTexKey = '';
  private mountTexKey = '';
  private monsterTexKey = '';
  private bgTexKey = '';

  constructor() {
    super('battle-scene');
  }

  init(data: BattleSceneInitData) {
    this.initData = data;
    this.trauma = 0;
    this.shakeTime = 0;
    this.animElapsed = 0;
    this.trailTimer = 0;
    this.isRiderActing = false;
    this.isPetActing = false;
    this.isMonsterActing = false;
    this.isDefeatedMonster = false;
    this.isMountFlying = isFlyingMount(data.equippedMountId);
    this.isPetFlying = isFlyingPet(data.activePet?.speciesId);
  }

  create() {
    const theme = ARENA_THEMES[this.initData.subject];
    const w = this.scale.width;
    const h = this.scale.height;

    // 1. 背景天空與星點
    const bg = this.add.graphics();
    bg.fillGradientStyle(theme.skyTop, theme.skyTop, theme.skyBottom, theme.skyBottom, 1);
    bg.fillRect(0, 0, w, h);

    this.add.circle(w * 0.52, 68, 42, 0xfef3c7, 0.16);
    this.add.circle(w * 0.52, 68, 24, 0xfef9c3, 0.45);

    for (let i = 0; i < 20; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(20, w - 20),
        Phaser.Math.Between(16, 135),
        Phaser.Math.FloatBetween(1, 2.3),
        0xffffff,
        Phaser.Math.FloatBetween(0.25, 0.85),
      );
      this.tweens.add({
        targets: star,
        alpha: 0.15,
        duration: Phaser.Math.Between(900, 2200),
        yoyo: true,
        repeat: -1,
      });
    }

    this.add.ellipse(w * 0.25, h - 20, 420, 140, theme.hillFar, 0.65);
    this.add.ellipse(w * 0.78, h - 18, 460, 155, theme.hillFar, 0.65);
    this.add.ellipse(w / 2, h + 12, w * 1.15, 130, theme.hillNear, 0.96);

    const bgKeyId = this.initData.bgAssetId || `bg-${this.initData.subject}`;
    const bgAssetUrl = getAssetUrl('backgrounds', bgKeyId);
    if (bgAssetUrl) {
      this.loadImageTexture(bgAssetUrl, `${bgKeyId}-${Date.now()}`, (key) => {
        this.bgTexKey = key;
        this.add.image(w / 2, h / 2, key).setDisplaySize(w, h).setDepth(2);
        const shade = this.add.graphics().setDepth(3);
        shade.fillGradientStyle(0x000000, 0x000000, 0x0f172a, 0x0f172a, 0.02, 0.02, 0.35, 0.35);
        shade.fillRect(0, h * 0.45, w, h * 0.55);
      });
    }

    // 地面魔法陣與動態陰影
    this.heroRing = this.add
      .ellipse(this.heroBaseX, this.heroBaseY + 62, 132, 28, theme.magicColor, 0.22)
      .setStrokeStyle(2.5, theme.magicColor, 0.85)
      .setDepth(5);
    this.riderShadow = this.add
      .ellipse(this.heroBaseX, this.heroBaseY + 62, this.isMountFlying ? 76 : 102, 18, 0x020617, this.isMountFlying ? 0.32 : 0.45)
      .setDepth(6);

    this.monsterRing = this.add
      .ellipse(this.monsterBaseX, this.monsterBaseY + 68, 142, 30, theme.spellColor, 0.22)
      .setStrokeStyle(2.5, theme.spellColor, 0.85)
      .setDepth(5);
    this.monsterShadow = this.add
      .ellipse(this.monsterBaseX, this.monsterBaseY + 68, 114, 20, 0x020617, 0.48)
      .setDepth(6);

    this.tweens.add({
      targets: [this.heroRing, this.monsterRing],
      scaleX: 1.07,
      alpha: 0.9,
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(this.monsterBaseX, 30, `✦ ${this.initData.monster.name} ✦`, {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fef3c7',
        backgroundColor: '#0f172acc',
        padding: { x: 12, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(24);

    // 2. 建立「主角＋坐騎」一體化容器（有坐騎時主角真正騎坐於背鞍上方；飛天坐騎升空翱翔）
    const hasMount = Boolean(this.initData.equippedMountId);
    this.riderBaseY = hasMount
      ? this.isMountFlying
        ? this.heroBaseY - 46
        : this.heroBaseY + 2
      : this.heroBaseY;

    this.riderContainer = this.add.container(this.heroBaseX, this.riderBaseY).setDepth(11);

    const isIllustratedHero =
      this.initData.avatar.renderMode !== 'custom_svg' &&
      Boolean(getHeroSpriteUrl(this.initData.equipment, this.initData.avatar.outfitId, undefined, Boolean(this.initData.isNovice)));
    const heroTexUrl = isIllustratedHero
      ? (getHeroSpriteUrl(this.initData.equipment, this.initData.avatar.outfitId, undefined, Boolean(this.initData.isNovice)) as string)
      : buildAvatarDataUrl(this.initData.avatar, this.initData.equipment);
    const heroCssFilter = isIllustratedHero
      ? getIllustratedHeroCssFilter(this.initData.avatar)
      : undefined;

    this.loadImageTexture(
      heroTexUrl,
      `hero-${Date.now()}`,
      (key) => {
        this.heroTexKey = key;
        if (!this.riderContainer) return;
        if (hasMount) {
          const saddle = MOUNT_SADDLE_OFFSETS[this.initData.equippedMountId ?? ''] ?? {
            x: -10,
            y: -12,
            heroW: 96,
            heroH: 106,
          };
          // 主角重心穩坐於背鞍中央，微前傾 4 度呈現自然騎乘姿態
          this.heroSprite = this.add
            .image(saddle.x, saddle.y, key)
            .setDisplaySize(saddle.heroW, saddle.heroH)
            .setAngle(4);
        } else {
          this.heroSprite = this.add.image(0, 0, key).setDisplaySize(144, 158);
        }
        this.riderContainer.add(this.heroSprite);
        this.riderContainer.bringToTop(this.heroSprite);
      },
      undefined,
      heroCssFilter,
    );

    if (this.initData.equippedMountId) {
      const mountUrl = getMountBattleTextureUrl(this.initData.equippedMountId);
      this.loadImageTexture(mountUrl, `mount-${this.initData.equippedMountId}-${Date.now()}`, (key) => {
        this.mountTexKey = key;
        if (!this.riderContainer) return;
        this.mountSprite = this.add.image(4, 20, key).setDisplaySize(142, 142);
        this.riderContainer.addAt(this.mountSprite, 0); // 坐騎在下層，主角穩坐背鞍上
      });
    }

    // 3. 載入寵物：會飛的寵物翱翔高空，陸地寵物留在地面
    if (this.initData.activePet) {
      this.petBaseX = this.isPetFlying ? this.heroBaseX + 92 : this.heroBaseX + 86;
      this.petBaseY = this.isPetFlying ? this.heroBaseY - 82 : this.heroBaseY + 34;

      this.petShadow = this.add
        .ellipse(
          this.petBaseX,
          this.heroBaseY + 64,
          this.isPetFlying ? 36 : 52,
          this.isPetFlying ? 9 : 12,
          0x020617,
          this.isPetFlying ? 0.28 : 0.42,
        )
        .setDepth(6);

      const petUrl = getPetBattleTextureUrl(this.initData.activePet);
      this.loadImageTexture(petUrl, `pet-${this.initData.activePet.speciesId}-${Date.now()}`, (key) => {
        this.petTexKey = key;
        this.petSprite = this.add
          .image(this.petBaseX, this.petBaseY, key)
          .setDisplaySize(this.isPetFlying ? 80 : 76, this.isPetFlying ? 80 : 76)
          .setDepth(this.isPetFlying ? 15 : 13);
      });
    }

    // 4. 載入大魔王
    const monsterAssetUrl = getAssetUrl('monsters', this.initData.monster.id);
    const isWideRaidBoss = this.initData.monster.id === 'raid_chaos_behemoth';
    const spawnMonster = (key: string) => {
      this.monsterTexKey = key;
      this.monsterSprite = this.add
        .image(this.monsterBaseX, this.monsterBaseY - 4, key)
        .setDisplaySize(isWideRaidBoss ? 256 : 192, isWideRaidBoss ? 156 : 192)
        .setDepth(10);
    };

    if (monsterAssetUrl) {
      this.loadImageTexture(
        monsterAssetUrl,
        `monster-${this.initData.monster.id}-${Date.now()}`,
        spawnMonster,
        () => {
          this.loadImageTexture(buildMonsterDataUrl(this.initData.subject), `monster-svg-${Date.now()}`, spawnMonster);
        },
      );
    } else {
      this.loadImageTexture(buildMonsterDataUrl(this.initData.subject), `monster-svg-${Date.now()}`, spawnMonster);
    }

    this.events.once('shutdown', () => {
      if (this.heroTexKey && this.textures.exists(this.heroTexKey)) this.textures.remove(this.heroTexKey);
      if (this.petTexKey && this.textures.exists(this.petTexKey)) this.textures.remove(this.petTexKey);
      if (this.mountTexKey && this.textures.exists(this.mountTexKey)) this.textures.remove(this.mountTexKey);
      if (this.monsterTexKey && this.textures.exists(this.monsterTexKey)) this.textures.remove(this.monsterTexKey);
      if (this.bgTexKey && this.textures.exists(this.bgTexKey)) this.textures.remove(this.bgTexKey);
    });
  }

  private loadImageTexture(
    srcUrl: string,
    key: string,
    onReady: (textureKey: string) => void,
    onError?: () => void,
    cssFilter?: string,
  ) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!this.scene || !this.scene.isActive()) return;
      if (this.textures.exists(key)) this.textures.remove(key);
      const filteredCanvas = cssFilter ? bakeFilteredImageCanvas(img, cssFilter) : null;
      if (filteredCanvas) {
        this.textures.addCanvas(key, filteredCanvas);
      } else {
        this.textures.addImage(key, img);
      }
      onReady(key);
    };
    img.onerror = () => {
      onError?.();
    };
    img.src = srcUrl;
  }

  update(_time: number, delta: number) {
    const dt = Math.min(0.05, delta / 1000);
    this.animElapsed += dt;
    this.trailTimer += dt;
    const t = this.animElapsed;

    // 1. 動態待機動畫（呼吸彈性、飛天 8 字巡航、地面步伐擺動、魔物威壓）
    if (this.riderContainer && !this.isRiderActing) {
      if (this.isMountFlying) {
        // 飛天坐騎：高空優雅滑翔＋微傾翼角＋動態縮放地面陰影
        const flyX = Math.sin(t * 1.45) * 10;
        const flyY = Math.sin(t * 2.5) * 12;
        this.riderContainer.x = this.heroBaseX + flyX;
        this.riderContainer.y = this.riderBaseY + flyY;
        this.riderContainer.angle = Math.cos(t * 1.45) * 4.5;
        this.riderContainer.setScale(1 + Math.sin(t * 3.2) * 0.02, 1 - Math.sin(t * 3.2) * 0.025);
        if (this.riderShadow) {
          this.riderShadow.x = this.riderContainer.x;
          const heightFactor = 1 - (flyY + 12) / 110;
          this.riderShadow.setScale(0.75 + heightFactor * 0.25, 0.75 + heightFactor * 0.25);
        }
      } else {
        // 陸地坐騎或徒步主角：自然呼吸擠壓伸展＋備戰重心搖擺（絕非單調上下跳）
        const breath = Math.sin(t * 3.1);
        const sway = Math.sin(t * 1.7);
        this.riderContainer.x = this.heroBaseX + sway * 4;
        this.riderContainer.y = this.riderBaseY + Math.abs(breath) * -2.5;
        this.riderContainer.angle = sway * 2.6;
        this.riderContainer.setScale(1 + breath * 0.025, 1 - breath * 0.028);
        if (this.riderShadow) {
          this.riderShadow.x = this.riderContainer.x;
        }
      }
    }

    if (this.petSprite && !this.isPetActing) {
      if (this.isPetFlying) {
        // 飛天寵物（鳳凰／貓頭鷹／雲龍）：高空 8 字形盤旋＋振翅彈性＋傾斜轉彎
        const fx = Math.sin(t * 2.1) * 20;
        const fy = Math.sin(t * 4.2) * 11;
        this.petSprite.x = this.petBaseX + fx;
        this.petSprite.y = this.petBaseY + fy;
        this.petSprite.angle = Math.cos(t * 2.1) * 9;
        const flap = Math.sin(t * 12) * 0.06;
        this.petSprite.setDisplaySize(80 * (1 + flap), 80 * (1 - flap));
        if (this.petShadow) {
          this.petShadow.x = this.petSprite.x;
          this.petShadow.setScale(0.75 + (1 - (fy + 11) / 90) * 0.25);
        }
      } else {
        // 陸地寵物：腳踏地面＋活潑小碎步左右移位與呼吸彈性
        const step = Math.sin(t * 2.4);
        const hop = Math.max(0, Math.sin(t * 5.2)) * 6;
        this.petSprite.x = this.petBaseX + step * 9;
        this.petSprite.y = this.petBaseY - hop;
        this.petSprite.angle = Math.cos(t * 2.4) * 5;
        const sq = hop > 1 ? 0.05 : Math.sin(t * 4) * 0.03;
        this.petSprite.setDisplaySize(76 * (1 - sq), 76 * (1 + sq));
        if (this.petShadow) {
          this.petShadow.x = this.petSprite.x;
          this.petShadow.setScale(1 - hop * 0.025);
        }
      }
    }

    if (this.monsterSprite && !this.isMonsterActing && !this.isDefeatedMonster) {
      // 大魔王威壓呼吸與前後蓄勢擺動
      const mb = Math.sin(t * 2.3);
      const lean = Math.sin(t * 1.3);
      this.monsterSprite.x = this.monsterBaseX + lean * 6;
      this.monsterSprite.y = this.monsterBaseY - 4 + Math.sin(t * 2.8) * 5;
      this.monsterSprite.angle = lean * -3;
      this.monsterSprite.setDisplaySize(192 * (1 + mb * 0.028), 192 * (1 - mb * 0.03));
      if (this.monsterShadow) {
        this.monsterShadow.x = this.monsterSprite.x;
      }
    }

    // 2. 飛行星光尾流與魔王暗霧粒子（每 0.22 秒生成一次）
    if (this.trailTimer >= 0.22) {
      this.trailTimer = 0;
      const theme = ARENA_THEMES[this.initData.subject];
      if (this.isPetFlying && this.petSprite && !this.isPetActing) {
        this.spawnAmbientParticle(this.petSprite.x - 14, this.petSprite.y + 8, 0xfef08a, -18, 6);
      }
      if (this.isMountFlying && this.riderContainer && !this.isRiderActing) {
        this.spawnAmbientParticle(this.riderContainer.x - 36, this.riderContainer.y + 18, theme.magicColor, -24, 4);
      }
      if (this.monsterSprite && !this.isDefeatedMonster) {
        this.spawnAmbientParticle(
          this.monsterSprite.x + Phaser.Math.Between(-45, 45),
          this.monsterSprite.y + 42,
          theme.spellColor,
          Phaser.Math.Between(-8, 8),
          -28,
        );
      }
    }

    // 3. 鏡頭震動（Trauma Screen Shake）
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - 1.9 * dt);
      this.shakeTime += dt * 40;
      const intensity = this.trauma * this.trauma;
      const offsetX = Math.sin(this.shakeTime * 1.7) * 14 * intensity;
      const offsetY = Math.sin(this.shakeTime * 2.3) * 9 * intensity;
      this.cameras.main.setScroll(offsetX, offsetY);
      if (this.trauma === 0) {
        this.cameras.main.setScroll(0, 0);
      }
    }
  }

  public triggerCue(cue: BattleVisualCue) {
    if (!this.scene.isActive()) return;
    const theme = ARENA_THEMES[this.initData.subject];

    if ((cue.type === 'hero_attack' || cue.type === 'hero_crit') && this.riderContainer && this.monsterSprite) {
      const isCrit = cue.type === 'hero_crit';
      this.isRiderActing = true;
      const startX = this.heroBaseX;
      const startY = this.riderBaseY;
      const strikeX = this.monsterBaseX - 118;
      const strikeY = this.isMountFlying ? this.monsterBaseY - 26 : this.riderBaseY;

      // 階段 1：蓄力後拉（Anticipation）
      this.spawnChargeRing(startX, startY, isCrit ? 0xfde047 : theme.magicColor);
      this.tweens.add({
        targets: this.riderContainer,
        x: startX - 28,
        y: this.isMountFlying ? startY - 14 : startY,
        angle: -11,
        scaleX: 0.92,
        scaleY: 1.08,
        duration: 120,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (!this.riderContainer) return;
          // 階段 2：高速衝刺／空中俯衝（附帶殘影）
          this.spawnDashAfterimage(this.riderContainer.x, this.riderContainer.y, isCrit ? 0xfde047 : theme.magicColor);
          this.time.delayedCall(65, () => {
            if (this.riderContainer) {
              this.spawnDashAfterimage(this.riderContainer.x, this.riderContainer.y, isCrit ? 0xfde047 : theme.magicColor);
            }
          });

          this.tweens.add({
            targets: this.riderContainer,
            x: strikeX,
            y: strikeY,
            angle: 12,
            scaleX: 1.12,
            scaleY: 0.92,
            duration: 170,
            ease: 'Cubic.easeIn',
            onComplete: () => {
              // 階段 3：命中斬擊光弧＋震動＋怪物擊退
              this.spawnSlashArc(this.monsterBaseX - 10, this.monsterBaseY, isCrit ? 0xfde047 : theme.magicColor, isCrit);
              this.trauma = Math.min(1, this.trauma + (isCrit ? 0.95 : 0.55));
              if (isCrit) {
                this.cameras.main.flash(180, 255, 245, 180);
                this.tweens.add({
                  targets: this.cameras.main,
                  zoom: 1.055,
                  duration: 110,
                  yoyo: true,
                  ease: 'Quad.easeOut',
                });
              }

              if (this.monsterSprite) {
                this.isMonsterActing = true;
                this.monsterSprite.setTintFill(0xffffff);
                this.time.delayedCall(100, () => this.monsterSprite?.clearTint());
                this.tweens.add({
                  targets: this.monsterSprite,
                  x: this.monsterBaseX + (isCrit ? 34 : 22),
                  angle: isCrit ? 16 : 10,
                  duration: 100,
                  ease: 'Quad.easeOut',
                  yoyo: true,
                  onComplete: () => {
                    if (this.monsterSprite) this.monsterSprite.angle = 0;
                    this.isMonsterActing = false;
                  },
                });
              }

              this.spawnShockwave(this.monsterBaseX, this.monsterBaseY, isCrit ? 0xfde047 : theme.magicColor);
              this.spawnBurst(this.monsterBaseX, this.monsterBaseY, isCrit ? 0xfde047 : theme.magicColor, isCrit ? 30 : 16);
              this.spawnFloatingText(
                this.monsterBaseX,
                this.monsterBaseY - 72,
                isCrit ? `⚡ 必殺爆擊 -${cue.damage ?? 0}!` : `-${cue.damage ?? 0}`,
                isCrit ? '#fde047' : '#38bdf8',
                isCrit ? '26px' : '22px',
              );

              // 階段 4：俐落回跳歸位
              this.time.delayedCall(75, () => {
                if (!this.riderContainer) return;
                this.tweens.add({
                  targets: this.riderContainer,
                  x: startX,
                  y: startY,
                  angle: 0,
                  scaleX: 1,
                  scaleY: 1,
                  duration: 240,
                  ease: 'Back.easeOut',
                  onComplete: () => {
                    this.isRiderActing = false;
                  },
                });
              });
            },
          });
        },
      });

      // 寵物同步協同出招（飛天寵物高空俯衝發射光彈；陸地寵物奔跑飛撲！）
      if (this.petSprite) {
        this.isPetActing = true;
        const pStartX = this.petBaseX;
        const pStartY = this.petBaseY;
        if (this.isPetFlying) {
          this.tweens.add({
            targets: this.petSprite,
            x: this.monsterBaseX - 75,
            y: this.monsterBaseY - 58,
            angle: 22,
            duration: 190,
            ease: 'Cubic.easeIn',
            onComplete: () => {
              const petBeam = this.add
                .circle(this.monsterBaseX - 65, this.monsterBaseY - 45, 9, 0xfde047)
                .setStrokeStyle(2.5, 0xffffff)
                .setDepth(18);
              this.tweens.add({
                targets: petBeam,
                x: this.monsterBaseX,
                y: this.monsterBaseY,
                scale: 1.5,
                duration: 110,
                onComplete: () => petBeam.destroy(),
              });
              this.tweens.add({
                targets: this.petSprite,
                x: pStartX,
                y: pStartY,
                angle: -12,
                duration: 280,
                ease: 'Sine.easeOut',
                onComplete: () => {
                  if (this.petSprite) this.petSprite.angle = 0;
                  this.isPetActing = false;
                },
              });
            },
          });
        } else {
          this.tweens.add({
            targets: this.petSprite,
            x: this.monsterBaseX - 88,
            y: this.monsterBaseY + 12,
            angle: 14,
            duration: 180,
            ease: 'Quad.easeIn',
            onComplete: () => {
              this.spawnBurst(this.monsterBaseX - 30, this.monsterBaseY + 18, 0xfde047, 8);
              this.tweens.add({
                targets: this.petSprite,
                x: pStartX,
                y: pStartY,
                angle: 0,
                duration: 240,
                ease: 'Back.easeOut',
                onComplete: () => {
                  this.isPetActing = false;
                },
              });
            },
          });
        }
      }
    } else if (cue.type === 'monster_attack' && this.monsterSprite && this.riderContainer) {
      this.isMonsterActing = true;
      // 階段 1：魔物蓄力震懾
      this.spawnChargeRing(this.monsterBaseX, this.monsterBaseY, 0xef4444);
      this.tweens.add({
        targets: this.monsterSprite,
        x: this.monsterBaseX + 26,
        angle: 10,
        duration: 130,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (!this.monsterSprite) return;
          // 階段 2：猛衝撲擊＋遺忘之霧暗紫衝擊
          this.tweens.add({
            targets: this.monsterSprite,
            x: this.heroBaseX + 120,
            angle: -10,
            duration: 170,
            ease: 'Cubic.easeIn',
            onComplete: () => {
              this.trauma = Math.min(1, this.trauma + 0.65);
              this.cameras.main.flash(140, 244, 63, 94);
              this.spawnSlashArc(this.heroBaseX + 10, this.riderBaseY, 0xf43f5e, false);
              this.spawnBurst(this.heroBaseX, this.riderBaseY, 0xf43f5e, 16);
              this.spawnFloatingText(this.heroBaseX, this.riderBaseY - 72, `-${cue.damage ?? 0}`, '#fb7185', '22px');

              // 主角／坐騎受擊後仰反震
              if (this.riderContainer) {
                this.isRiderActing = true;
                this.heroSprite?.setTintFill(0xfda4af);
                this.mountSprite?.setTintFill(0xfda4af);
                this.time.delayedCall(110, () => {
                  this.heroSprite?.clearTint();
                  this.mountSprite?.clearTint();
                });
                this.tweens.add({
                  targets: this.riderContainer,
                  x: this.heroBaseX - 24,
                  angle: -10,
                  duration: 110,
                  ease: 'Quad.easeOut',
                  yoyo: true,
                  onComplete: () => {
                    if (this.riderContainer) this.riderContainer.angle = 0;
                    this.isRiderActing = false;
                  },
                });
              }

              // 階段 3：魔物退回原位
              this.tweens.add({
                targets: this.monsterSprite,
                x: this.monsterBaseX,
                angle: 0,
                duration: 240,
                ease: 'Back.easeOut',
                onComplete: () => {
                  this.isMonsterActing = false;
                },
              });
            },
          });
        },
      });
    } else if (cue.type === 'victory' && this.monsterSprite) {
      this.isDefeatedMonster = true;
      this.spawnShockwave(this.monsterBaseX, this.monsterBaseY, 0xfde047);
      this.spawnBurst(this.monsterBaseX, this.monsterBaseY, 0xfbbf24, 36);
      this.tweens.add({
        targets: this.monsterSprite,
        alpha: 0,
        scaleX: 0.15,
        scaleY: 0.15,
        angle: 35,
        duration: 540,
        ease: 'Back.easeIn',
      });
      if (this.riderContainer) {
        this.isRiderActing = true;
        this.tweens.add({
          targets: this.riderContainer,
          y: this.riderBaseY - 26,
          duration: 220,
          yoyo: true,
          repeat: 2,
          ease: 'Sine.easeOut',
          onComplete: () => {
            this.isRiderActing = false;
          },
        });
      }
    }
  }

  private spawnAmbientParticle(x: number, y: number, color: number, vx: number, vy: number) {
    const p = this.add.circle(x, y, Phaser.Math.FloatBetween(2, 4), color, 0.7).setDepth(9);
    this.tweens.add({
      targets: p,
      x: x + vx,
      y: y + vy,
      alpha: 0,
      scale: 0.2,
      duration: 520,
      ease: 'Quad.easeOut',
      onComplete: () => p.destroy(),
    });
  }

  private spawnChargeRing(x: number, y: number, color: number) {
    const ring = this.add.circle(x, y, 52, color, 0.14).setStrokeStyle(3, color, 0.9).setDepth(16);
    this.tweens.add({
      targets: ring,
      scale: 0.35,
      alpha: 0,
      duration: 150,
      ease: 'Quad.easeIn',
      onComplete: () => ring.destroy(),
    });
  }

  private spawnDashAfterimage(x: number, y: number, color: number) {
    const streak = this.add.ellipse(x, y, 72, 22, color, 0.35).setDepth(9);
    this.tweens.add({
      targets: streak,
      scaleX: 1.8,
      alpha: 0,
      duration: 220,
      ease: 'Quad.easeOut',
      onComplete: () => streak.destroy(),
    });
  }

  private spawnSlashArc(x: number, y: number, color: number, doubleSlash: boolean) {
    const drawArc = (rot: number, delay: number) => {
      this.time.delayedCall(delay, () => {
        if (!this.scene || !this.scene.isActive()) return;
        const g = this.add.graphics({ x, y }).setDepth(20);
        g.lineStyle(doubleSlash ? 8 : 5, color, 0.95);
        g.beginPath();
        g.arc(0, 0, 56, Phaser.Math.DegToRad(-65), Phaser.Math.DegToRad(65), false);
        g.strokePath();
        g.lineStyle(3, 0xffffff, 0.9);
        g.beginPath();
        g.arc(0, 0, 52, Phaser.Math.DegToRad(-55), Phaser.Math.DegToRad(55), false);
        g.strokePath();
        g.setRotation(rot);
        g.setScale(0.5);
        this.tweens.add({
          targets: g,
          scaleX: 1.45,
          scaleY: 1.45,
          alpha: 0,
          duration: 240,
          ease: 'Cubic.easeOut',
          onComplete: () => g.destroy(),
        });
      });
    };
    drawArc(-0.35, 0);
    if (doubleSlash) drawArc(0.45, 70);
  }

  private spawnShockwave(x: number, y: number, color: number) {
    const ring = this.add.circle(x, y, 16, color, 0).setStrokeStyle(4, color, 0.95).setDepth(19);
    this.tweens.add({
      targets: ring,
      scale: 4.2,
      alpha: 0,
      duration: 360,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private spawnBurst(x: number, y: number, color: number, count: number) {
    for (let i = 0; i < count; i++) {
      const dot = this.add.circle(x, y, Phaser.Math.Between(3, 6), color).setDepth(19);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(36, 100);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.15,
        duration: Phaser.Math.Between(320, 580),
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, fontSize: string) {
    const label = this.add
      .text(x, y, text, {
        fontSize,
        fontStyle: 'bold',
        color,
        stroke: '#0f172a',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(25);

    this.tweens.add({
      targets: label,
      y: y - 54,
      alpha: 0,
      duration: 920,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }
}
