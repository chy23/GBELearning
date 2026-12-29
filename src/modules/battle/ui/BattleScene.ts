import Phaser from 'phaser';
import type { AvatarConfig, Subject } from '@core/types';
import type { BattleVisualCue, MonsterProfile } from '../types';

export interface BattleSceneInitData {
  subject: Subject;
  avatar: AvatarConfig;
  monster: MonsterProfile;
}

const ARENA_BG: Record<Subject, { top: number; ground: number }> = {
  mandarin: { top: 0xfff1f2, ground: 0xfecdd3 },
  math: { top: 0xeff6ff, ground: 0xbfdbfe },
  social: { top: 0xecfdf5, ground: 0xa7f3d0 },
};

function hexToNumber(hex: string, fallback: number): number {
  const cleaned = hex.replace('#', '');
  const parsed = Number.parseInt(cleaned, 16);
  return Number.isNaN(parsed) ? fallback : parsed;
}

/**
 * Phaser 3 回合制戰鬥視覺場景（遵守 phaser-core & game-feel 規範）：
 * - 純視覺呈現，不持有任何遊戲規則狀態
 * - 具備 trauma-based 相機震動、受擊擠壓回彈（squash & stretch）、飄字傷害與粒子爆發
 */
export class BattleScene extends Phaser.Scene {
  private initData!: BattleSceneInitData;
  private heroContainer!: Phaser.GameObjects.Container;
  private monsterContainer!: Phaser.GameObjects.Container;
  private heroBaseX = 180;
  private heroBaseY = 175;
  private monsterBaseX = 540;
  private monsterBaseY = 170;
  private trauma = 0;
  private shakeTime = 0;

  constructor() {
    super('battle-scene');
  }

  init(data: BattleSceneInitData) {
    this.initData = data;
    this.trauma = 0;
    this.shakeTime = 0;
  }

  create() {
    const palette = ARENA_BG[this.initData.subject];
    const w = this.scale.width;
    const h = this.scale.height;

    // 背景天空與草地舞台
    this.add.rectangle(w / 2, h / 2, w, h, palette.top);
    this.add.ellipse(w / 2, h - 22, w * 1.15, 110, palette.ground);
    this.add.ellipse(this.heroBaseX, this.heroBaseY + 46, 90, 20, 0x0f172a, 0.14);
    this.add.ellipse(this.monsterBaseX, this.monsterBaseY + 50, 110, 24, 0x0f172a, 0.16);

    // 繪製主角（依 AvatarConfig 配色）
    this.heroContainer = this.buildHeroSprite(this.initData.avatar);
    this.heroContainer.setPosition(this.heroBaseX, this.heroBaseY);

    // 繪製領域怪物
    this.monsterContainer = this.buildMonsterSprite(this.initData.monster);
    this.monsterContainer.setPosition(this.monsterBaseX, this.monsterBaseY);

    // 待命呼吸浮動動畫
    this.tweens.add({
      targets: this.heroContainer,
      y: this.heroBaseY - 6,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.tweens.add({
      targets: this.monsterContainer,
      y: this.monsterBaseY - 8,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  update(_time: number, delta: number) {
    if (this.trauma <= 0) return;
    const dt = delta / 1000;
    this.trauma = Math.max(0, this.trauma - 1.8 * dt);
    this.shakeTime += dt * 36;
    const intensity = this.trauma * this.trauma;
    const offsetX = Math.sin(this.shakeTime * 1.7) * 10 * intensity;
    const offsetY = Math.sin(this.shakeTime * 2.3) * 7 * intensity;
    this.cameras.main.setScroll(offsetX, offsetY);
    if (this.trauma === 0) {
      this.cameras.main.setScroll(0, 0);
    }
  }

  public triggerCue(cue: BattleVisualCue) {
    if (!this.scene.isActive()) return;

    if (cue.type === 'hero_attack' || cue.type === 'hero_crit') {
      const isCrit = cue.type === 'hero_crit';
      this.tweens.add({
        targets: this.heroContainer,
        x: this.heroBaseX + 120,
        duration: 140,
        ease: 'Quad.easeOut',
        yoyo: true,
        onYoyo: () => {
          this.trauma = Math.min(1, this.trauma + (isCrit ? 0.85 : 0.45));
          this.popSquash(this.monsterContainer, 1.25, 0.78);
          this.spawnBurst(this.monsterBaseX, this.monsterBaseY, isCrit ? 0xf59e0b : 0x38bdf8, isCrit ? 18 : 10);
          this.spawnFloatingText(
            this.monsterBaseX,
            this.monsterBaseY - 52,
            isCrit ? `必殺爆擊 -${cue.damage ?? 0}!` : `-${cue.damage ?? 0}`,
            isCrit ? '#d97706' : '#0284c7',
            isCrit ? '24px' : '20px',
          );
        },
      });
    } else if (cue.type === 'monster_attack') {
      this.tweens.add({
        targets: this.monsterContainer,
        x: this.monsterBaseX - 120,
        duration: 150,
        ease: 'Quad.easeOut',
        yoyo: true,
        onYoyo: () => {
          this.trauma = Math.min(1, this.trauma + 0.55);
          this.popSquash(this.heroContainer, 0.8, 1.2);
          this.spawnBurst(this.heroBaseX, this.heroBaseY, 0xf43f5e, 10);
          this.spawnFloatingText(
            this.heroBaseX,
            this.heroBaseY - 52,
            `-${cue.damage ?? 0}`,
            '#e11d48',
            '20px',
          );
        },
      });
    } else if (cue.type === 'victory') {
      this.spawnBurst(this.monsterBaseX, this.monsterBaseY, 0xfbbf24, 24);
      this.tweens.add({
        targets: this.monsterContainer,
        alpha: 0.15,
        scaleX: 0.5,
        scaleY: 0.5,
        duration: 450,
        ease: 'Back.easeIn',
      });
    }
  }

  private popSquash(target: Phaser.GameObjects.Container, sx: number, sy: number) {
    target.setScale(sx, sy);
    this.tweens.add({
      targets: target,
      scaleX: 1,
      scaleY: 1,
      duration: 220,
      ease: 'Back.easeOut',
    });
  }

  private spawnBurst(x: number, y: number, color: number, count: number) {
    for (let i = 0; i < count; i++) {
      const dot = this.add.circle(x, y, Phaser.Math.Between(3, 6), color);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(28, 72);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(300, 520),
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
        stroke: '#ffffff',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: label,
      y: y - 44,
      alpha: 0,
      duration: 800,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private buildHeroSprite(avatar: AvatarConfig): Phaser.GameObjects.Container {
    const skin = hexToNumber(avatar.skinColor, 0xfde2c4);
    const hair = hexToNumber(avatar.hairColor, 0x3b2f2f);
    const outfit = hexToNumber(avatar.outfitPrimaryColor, 0x38bdf8);
    const accent = hexToNumber(avatar.outfitSecondaryColor, 0xfbbf24);

    const body = this.add.rectangle(0, 18, 42, 40, outfit).setStrokeStyle(2, 0x1e293b);
    const scarf = this.add.rectangle(0, 2, 44, 10, accent);
    const head = this.add.circle(0, -22, 24, skin).setStrokeStyle(2, 0x1e293b);
    const hairTop = this.add.ellipse(0, -34, 48, 22, hair);
    const eyeL = this.add.circle(-8, -22, 3.2, 0x1e293b);
    const eyeR = this.add.circle(8, -22, 3.2, 0x1e293b);
    const wand = this.add.rectangle(28, 8, 8, 42, 0x92400e).setAngle(18);
    const gem = this.add.circle(34, -12, 7, accent).setStrokeStyle(2, 0xffffff);

    return this.add.container(0, 0, [wand, gem, body, scarf, head, hairTop, eyeL, eyeR]);
  }

  private buildMonsterSprite(monster: MonsterProfile): Phaser.GameObjects.Container {
    const body = this.add.ellipse(0, 6, 86, 78, monster.primaryColor).setStrokeStyle(3, 0x1e293b);
    const belly = this.add.ellipse(0, 16, 52, 40, monster.accentColor);
    const hornL = this.add.triangle(-24, -36, 0, 18, 10, 0, 20, 18, 0xfef08a).setStrokeStyle(2, 0x1e293b);
    const hornR = this.add.triangle(24, -36, 0, 18, 10, 0, 20, 18, 0xfef08a).setStrokeStyle(2, 0x1e293b);
    const eyeL = this.add.circle(-16, -6, 6, 0xffffff).setStrokeStyle(2, 0x1e293b);
    const eyeR = this.add.circle(16, -6, 6, 0xffffff).setStrokeStyle(2, 0x1e293b);
    const pupilL = this.add.circle(-18, -6, 2.8, 0x0f172a);
    const pupilR = this.add.circle(14, -6, 2.8, 0x0f172a);
    const nameTag = this.add
      .text(0, -64, monster.name, {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#334155',
        backgroundColor: '#ffffffcc',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5);

    return this.add.container(0, 0, [hornL, hornR, body, belly, eyeL, eyeR, pupilL, pupilR, nameTag]);
  }
}
