import type { MotifKey } from '../shared/types';
import { isLightHex } from '../shared/utils';
import { GarmentArtwork } from './GarmentArtworks';

interface GarmentPreviewProps {
  colorHex: string;
  motif: MotifKey;
  side?: 'front' | 'back';
  fit?: string;
  photoUrl?: string;
  alt?: string;
  className?: string;
}

/**
 * Dynamic studio garment renderer that preserves exact original artwork while
 * accurately updating fabric color, shading folds, ribbed collar, and front/back views.
 */
export function GarmentPreview({
  colorHex,
  motif,
  side = 'front',
  fit = 'Oversized',
  photoUrl,
  alt = 'FELLOW Streetwear garment',
  className = '',
}: GarmentPreviewProps) {
  if (photoUrl) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#080D1C] ${className}`}>
        <img
          src={photoUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center transition-transform duration-500 ease-out"
        />
      </div>
    );
  }

  const light = isLightHex(colorHex);
  const ink = light ? '#0B1220' : '#E8EDF7';
  const accent = light ? '#123B8C' : '#75B7FF';
  const strokeShade = light ? 'rgba(11,18,32,0.14)' : 'rgba(255,255,255,0.1)';
  const isCropped = fit.toLowerCase().includes('crop');
  const bottomY = isCropped ? 268 : 306;

  const gradId = `fold-${colorHex.replace('#', '')}-${side}`;

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_30%,#101A33_0%,#070B16_58%,#04060D_100%)] ${className}`}
    >
      <svg
        viewBox="0 0 320 340"
        className="w-[88%] h-[88%] drop-shadow-[0_24px_38px_rgba(0,0,0,0.68)]"
        role="img"
        aria-label={alt}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#000000" stopOpacity={light ? '0.16' : '0.42'} />
            <stop offset="18%" stopColor="#FFFFFF" stopOpacity={light ? '0.08' : '0.08'} />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity={light ? '0.12' : '0.11'} />
            <stop offset="82%" stopColor="#000000" stopOpacity={light ? '0.04' : '0.18'} />
            <stop offset="100%" stopColor="#000000" stopOpacity={light ? '0.18' : '0.46'} />
          </linearGradient>
        </defs>

        {/* Main tee silhouette */}
        <path
          d={`M118 46 Q160 ${side === 'front' ? '74' : '56'} 202 46 L246 62 L292 132 L252 158 L228 118 L230 ${bottomY} L90 ${bottomY} L92 118 L68 158 L28 132 L74 62 Z`}
          fill={colorHex}
          stroke={strokeShade}
          strokeWidth="1.2"
        />

        {/* Soft cotton draping light & shadow overlay */}
        <path
          d={`M118 46 Q160 ${side === 'front' ? '74' : '56'} 202 46 L246 62 L292 132 L252 158 L228 118 L230 ${bottomY} L90 ${bottomY} L92 118 L68 158 L28 132 L74 62 Z`}
          fill={`url(#${gradId})`}
        />

        {/* Ribbed crewneck collar */}
        <path
          d={
            side === 'front'
              ? 'M118 46 Q160 76 202 46 Q196 38 190 42 Q160 62 130 42 Q124 38 118 46 Z'
              : 'M118 46 Q160 58 202 46 Q196 38 190 41 Q160 50 130 41 Q124 38 118 46 Z'
          }
          fill={colorHex}
          stroke={strokeShade}
          strokeWidth="1.4"
        />

        {/* Interior neck tape */}
        {side === 'front' && (
          <path
            d="M126 44 Q160 60 194 44"
            fill="none"
            stroke="#1677FF"
            strokeOpacity="0.45"
            strokeWidth="1.6"
          />
        )}

        {/* Double-needle sleeve & bottom hem stitching */}
        <line x1="34" y1="127" x2="72" y2="152" stroke={strokeShade} strokeDasharray="3 2" strokeWidth="1" />
        <line x1="286" y1="127" x2="248" y2="152" stroke={strokeShade} strokeDasharray="3 2" strokeWidth="1" />
        <line x1="92" y1={bottomY - 8} x2="228" y2={bottomY - 8} stroke={strokeShade} strokeDasharray="3 2" strokeWidth="1" />

        {/* Subtle vertical drape folds */}
        <path d={`M114 146 Q110 218 116 ${bottomY - 12}`} fill="none" stroke="rgba(0,0,0,0.16)" strokeWidth="2.5" />
        <path d={`M206 146 Q210 220 204 ${bottomY - 12}`} fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="2.5" />

        {/* Original Garment Artwork */}
        <GarmentArtwork motif={motif} side={side} ink={ink} accent={accent} />
      </svg>

      {/* Subtle corner side label */}
      <span className="absolute bottom-2.5 right-3 text-[11px] tracking-[0.12em] uppercase text-[#AAB4C3]/75 font-mono pointer-events-none">
        {side}
      </span>
    </div>
  );
}
