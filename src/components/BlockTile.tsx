import React from 'react';
import { BlockColorId, GameTheme, GemTargetType } from '../types/game';

interface BlockTileProps {
  color: BlockColorId;
  theme: GameTheme;
  gem?: GemTargetType;
  ice?: number;
  ghost?: boolean;
  previewClearColor?: BlockColorId | null;
  clearing?: boolean;
  sizePx?: number;
}

export const GemBadge: React.FC<{ type: GemTargetType; className?: string }> = ({
  type,
  className = 'w-4 h-4',
}) => {
  if (type === 'ruby') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} drop-shadow`}>
        <polygon
          points="12,2 21,9 17,21 7,21 3,9"
          fill="#ff2e63"
          stroke="#ffe4e6"
          strokeWidth="2"
        />
        <polygon points="12,5 17,10 12,18 7,10" fill="#fda4af" opacity="0.55" />
      </svg>
    );
  }
  if (type === 'emerald') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} drop-shadow`}>
        <polygon
          points="7,2 17,2 22,8 22,16 17,22 7,22 2,16 2,8"
          fill="#10b981"
          stroke="#d1fae5"
          strokeWidth="2"
        />
        <rect x="7" y="6" width="10" height="12" rx="2" fill="#6ee7b7" opacity="0.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={`${className} drop-shadow`}>
      <polygon
        points="6,3 18,3 23,9 12,22 1,9"
        fill="#38bdf8"
        stroke="#f0f9ff"
        strokeWidth="2"
      />
      <polygon points="8,5 16,5 19,9 12,18 5,9" fill="#e0f2fe" opacity="0.65" />
    </svg>
  );
};

export const BlockTile: React.FC<BlockTileProps> = ({
  color,
  theme,
  gem,
  ice,
  ghost = false,
  previewClearColor = null,
  clearing = false,
  sizePx,
}) => {
  // Block Blast style: when a line will clear, tint all cells in that line to the active piece's color!
  const effectiveColor = previewClearColor || color;
  const styleDef = theme.blocks[effectiveColor];
  const isAboutToClear = Boolean(previewClearColor);

  return (
    <div
      data-testid="block-tile"
      data-color={effectiveColor}
      style={{
        width: sizePx ? `${sizePx}px` : '100%',
        height: sizePx ? `${sizePx}px` : '100%',
        background: styleDef.bg,
        border: ghost
          ? `1.5px dashed ${styleDef.border}`
          : `1px solid ${isAboutToClear ? '#fde047' : styleDef.border}`,
        boxShadow: isAboutToClear
          ? '0 0 10px rgba(250, 204, 21, 0.75), inset 0 0 6px rgba(255,255,255,0.45)'
          : ghost
          ? 'none'
          : styleDef.shadow,
        opacity: ghost ? 0.68 : 1,
      }}
      className={`relative rounded-[5px] transition-all duration-100 flex items-center justify-center overflow-hidden ${
        clearing ? 'scale-0 opacity-0 duration-200' : ''
      } ${isAboutToClear ? 'animate-pulse' : ''}`}
    >
      {/* Top glossy highlight */}
      <div
        style={{ background: styleDef.shine }}
        className="absolute top-[2px] left-[2.5px] right-[2.5px] h-[25%] rounded-full pointer-events-none"
      />

      {/* Ice overlay */}
      {ice && ice > 0 ? (
        <div
          className={`absolute inset-0 rounded-[4px] flex items-center justify-center pointer-events-none ${
            ice >= 2
              ? 'bg-sky-200/55 border-2 border-white/90'
              : 'bg-sky-200/30 border border-dashed border-white/80'
          }`}
        >
          <span className="text-[10px] font-black text-sky-950 drop-shadow">
            {ice >= 2 ? '❄️2' : '❄️'}
          </span>
        </div>
      ) : null}

      {/* Collectible Gem */}
      {gem && (
        <div className="relative z-10 animate-pulseGlow pointer-events-none">
          <GemBadge type={gem} className="w-[62%] h-[62%] mx-auto" />
        </div>
      )}
    </div>
  );
};
