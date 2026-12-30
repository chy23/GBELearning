import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import type { AvatarConfig, BattleMode, EquipmentSlots, PetState } from '@core/types';
import type { BattleVisualCue, MonsterProfile } from '../types';
import { BattleScene } from './BattleScene';

interface BattlePhaserCanvasProps {
  subject: BattleMode;
  avatar: AvatarConfig;
  equipment: EquipmentSlots;
  monster: MonsterProfile;
  activePet?: PetState | null;
  equippedMountId?: string | null;
  bgAssetId?: string;
  isNovice?: boolean;
  cue: BattleVisualCue | null;
}

export function BattlePhaserCanvas({
  subject,
  avatar,
  equipment,
  monster,
  activePet,
  equippedMountId,
  bgAssetId,
  isNovice = false,
  cue,
}: BattlePhaserCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<BattleScene | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const battleScene = new BattleScene();
    sceneRef.current = battleScene;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: 720,
      height: 270,
      transparent: false,
      backgroundColor: '#0f172a',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        expandParent: false,
      },
      scene: [battleScene],
    });

    game.scene.start('battle-scene', {
      subject,
      avatar,
      equipment,
      monster,
      activePet: activePet ?? null,
      equippedMountId: equippedMountId ?? null,
      bgAssetId,
      isNovice,
    });

    return () => {
      sceneRef.current = null;
      game.destroy(true);
    };
  }, [subject, avatar, equipment, monster, activePet?.petId, activePet?.speciesId, equippedMountId, bgAssetId, isNovice]);

  useEffect(() => {
    if (cue && sceneRef.current) {
      sceneRef.current.triggerCue(cue);
    }
  }, [cue]);

  return (
    <div
      ref={containerRef}
      className="w-full aspect-[8/3] overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-slate-800/80 bg-slate-900 shadow-lg [&_canvas]:!w-full [&_canvas]:!h-full [&_canvas]:block"
    />
  );
}
