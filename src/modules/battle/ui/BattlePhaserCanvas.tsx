import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import type { AvatarConfig, Subject } from '@core/types';
import type { BattleVisualCue, MonsterProfile } from '../types';
import { BattleScene } from './BattleScene';

interface BattlePhaserCanvasProps {
  subject: Subject;
  avatar: AvatarConfig;
  monster: MonsterProfile;
  cue: BattleVisualCue | null;
}

export function BattlePhaserCanvas({ subject, avatar, monster, cue }: BattlePhaserCanvasProps) {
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
      height: 250,
      transparent: false,
      backgroundColor: '#f8fafc',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_HORIZONTALLY,
      },
      scene: [battleScene],
    });

    game.scene.start('battle-scene', { subject, avatar, monster });

    return () => {
      sceneRef.current = null;
      game.destroy(true);
    };
  }, [subject, avatar, monster]);

  useEffect(() => {
    if (cue && sceneRef.current) {
      sceneRef.current.triggerCue(cue);
    }
  }, [cue]);

  return (
    <div
      ref={containerRef}
      className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-inner"
    />
  );
}
