import { useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';

interface ColorPreset {
  id: string;
  label: string;
  value: string;
}

interface ContinuousColorPickerProps {
  label: string;
  value: string;
  presets: readonly ColorPreset[];
  onChange: (hex: string) => void;
  /** skin 模式在 256 色矩陣中特別加強自然膚色漸層，同時保留完整 360° 連續拉桿 */
  spectrumMode?: 'full' | 'skin';
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  return {
    h: clamp(Math.round(h), 0, 360),
    s: clamp(Math.round(s * 100), 0, 100),
    l: clamp(Math.round(l * 100), 0, 100),
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (v: number) =>
    clamp(Math.round((v + m) * 255), 0, 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * 產生 16 × 16 = 256 色連續漸層色票矩陣
 */
function build256Palette(mode: 'full' | 'skin'): string[] {
  const colors: string[] = [];
  if (mode === 'skin') {
    // 16 段色相（從暖粉紅 8° 連續過渡到古銅金 42°）× 16 段明度與飽和度（白皙到深棕）
    for (let row = 0; row < 16; row++) {
      const l = Math.round(93 - row * 4.4);
      const s = Math.round(42 + (row < 8 ? row * 4.5 : (15 - row) * 3.5));
      for (let col = 0; col < 16; col++) {
        const h = Math.round(8 + col * 2.2);
        colors.push(hslToHex(h, s, l));
      }
    }
    return colors;
  }

  // 全彩連續光譜：16 段全光譜色相（含最右側灰階）× 16 段明度連續漸層
  for (let row = 0; row < 16; row++) {
    const l = Math.round(92 - row * 5.2);
    for (let col = 0; col < 16; col++) {
      if (col === 15) {
        colors.push(hslToHex(0, 0, Math.round(96 - row * 6)));
      } else {
        const h = Math.round((col / 15) * 350);
        const s = row < 3 ? 82 : row > 12 ? 70 : 88;
        colors.push(hslToHex(h, s, l));
      }
    }
  }
  return colors;
}

export function ContinuousColorPicker({
  label,
  value,
  presets,
  onChange,
  spectrumMode = 'full',
}: ContinuousColorPickerProps) {
  const [expanded, setExpanded] = useState(false);
  const hsl = useMemo(() => hexToHsl(value), [value]);
  const palette256 = useMemo(() => build256Palette(spectrumMode), [spectrumMode]);

  function updateHsl(nextH: number, nextS: number, nextL: number) {
    onChange(hslToHex(nextH, nextS, nextL));
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700">{label}</span>
          <span
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-mono font-bold text-slate-700"
            title="目前色碼"
          >
            <span
              className="w-3 h-3 rounded-full border border-slate-300 shrink-0"
              style={{ backgroundColor: value }}
            />
            {value.toUpperCase()}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <label
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer transition"
            title="開啟系統全彩取色器"
          >
            <input
              type="color"
              value={value.length === 7 ? value : '#38BDF8'}
              onChange={(e) => onChange(e.target.value.toUpperCase())}
              className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer p-0"
              aria-label={`${label} 全彩取色`}
            />
            自選色
          </label>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition cursor-pointer ${
              expanded
                ? 'bg-blue-600 text-white border-blue-700'
                : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            {expanded ? '收合 256 色盤' : '256+ 連續色盤'}
          </button>
        </div>
      </div>

      {/* 快捷常用色 */}
      <div className="flex flex-wrap gap-2">
        {presets.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onChange(c.value.toUpperCase())}
            className={`w-8 h-8 rounded-full border-2 transition cursor-pointer ${
              value.toUpperCase() === c.value.toUpperCase()
                ? 'border-blue-600 scale-110 ring-2 ring-blue-200'
                : 'border-slate-300 hover:scale-105'
            }`}
            style={{ backgroundColor: c.value }}
            title={c.label}
            aria-label={c.label}
          />
        ))}
      </div>

      {/* 展開：256 色連續漸層矩陣 ＋ HSL 連續光譜拉桿 */}
      {expanded && (
        <div className="rounded-2xl bg-slate-50 border-2 border-blue-100 p-3.5 space-y-3">
          {/* 16 × 16 = 256 色連續漸層點選盤 */}
          <div>
            <div className="text-[11px] font-bold text-slate-500 mb-1.5">
              256 色連續漸層色盤（直接點選任一色格）
            </div>
            <div
              className="grid grid-cols-16 rounded-xl overflow-hidden border border-slate-300 shadow-inner"
              style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}
            >
              {palette256.map((hex, idx) => (
                <button
                  key={`${hex}-${idx}`}
                  type="button"
                  onClick={() => onChange(hex)}
                  className={`h-4 sm:h-4.5 w-full transition-transform hover:scale-125 hover:z-10 cursor-pointer ${
                    value.toUpperCase() === hex ? 'ring-2 ring-white outline outline-2 outline-slate-900 z-10' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                  title={hex}
                  aria-label={`選擇顏色 ${hex}`}
                />
              ))}
            </div>
          </div>

          {/* 連續 HSL 細調拉桿（色相 0~360° × 飽和度 × 明度） */}
          <div className="space-y-2.5 pt-1">
            <div>
              <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
                <span>色相（連續 360°）</span>
                <span className="font-mono">{hsl.h}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={hsl.h}
                onChange={(e) => updateHsl(Number(e.target.value), Math.max(hsl.s, 20), hsl.l)}
                className="w-full h-3 rounded-full appearance-none cursor-pointer"
                style={{
                  background:
                    'linear-gradient(to right, #ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #3b82f6, #8b5cf6, #ec4899, #ef4444)',
                }}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
                  <span>彩度（灰 ↔ 鮮豔）</span>
                  <span className="font-mono">{hsl.s}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={hsl.s}
                  onChange={(e) => updateHsl(hsl.h, Number(e.target.value), hsl.l)}
                  className="w-full h-2.5 rounded-full appearance-none cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, ${hslToHex(hsl.h, 0, hsl.l)}, ${hslToHex(hsl.h, 100, hsl.l)})`,
                  }}
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
                  <span>明暗（深 ↔ 淺）</span>
                  <span className="font-mono">{hsl.l}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={94}
                  value={hsl.l}
                  onChange={(e) => updateHsl(hsl.h, hsl.s, Number(e.target.value))}
                  className="w-full h-2.5 rounded-full appearance-none cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, ${hslToHex(hsl.h, hsl.s, 10)}, ${hslToHex(hsl.h, hsl.s, 50)}, ${hslToHex(hsl.h, hsl.s, 94)})`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
