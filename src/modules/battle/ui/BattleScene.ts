import Phaser from 'phaser';
import type { AvatarConfig, BattleMode, EquipmentSlots, PetState } from '@core/types';
import { getAssetUrl, getHeroSpriteUrl } from '@data/assets/assetManifest';
import { buildAvatarDataUrl } from '@modules/avatar';
import { getPetBattleTextureUrl } from '@modules/pet';
import { getMountBattleTextureUrl } from '@modules/mount';
import type { BattleVisualCue, MonsterProfile } from '../types';
import { buildMonsterDataUrl } from './MonsterSvg';

export interface BattleSceneInitData {
  subject: BattleMode;
  avatar: AvatarConfig;
  equipment: EquipmentSlots;
  monster: MonsterProfile;
  activePet?: PetState | null;
  equippedMountId?: string | null;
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
 * 升級版 Phaser 3 史詩回合制戰鬥舞台：
 * - 將玩家在捏臉工作室設計的 SVG 紙娃娃與全新設計的奇幻怪物轉為高清貼圖上場
 * - 具備多層奇幻背景、腳下旋轉魔法陣、元素魔法光束、3 連擊必殺鏡頭震動與暗幕閃光
 */
export class BattleScene extends Phaser.Scene {
  private initData!: BattleSceneInitData;
  private heroSprite?: Phaser.GameObjects.Image;
  private petSprite?: Phaser.GameObjects.Image;
  private mountSprite?: Phaser.GameObjects.Image;
  private monsterSprite?: Phaser.GameObjects.Image;
  private heroRing?: Phaser.GameObjects.Ellipse;
  private monsterRing?: Phaser.GameObjects.Ellipse;
  private heroBaseX = 195;
  private heroBaseY = 172;
  private monsterBaseX = 550;
  private monsterBaseY = 166;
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
  }

  create() {
    const theme = ARENA_THEMES[this.initData.subject];
    const w = this.scale.width;
    const h = this.scale.height;

    // 1. 多層奇幻漸層天空與星月背景
    const bg = this.add.graphics();
    bg.fillGradientStyle(theme.skyTop, theme.skyTop, theme.skyBottom, theme.skyBottom, 1);
    bg.fillRect(0, 0, w, h);

    // 發光星月
    this.add.circle(w * 0.52, 68, 42, 0xfef3c7, 0.16);
    this.add.circle(w * 0.52, 68, 24, 0xfef9c3, 0.45);

    // 閃爍背景星點
    for (let i = 0; i < 24; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(20, w - 20),
        Phaser.Math.Between(16, 135),
        Phaser.Math.FloatBetween(1, 2.4),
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

    // 遠山與戰鬥平台（作為精繪背景載入前的優雅降級底圖）
    this.add.ellipse(w * 0.25, h - 20, 420, 140, theme.hillFar, 0.65);
    this.add.ellipse(w * 0.78, h - 18, 460, 155, theme.hillFar, 0.65);
    this.add.ellipse(w / 2, h + 12, w * 1.15, 130, theme.hillNear, 0.96);

    // 1b. 若 AssetManifest 有登記精繪背景圖，覆蓋為高畫質戰鬥舞台背景
    const bgAssetUrl = getAssetUrl('backgrounds', `bg-${this.initData.subject}`);
    if (bgAssetUrl) {
      this.loadImageTexture(bgAssetUrl, `bg-${this.initData.subject}-${Date.now()}`, (key) => {
        this.bgTexKey = key;
        const bgImg = this.add.image(w / 2, h / 2, key).setDisplaySize(w, h).setDepth(2);
        // 底部微暗漸層讓角色腳下魔法陣與立繪更立體突出
        const shade = this.add.graphics().setDepth(3);
        shade.fillGradientStyle(0x000000, 0x000000, 0x0f172a, 0x0f172a, 0.02, 0.02, 0.35, 0.35);
        shade.fillRect(0, h * 0.45, w, h * 0.55);
        void bgImg;
      });
    }

    // 腳下發光魔法陣
    this.heroRing = this.add
      .ellipse(this.heroBaseX, this.heroBaseY + 62, 124, 28, theme.magicColor, 0.22)
      .setStrokeStyle(2.5, theme.magicColor, 0.85)
      .setDepth(5);
    this.monsterRing = this.add
      .ellipse(this.monsterBaseX, this.monsterBaseY + 68, 138, 30, theme.spellColor, 0.22)
      .setStrokeStyle(2.5, theme.spellColor, 0.85)
      .setDepth(5);

    this.tweens.add({
      targets: [this.heroRing, this.monsterRing],
      scaleX: 1.07,
      alpha: 0.9,
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // 怪物頭上名稱光牌
    this.add
      .text(this.monsterBaseX, 32, `✦ ${this.initData.monster.name} ✦`, {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fef3c7',
        backgroundColor: '#0f172acc',
        padding: { x: 12, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(20);

    // 2. 載入高解析主角、坐騎、寵物與怪物貼圖（優先採用 AssetManifest 精繪 PNG，失敗自動退回 SVG）
    const heroTexUrl =
      this.initData.avatar.renderMode === 'custom_svg'
        ? buildAvatarDataUrl(this.initData.avatar, this.initData.equipment)
        : getHeroSpriteUrl(this.initData.equipment, this.initData.avatar.outfitId) ??
          buildAvatarDataUrl(this.initData.avatar, this.initData.equipment);

    this.loadImageTexture(
      heroTexUrl,
      `hero-${Date.now()}`,
      (key) => {
        this.heroTexKey = key;
        this.heroSprite = this.add.image(this.heroBaseX, this.heroBaseY, key).setDisplaySize(144, 158).setDepth(10);
        this.tweens.add({
          targets: this.heroSprite,
          y: this.heroBaseY - 7,
          duration: 950,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      },
    );

    if (this.initData.equippedMountId) {
      const mountUrl = getMountBattleTextureUrl(this.initData.equippedMountId);
      this.loadImageTexture(mountUrl, `mount-${this.initData.equippedMountId}-${Date.now()}`, (key) => {
        this.mountTexKey = key;
        const mx = this.heroBaseX - 78;
        const my = this.heroBaseY + 20;
        this.mountSprite = this.add.image(mx, my, key).setDisplaySize(118, 118).setDepth(8);
        this.tweens.add({
          targets: this.mountSprite,
          y: my - 5,
          duration: 1100,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      });
    }

    if (this.initData.activePet) {
      const petUrl = getPetBattleTextureUrl(this.initData.activePet);
      this.loadImageTexture(petUrl, `pet-${this.initData.activePet.speciesId}-${Date.now()}`, (key) => {
        this.petTexKey = key;
        const px = this.heroBaseX + 76;
        const py = this.heroBaseY + 34;
        this.petSprite = this.add.image(px, py, key).setDisplaySize(76, 76).setDepth(12);
        this.tweens.add({
          targets: this.petSprite,
          y: py - 9,
          duration: 780,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      });
    }

    const monsterAssetUrl = getAssetUrl('monsters', this.initData.monster.id);
    const spawnMonster = (key: string) => {
      this.monsterTexKey = key;
      this.monsterSprite = this.add
        .image(this.monsterBaseX, this.monsterBaseY - 4, key)
        .setDisplaySize(190, 190)
        .setDepth(10);
      this.tweens.add({
        targets: this.monsterSprite,
        y: this.monsterBaseY - 13,
        duration: 1150,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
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
  ) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!this.scene || !this.scene.isActive()) return;
      if (this.textures.exists(key)) this.textures.remove(key);
      this.textures.addImage(key, img);
      onReady(key);
    };
    img.onerror = () => {
      onError?.();
    };
    img.src = srcUrl;
  }

  update(_time: number, delta: number) {
    if (this.trauma <= 0) return;
    const dt = delta / 1000;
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

  public triggerCue(cue: BattleVisualCue) {
    if (!this.scene.isActive()) return;
    const theme = ARENA_THEMES[this.initData.subject];

    if ((cue.type === 'hero_attack' || cue.type === 'hero_crit') && this.heroSprite && this.monsterSprite) {
      const isCrit = cue.type === 'hero_crit';

      // 主角、坐騎與寵物聯手前衝施法
      this.tweens.add({
        targets: this.heroSprite,
        x: this.heroBaseX + 52,
        duration: 120,
        ease: 'Quad.easeOut',
        yoyo: true,
      });
      if (this.mountSprite) {
        this.tweens.add({
          targets: this.mountSprite,
          x: this.heroBaseX - 42,
          duration: 130,
          ease: 'Quad.easeOut',
          yoyo: true,
        });
      }
      if (this.petSprite) {
        const petOriginX = this.heroBaseX + 76;
        this.tweens.add({
          targets: this.petSprite,
          x: petOriginX + 54,
          duration: 110,
          ease: 'Quad.easeOut',
          yoyo: true,
        });
        // 寵物同時射出一顆星光助戰飛彈！
        const petOrb = this.add
          .circle(petOriginX + 20, this.heroBaseY + 26, 7, 0xfde047)
          .setStrokeStyle(2, 0xffffff)
          .setDepth(16);
        this.tweens.add({
          targets: petOrb,
          x: this.monsterBaseX - 8,
          y: this.monsterBaseY + 12,
          duration: 190,
          ease: 'Cubic.easeIn',
          onComplete: () => petOrb.destroy(),
        });
      }

      // 發射元素魔法彈道
      const orb = this.add
        .circle(this.heroBaseX + 50, this.heroBaseY - 10, isCrit ? 18 : 11, isCrit ? 0xfde047 : theme.magicColor)
        .setDepth(16);
      orb.setStrokeStyle(3, 0xffffff);

      this.tweens.add({
        targets: orb,
        x: this.monsterBaseX,
        y: this.monsterBaseY - 8,
        scale: isCrit ? 1.6 : 1.2,
        duration: 210,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          orb.destroy();
          this.trauma = Math.min(1, this.trauma + (isCrit ? 0.95 : 0.5));

          if (isCrit) {
            this.cameras.main.flash(180, 255, 245, 180);
            this.tweens.add({
              targets: this.cameras.main,
              zoom: 1.05,
              duration: 110,
              yoyo: true,
              ease: 'Quad.easeOut',
            });
          }

          if (this.monsterSprite) {
            this.monsterSprite.setTintFill(0xffffff);
            this.time.delayedCall(90, () => this.monsterSprite?.clearTint());
            this.popSquash(this.monsterSprite, 1.28, 0.76);
          }

          this.spawnShockwave(this.monsterBaseX, this.monsterBaseY, isCrit ? 0xfde047 : theme.magicColor);
          this.spawnBurst(this.monsterBaseX, this.monsterBaseY, isCrit ? 0xfde047 : theme.magicColor, isCrit ? 28 : 14);
          this.spawnFloatingText(
            this.monsterBaseX,
            this.monsterBaseY - 68,
            isCrit ? `⚡ 必殺爆擊 -${cue.damage ?? 0}!` : `-${cue.damage ?? 0}`,
            isCrit ? '#fde047' : '#38bdf8',
            isCrit ? '26px' : '22px',
          );
        },
      });
    } else if (cue.type === 'monster_attack' && this.monsterSprite && this.heroSprite) {
      this.tweens.add({
        targets: this.monsterSprite,
        x: this.monsterBaseX - 78,
        duration: 160,
        ease: 'Quad.easeOut',
        yoyo: true,
        onYoyo: () => {
          this.trauma = Math.min(1, this.trauma + 0.65);
          this.cameras.main.flash(140, 244, 63, 94);
          if (this.heroSprite) {
            this.heroSprite.setTintFill(0xfda4af);
            this.time.delayedCall(100, () => this.heroSprite?.clearTint());
            this.popSquash(this.heroSprite, 0.78, 1.24);
          }
          this.spawnBurst(this.heroBaseX, this.heroBaseY, 0xf43f5e, 14);
          this.spawnFloatingText(
            this.heroBaseX,
            this.heroBaseY - 68,
            `-${cue.damage ?? 0}`,
            '#fb7185',
            '22px',
          );
        },
      });
    } else if (cue.type === 'victory' && this.monsterSprite) {
      this.spawnShockwave(this.monsterBaseX, this.monsterBaseY, 0xfde047);
      this.spawnBurst(this.monsterBaseX, this.monsterBaseY, 0xfbbf24, 34);
      this.tweens.add({
        targets: this.monsterSprite,
        alpha: 0,
        scaleX: 0.2,
        scaleY: 0.2,
        angle: 25,
        duration: 520,
        ease: 'Back.easeIn',
      });
    }
  }

  private popSquash(target: Phaser.GameObjects.Image, sx: number, sy: number) {
    const baseScaleX = target.scaleX;
    const baseScaleY = target.scaleY;
    target.setScale(baseScaleX * sx, baseScaleY * sy);
    this.tweens.add({
      targets: target,
      scaleX: baseScaleX,
      scaleY: baseScaleY,
      duration: 240,
      ease: 'Back.easeOut',
    });
  }

  private spawnShockwave(x: number, y: number, color: number) {
    const ring = this.add.circle(x, y, 16, color, 0).setStrokeStyle(4, color, 0.95);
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
      const dot = this.add.circle(x, y, Phaser.Math.Between(3, 6), color);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(36, 96);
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
      .setOrigin(0.5);

    this.tweens.add({
      targets: label,
      y: y - 52,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }
}
