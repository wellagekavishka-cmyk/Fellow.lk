import type { MotifKey } from '../shared/types';

interface ArtworkProps {
  motif: MotifKey;
  side: 'front' | 'back';
  ink: string;
  accent?: string;
}

/**
 * Original vector garment graphics rendered cleanly over any variant color.
 * Zero copyrighted characters or third-party artwork.
 */
export function GarmentArtwork({ motif, side, ink, accent = '#75B7FF' }: ArtworkProps) {
  if (motif === 'studio-blank') return null;

  if (side === 'front') {
    if (motif === 'fellow-original') {
      return (
        <g fill={ink}>
          <rect x="116" y="138" width="22" height="4.5" />
          <rect x="116" y="138" width="4.5" height="24" />
          <rect x="116" y="147.5" width="16" height="4" />
          <line x1="128" y1="158" x2="138" y2="148" stroke={accent} strokeWidth="2.4" />
          <text
            x="146"
            y="156"
            fontFamily="Archivo, sans-serif"
            fontSize="16"
            fontWeight="800"
            letterSpacing="4.5"
          >
            FELLOW
          </text>
          <text
            x="146"
            y="167"
            fontFamily="JetBrains Mono, monospace"
            fontSize="5.5"
            opacity="0.72"
            letterSpacing="1.8"
          >
            INTERNATIONAL EDITION
          </text>
        </g>
      );
    }
    if (motif === 'galaxy-orbit') {
      return (
        <g stroke={ink} fill="none">
          <circle cx="160" cy="148" r="18" strokeWidth="1.2" opacity="0.85" />
          <ellipse cx="160" cy="148" rx="34" ry="9" transform="rotate(-18 160 148)" stroke={accent} strokeWidth="1.5" />
          <circle cx="188" cy="139" r="3" fill={accent} stroke="none" />
          <text
            x="160"
            y="182"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="Archivo, sans-serif"
            fontSize="8.5"
            fontWeight="700"
            letterSpacing="3.8"
          >
            ORBIT 01
          </text>
        </g>
      );
    }
    if (motif === 'minimal-chest' || motif === 'back-statement') {
      return (
        <g fill={ink} stroke={ink}>
          <rect x="172" y="128" width="26" height="4" stroke="none" />
          <text
            x="185"
            y="142"
            textAnchor="middle"
            stroke="none"
            fontFamily="Archivo, sans-serif"
            fontSize="7.5"
            fontWeight="800"
            letterSpacing="2.4"
          >
            FLW
          </text>
          <line x1="172" y1="147" x2="198" y2="147" stroke={accent} strokeWidth="1.6" />
        </g>
      );
    }
    if (motif === 'tokyo-night' || motif === 'tokyo-wave') {
      return (
        <g fill="none" stroke={ink}>
          <rect x="128" y="128" width="64" height="42" strokeWidth="1.2" opacity="0.85" />
          <circle cx="176" cy="142" r="5" fill={accent} stroke="none" />
          <text
            x="160"
            y="158"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="Archivo, sans-serif"
            fontSize="9"
            fontWeight="800"
            letterSpacing="3"
          >
            {motif === 'tokyo-night' ? 'SHIBUYA' : 'TOKYO'}
          </text>
          <text
            x="160"
            y="182"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="JetBrains Mono, monospace"
            fontSize="5.6"
            opacity="0.78"
            letterSpacing="2.2"
          >
            35.6762° N
          </text>
        </g>
      );
    }
    if (motif === 'abstract-type') {
      return (
        <g fill={ink}>
          <text x="160" y="148" textAnchor="middle" fontFamily="Archivo, sans-serif" fontSize="16" fontWeight="900" letterSpacing="4">
            FORM
          </text>
          <line x1="126" y1="154" x2="194" y2="154" stroke={accent} strokeWidth="2" />
          <text x="160" y="166" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="6" letterSpacing="2.6" opacity="0.85">
            FELLOW · 07
          </text>
        </g>
      );
    }
    if (motif === 'nova-halo') {
      return (
        <g fill="none" stroke={ink}>
          <circle cx="160" cy="146" r="18" stroke={accent} strokeWidth="1.4" strokeDasharray="4 3" />
          <circle cx="160" cy="146" r="6" fill={ink} stroke="none" />
          <text x="160" y="176" textAnchor="middle" fill={ink} stroke="none" fontFamily="Archivo, sans-serif" fontSize="8" fontWeight="700" letterSpacing="3.4">
            AURORA
          </text>
        </g>
      );
    }
    if (motif === 'cyber-blossom') {
      return (
        <g fill="none" stroke={ink}>
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse key={deg} cx="160" cy="138" rx="4.5" ry="9" transform={`rotate(${deg} 160 148)`} strokeWidth="1.2" />
          ))}
          <circle cx="160" cy="148" r="3" fill={accent} stroke="none" />
          <text x="160" y="178" textAnchor="middle" fill={ink} stroke="none" fontFamily="Cormorant Garamond, serif" fontSize="10" fontWeight="700" letterSpacing="3">
            KYOTO
          </text>
        </g>
      );
    }
    if (motif === 'lotus-crest' || motif === 'kandyan-lion' || motif === 'colombo-palm') {
      return (
        <g fill="none" stroke={ink}>
          <polygon points="160,128 178,146 168,166 152,166 142,146" stroke={accent} strokeWidth="1.3" />
          <circle cx="160" cy="148" r="3.2" fill={ink} stroke="none" />
          <text x="160" y="182" textAnchor="middle" fill={ink} stroke="none" fontFamily="Cinzel, serif" fontSize="7.5" fontWeight="600" letterSpacing="3">
            {motif === 'lotus-crest' ? 'CEYLON' : 'COLOMBO'}
          </text>
        </g>
      );
    }
    if (motif === 'vintage-street') {
      return (
        <g fill="none" stroke={ink}>
          <rect x="134" y="130" width="52" height="36" strokeWidth="1.2" />
          <text x="160" y="155" textAnchor="middle" fill={accent} stroke="none" fontFamily="Archivo, sans-serif" fontSize="16" fontWeight="900" letterSpacing="2">
            99
          </text>
          <text x="160" y="180" textAnchor="middle" fill={ink} stroke="none" fontFamily="JetBrains Mono, monospace" fontSize="5.5" letterSpacing="2.4">
            ARCHIVE
          </text>
        </g>
      );
    }
    if (motif === 'cyber-grid') {
      return (
        <g fill="none" stroke={ink}>
          <rect x="128" y="128" width="64" height="44" strokeWidth="1" opacity="0.7" />
          <line x1="128" y1="142" x2="192" y2="142" stroke={accent} strokeWidth="0.9" />
          <line x1="128" y1="156" x2="192" y2="156" strokeWidth="0.6" opacity="0.5" />
          <line x1="160" y1="128" x2="160" y2="172" stroke={accent} strokeWidth="0.9" />
          <circle cx="160" cy="149" r="5" fill={accent} stroke="none" />
          <text x="160" y="185" textAnchor="middle" fill={ink} stroke="none" fontFamily="JetBrains Mono, monospace" fontSize="6" letterSpacing="2.8">
            SYS.09 // CYBER
          </text>
        </g>
      );
    }
    if (motif === 'brutalist-arch') {
      return (
        <g fill="none" stroke={ink}>
          <polygon points="136,172 136,136 160,124 184,136 184,172" strokeWidth="1.4" />
          <line x1="148" y1="172" x2="148" y2="144" strokeWidth="1" />
          <line x1="160" y1="172" x2="160" y2="124" stroke={accent} strokeWidth="1.6" />
          <line x1="172" y1="172" x2="172" y2="144" strokeWidth="1" />
          <text x="160" y="186" textAnchor="middle" fill={ink} stroke="none" fontFamily="Archivo, sans-serif" fontSize="6.5" fontWeight="800" letterSpacing="3.4">
            MONOLITH
          </text>
        </g>
      );
    }
    if (motif === 'y2k-chrome') {
      return (
        <g fill="none" stroke={ink}>
          <ellipse cx="160" cy="148" rx="34" ry="11" strokeWidth="1.2" transform="rotate(-10 160 148)" />
          <path d="M160 124 L164 144 L184 148 L164 152 L160 172 L156 152 L136 148 L156 144 Z" fill={ink} stroke="none" />
          <circle cx="160" cy="148" r="3" fill={accent} stroke="none" />
          <text x="160" y="185" textAnchor="middle" fill={ink} stroke="none" fontFamily="Archivo, sans-serif" fontSize="7" fontWeight="900" letterSpacing="3">
            HYPER 2K
          </text>
        </g>
      );
    }
    if (motif === 'future-kinetic') {
      return (
        <g fill={ink}>
          <text x="160" y="146" textAnchor="middle" fontFamily="Archivo, sans-serif" fontSize="14" fontWeight="900" fontStyle="italic" letterSpacing="3">
            VELOCITY
          </text>
          <path d="M120 153 L200 153 M128 158 L192 158" stroke={accent} strokeWidth="1.6" />
          <text x="160" y="170" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="5.2" letterSpacing="2.4" opacity="0.82">
            VECTOR LAB // 2026
          </text>
        </g>
      );
    }
    if (motif === 'tokyo-shrine') {
      return (
        <g fill="none" stroke={ink}>
          <circle cx="160" cy="150" r="22" stroke={accent} strokeWidth="1.1" opacity="0.7" />
          <path d="M138 136 Q160 141 182 136" strokeWidth="2.8" />
          <line x1="142" y1="144" x2="178" y2="144" strokeWidth="1.6" />
          <line x1="148" y1="138" x2="148" y2="170" strokeWidth="2" />
          <line x1="172" y1="138" x2="172" y2="170" strokeWidth="2" />
          <text x="160" y="186" textAnchor="middle" fill={ink} stroke="none" fontFamily="Cinzel, serif" fontSize="6.5" letterSpacing="3.4">
            SHINTO
          </text>
        </g>
      );
    }
    if (motif === 'eclipse-geo') {
      return (
        <g fill="none" stroke={ink}>
          <circle cx="152" cy="148" r="18" fill={ink} stroke="none" opacity="0.92" />
          <circle cx="166" cy="148" r="17" stroke={accent} strokeWidth="1.8" />
          <text x="160" y="182" textAnchor="middle" fill={ink} stroke="none" fontFamily="JetBrains Mono, monospace" fontSize="6" letterSpacing="3.4">
            UMBRA · 02
          </text>
        </g>
      );
    }
    if (motif === 'atelier-crest') {
      return (
        <g fill={ink}>
          <path d="M148 130 L172 130 L172 152 Q160 166 148 152 Z" fill="none" stroke={accent} strokeWidth="1.2" />
          <text x="160" y="149" textAnchor="middle" fontFamily="Cinzel, serif" fontSize="13" fontWeight="700">
            F
          </text>
          <text x="160" y="176" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="9.5" fontWeight="600" letterSpacing="4">
            ATELIER
          </text>
        </g>
      );
    }
    if (motif === 'botanical-fern') {
      return (
        <g fill="none" stroke={ink}>
          <path d="M160 176 Q156 148 164 126" strokeWidth="1.2" />
          <path d="M160 164 Q146 160 144 152" strokeWidth="1.1" />
          <path d="M160 162 Q174 158 176 150" strokeWidth="1.1" />
          <path d="M160 150 Q148 144 146 136" stroke={accent} strokeWidth="1.1" />
          <path d="M161 148 Q173 142 175 134" stroke={accent} strokeWidth="1.1" />
          <text x="160" y="189" textAnchor="middle" fill={ink} stroke="none" fontFamily="Cormorant Garamond, serif" fontSize="8.5" fontStyle="italic" letterSpacing="2.8">
            FLORA
          </text>
        </g>
      );
    }
    if (motif === 'lunar-phase') {
      return (
        <g fill="none" stroke={ink}>
          <circle cx="136" cy="148" r="5" fill={ink} stroke="none" />
          <path d="M150 143 A5 5 0 1 1 150 153 A3 5 0 1 0 150 143" fill={accent} stroke="none" />
          <circle cx="160" cy="148" r="6" stroke={ink} strokeWidth="1.2" />
          <path d="M170 143 A5 5 0 1 0 170 153 A3 5 0 1 1 170 143" fill={accent} stroke="none" />
          <circle cx="184" cy="148" r="5" strokeWidth="1.1" />
          <text x="160" y="172" textAnchor="middle" fill={ink} stroke="none" fontFamily="Cormorant Garamond, serif" fontSize="8.5" letterSpacing="4">
            SELENE
          </text>
        </g>
      );
    }
    if (motif === 'wild-iris') {
      return (
        <g fill="none" stroke={ink}>
          <path d="M160 176 L160 144" strokeWidth="1.1" />
          <path d="M160 146 Q146 136 154 126 Q162 132 160 146 Z" stroke={accent} strokeWidth="1.2" />
          <path d="M160 146 Q174 136 166 126 Q158 132 160 146 Z" stroke={ink} strokeWidth="1.2" />
          <path d="M160 154 Q142 152 146 164 Q156 164 160 154 Z" strokeWidth="1" opacity="0.85" />
          <path d="M160 154 Q178 152 174 164 Q164 164 160 154 Z" strokeWidth="1" opacity="0.85" />
          <text x="160" y="189" textAnchor="middle" fill={ink} stroke="none" fontFamily="Cormorant Garamond, serif" fontSize="8" letterSpacing="3.4">
            IRIS NO. 3
          </text>
        </g>
      );
    }
    if (motif === 'kyoto-crane') {
      return (
        <g fill="none" stroke={ink}>
          <polygon points="140,148 162,138 182,130 170,152 184,162 158,154 142,168 152,150" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="160" cy="148" r="24" stroke={accent} strokeWidth="0.9" strokeDasharray="3 3" opacity="0.7" />
          <text x="160" y="186" textAnchor="middle" fill={ink} stroke="none" fontFamily="Cormorant Garamond, serif" fontSize="8.5" letterSpacing="3.6">
            TSURU
          </text>
        </g>
      );
    }
    if (motif === 'y2k-angel') {
      return (
        <g fill="none" stroke={ink}>
          <path d="M152 150 Q132 132 122 140 Q136 148 150 156" strokeWidth="1.3" />
          <path d="M168 150 Q188 132 198 140 Q184 148 170 156" strokeWidth="1.3" />
          <path d="M160 132 L163 147 L176 150 L163 153 L160 168 L157 153 L144 150 L157 147 Z" fill={accent} stroke="none" />
          <text x="160" y="182" textAnchor="middle" fill={ink} stroke="none" fontFamily="Archivo, sans-serif" fontSize="6.5" fontWeight="800" letterSpacing="3.2">
            SERAPH 00
          </text>
        </g>
      );
    }
    if (motif === 'velvet-type') {
      return (
        <g fill={ink}>
          <text x="160" y="148" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="18" fontStyle="italic" fontWeight="600" letterSpacing="1.5">
            Poésie
          </text>
          <line x1="138" y1="154" x2="182" y2="154" stroke={accent} strokeWidth="1.1" />
          <text x="160" y="166" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="5" letterSpacing="2.8" opacity="0.78">
            FELLOW FEMME
          </text>
        </g>
      );
    }
    if (motif === 'aura-wave') {
      return (
        <g fill="none" stroke={ink}>
          <path d="M126 144 Q143 130 160 144 T194 144" strokeWidth="1.6" />
          <path d="M126 152 Q143 138 160 152 T194 152" stroke={accent} strokeWidth="1.4" />
          <path d="M126 160 Q143 146 160 160 T194 160" strokeWidth="1" opacity="0.65" />
          <text x="160" y="180" textAnchor="middle" fill={ink} stroke="none" fontFamily="Archivo, sans-serif" fontSize="7" fontWeight="700" letterSpacing="4">
            AURA
          </text>
        </g>
      );
    }
    // Minimal luxury chest mark for remaining back-print graphics (seoul, dragon, ronin)
    return (
      <g fill={ink} stroke={ink}>
        <text
          x="160"
          y="148"
          textAnchor="middle"
          stroke="none"
          fontFamily="Archivo, sans-serif"
          fontSize="10"
          fontWeight="800"
          letterSpacing="3.8"
        >
          {motif === 'seoul-minimal' ? 'SEOUL' : motif === 'dragon-ink' ? 'DYNASTY' : motif === 'mecha-ronin' ? 'RONIN' : 'FELLOW'}
        </text>
        <line x1="140" y1="154" x2="180" y2="154" stroke={accent} strokeWidth="1.6" />
      </g>
    );
  }

  // BACK GRAPHICS
  switch (motif) {
    case 'fellow-original':
      return (
        <g fill={ink}>
          <rect x="108" y="138" width="104" height="1" opacity="0.35" />
          <text
            x="160"
            y="174"
            textAnchor="middle"
            fontFamily="Archivo, sans-serif"
            fontSize="24"
            fontWeight="800"
            letterSpacing="6"
          >
            FELLOW
          </text>
          <text
            x="160"
            y="194"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
            fontSize="7"
            opacity="0.75"
            letterSpacing="2.5"
          >
            WEAR YOUR ATTITUDE
          </text>
          <circle cx="160" cy="218" r="3" fill={accent} />
          <rect x="108" y="232" width="104" height="1" opacity="0.35" />
        </g>
      );

    case 'tokyo-wave':
      return (
        <g fill="none" stroke={ink}>
          <rect x="108" y="114" width="104" height="134" strokeWidth="1.2" opacity="0.75" />
          <path
            d="M114 210 C130 164, 166 150, 198 182 C178 174, 152 184, 146 212"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M120 226 C140 186, 174 176, 206 204"
            stroke={accent}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="182" cy="140" r="10" strokeWidth="1.5" />
          <text
            x="160"
            y="241"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="JetBrains Mono, monospace"
            fontSize="6.5"
            letterSpacing="3"
          >
            TOKYO · 35.6762° N
          </text>
        </g>
      );

    case 'seoul-minimal':
      return (
        <g fill="none" stroke={ink}>
          <rect x="116" y="122" width="88" height="104" strokeWidth="1" opacity="0.55" />
          <line x1="116" y1="156" x2="204" y2="156" strokeWidth="0.8" opacity="0.4" />
          <line x1="160" y1="122" x2="160" y2="226" strokeWidth="0.8" opacity="0.4" />
          <rect x="136" y="140" width="48" height="32" stroke={accent} strokeWidth="1.8" />
          <text
            x="160"
            y="206"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="Archivo, sans-serif"
            fontSize="10"
            fontWeight="700"
            letterSpacing="5"
          >
            SEOUL
          </text>
          <text
            x="160"
            y="218"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="JetBrains Mono, monospace"
            fontSize="5.5"
            opacity="0.7"
            letterSpacing="2"
          >
            EDITION 04
          </text>
        </g>
      );

    case 'dragon-ink':
      return (
        <g fill="none" stroke={ink}>
          <path
            d="M160 112 C128 134, 198 158, 134 188 C118 196, 152 214, 186 202 C172 222, 146 232, 162 246"
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity="0.92"
          />
          <circle cx="160" cy="176" r="36" stroke={accent} strokeWidth="1" opacity="0.6" />
          <rect x="190" y="122" width="12" height="12" stroke={accent} strokeWidth="1.6" />
          <text
            x="160"
            y="262"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="JetBrains Mono, monospace"
            fontSize="6"
            letterSpacing="3"
          >
            INK DYNASTY
          </text>
        </g>
      );

    case 'mecha-ronin':
      return (
        <g fill="none" stroke={ink}>
          <polygon points="160,114 202,158 188,218 132,218 118,158" strokeWidth="1.4" />
          <path d="M126 164 L160 176 L194 164" stroke={accent} strokeWidth="3.2" />
          <line x1="160" y1="126" x2="160" y2="210" strokeWidth="0.9" opacity="0.55" />
          <circle cx="160" cy="148" r="7" fill={ink} />
          <text
            x="160"
            y="238"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="Archivo, sans-serif"
            fontSize="10"
            fontWeight="800"
            letterSpacing="4"
          >
            ASTRAL RONIN
          </text>
        </g>
      );

    case 'kandyan-lion':
      return (
        <g fill="none" stroke={ink}>
          {/* Contemporary geometric Kandyan-inspired crest */}
          <polygon points="160,112 204,152 192,208 160,236 128,208 116,152" strokeWidth="1.5" />
          <polygon points="160,126 190,154 182,196 160,218 138,196 130,154" stroke={accent} strokeWidth="1.2" />
          <path d="M144 166 L160 144 L176 166 L160 198 Z" strokeWidth="1.8" />
          <circle cx="160" cy="168" r="5" fill={ink} />
          <text
            x="160"
            y="254"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="Archivo, sans-serif"
            fontSize="8.5"
            fontWeight="700"
            letterSpacing="3.8"
          >
            COLOMBO · LK
          </text>
        </g>
      );

    case 'colombo-palm':
      return (
        <g fill="none" stroke={ink}>
          <rect x="112" y="132" width="96" height="96" strokeWidth="1" opacity="0.55" />
          <line x1="160" y1="216" x2="160" y2="152" strokeWidth="2" />
          <path d="M160 156 Q136 146 126 166" stroke={accent} strokeWidth="1.8" />
          <path d="M160 156 Q184 146 194 166" stroke={accent} strokeWidth="1.8" />
          <path d="M160 162 Q138 168 132 184" strokeWidth="1.4" />
          <path d="M160 162 Q182 168 188 184" strokeWidth="1.4" />
          <line x1="120" y1="216" x2="200" y2="216" strokeWidth="1.2" />
          <text
            x="160"
            y="246"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="JetBrains Mono, monospace"
            fontSize="6.5"
            letterSpacing="2.8"
          >
            COLOMBO 6.9271° N
          </text>
        </g>
      );

    case 'tokyo-night':
      return (
        <g fill="none" stroke={ink}>
          <rect x="114" y="108" width="92" height="148" strokeWidth="1.2" opacity="0.8" />
          <line x1="114" y1="132" x2="206" y2="132" strokeWidth="0.9" opacity="0.5" />
          <rect x="128" y="148" width="18" height="72" strokeWidth="1.3" />
          <rect x="152" y="138" width="22" height="82" stroke={accent} strokeWidth="1.6" />
          <rect x="180" y="160" width="16" height="60" strokeWidth="1.3" />
          <line x1="122" y1="220" x2="198" y2="220" stroke={accent} strokeWidth="2" />
          <text
            x="160"
            y="125"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="Archivo, sans-serif"
            fontSize="8.5"
            fontWeight="800"
            letterSpacing="3.4"
          >
            TOKYO NIGHT
          </text>
          <text
            x="160"
            y="241"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="JetBrains Mono, monospace"
            fontSize="6"
            letterSpacing="2.4"
          >
            SHIBUYA · 02:14 AM
          </text>
        </g>
      );

    case 'abstract-type':
      return (
        <g fill={ink}>
          <text
            x="160"
            y="148"
            textAnchor="middle"
            fontFamily="Archivo, sans-serif"
            fontSize="24"
            fontWeight="900"
            letterSpacing="5"
          >
            FORM
          </text>
          <text
            x="160"
            y="176"
            textAnchor="middle"
            fill="none"
            stroke={accent}
            strokeWidth="1.2"
            fontFamily="Archivo, sans-serif"
            fontSize="24"
            fontWeight="900"
            letterSpacing="5"
          >
            FOLLOW
          </text>
          <text
            x="160"
            y="204"
            textAnchor="middle"
            fontFamily="Archivo, sans-serif"
            fontSize="22"
            fontWeight="800"
            letterSpacing="6"
          >
            FELLOW
          </text>
          <line x1="108" y1="218" x2="212" y2="218" stroke={accent} strokeWidth="1.8" />
          <text
            x="160"
            y="232"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
            fontSize="5.8"
            opacity="0.72"
            letterSpacing="2.6"
          >
            ARCHIVE STUDY 07
          </text>
        </g>
      );

    case 'vintage-street':
      return (
        <g fill="none" stroke={ink}>
          <rect x="110" y="122" width="100" height="114" rx="4" strokeWidth="1.6" />
          <rect x="116" y="128" width="88" height="102" rx="2" stroke={accent} strokeWidth="1" opacity="0.8" />
          <text
            x="160"
            y="156"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="Cinzel, serif"
            fontSize="11"
            fontWeight="700"
            letterSpacing="3"
          >
            FELLOW
          </text>
          <text
            x="160"
            y="194"
            textAnchor="middle"
            fill={accent}
            stroke="none"
            fontFamily="Archivo, sans-serif"
            fontSize="30"
            fontWeight="900"
            letterSpacing="2"
          >
            99
          </text>
          <text
            x="160"
            y="216"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="JetBrains Mono, monospace"
            fontSize="5.8"
            letterSpacing="2.2"
          >
            HERITAGE DEPT · EST. 2026
          </text>
        </g>
      );

    case 'minimal-chest':
      return (
        <g fill={ink}>
          <rect x="128" y="126" width="64" height="1" opacity="0.4" />
          <text
            x="160"
            y="142"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
            fontSize="6.5"
            letterSpacing="3.5"
            opacity="0.85"
          >
            FLW · 01
          </text>
          <line x1="146" y1="150" x2="174" y2="150" stroke={accent} strokeWidth="1.8" />
        </g>
      );

    case 'back-statement':
      return (
        <g fill="none" stroke={ink}>
          <rect x="106" y="108" width="108" height="148" strokeWidth="1.4" />
          <circle cx="160" cy="162" r="32" stroke={accent} strokeWidth="1.6" />
          <line x1="118" y1="162" x2="202" y2="162" strokeWidth="1" opacity="0.6" />
          <line x1="160" y1="120" x2="160" y2="204" strokeWidth="1" opacity="0.6" />
          <text
            x="160"
            y="222"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="Archivo, sans-serif"
            fontSize="13"
            fontWeight="800"
            letterSpacing="4"
          >
            SOVEREIGN
          </text>
          <text
            x="160"
            y="238"
            textAnchor="middle"
            fill={accent}
            stroke="none"
            fontFamily="JetBrains Mono, monospace"
            fontSize="6"
            letterSpacing="2.4"
          >
            GLOBAL EDITION · LK
          </text>
        </g>
      );

    case 'lotus-crest':
      return (
        <g fill="none" stroke={ink}>
          <path d="M160 120 Q176 146 160 180 Q144 146 160 120 Z" strokeWidth="1.6" />
          <path d="M160 180 Q130 156 124 134 Q148 136 160 180 Z" stroke={accent} strokeWidth="1.3" />
          <path d="M160 180 Q190 156 196 134 Q172 136 160 180 Z" stroke={accent} strokeWidth="1.3" />
          <path d="M160 184 Q122 178 118 160 Q142 162 160 184 Z" strokeWidth="1" opacity="0.7" />
          <path d="M160 184 Q198 178 202 160 Q178 162 160 184 Z" strokeWidth="1" opacity="0.7" />
          <circle cx="160" cy="196" r="2.5" fill={accent} stroke="none" />
          <text
            x="160"
            y="222"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="Cinzel, serif"
            fontSize="9.5"
            fontWeight="600"
            letterSpacing="3.8"
          >
            CEYLON LOTUS
          </text>
          <text
            x="160"
            y="236"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="JetBrains Mono, monospace"
            fontSize="5.5"
            opacity="0.7"
            letterSpacing="2.4"
          >
            COLOMBO STUDIO
          </text>
        </g>
      );

    case 'nova-halo':
      return (
        <g fill="none" stroke={ink}>
          <circle cx="160" cy="162" r="38" strokeWidth="1.2" opacity="0.85" />
          <circle cx="160" cy="162" r="28" stroke={accent} strokeWidth="1.8" strokeDasharray="6 4" />
          <ellipse cx="160" cy="162" rx="54" ry="14" transform="rotate(24 160 162)" strokeWidth="1.1" opacity="0.7" />
          <circle cx="160" cy="162" r="6" fill={ink} stroke="none" />
          <text
            x="160"
            y="222"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="Archivo, sans-serif"
            fontSize="10"
            fontWeight="700"
            letterSpacing="4.6"
          >
            AURORA HALO
          </text>
        </g>
      );

    case 'cyber-blossom':
      return (
        <g fill="none" stroke={ink}>
          <circle cx="160" cy="164" r="36" stroke={accent} strokeWidth="1.2" opacity="0.75" />
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="160"
              cy="144"
              rx="8"
              ry="16"
              transform={`rotate(${deg} 160 164)`}
              strokeWidth="1.4"
            />
          ))}
          <circle cx="160" cy="164" r="5" fill={accent} stroke="none" />
          <text
            x="160"
            y="222"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="Cormorant Garamond, serif"
            fontSize="13"
            fontWeight="600"
            letterSpacing="4"
          >
            KYOTO BLOSSOM
          </text>
          <text
            x="160"
            y="236"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="JetBrains Mono, monospace"
            fontSize="5.5"
            opacity="0.72"
            letterSpacing="2.4"
          >
            LIMITED DROP · JP
          </text>
        </g>
      );

    case 'cyber-grid':
      return (
        <g fill="none" stroke={ink}>
          <rect x="108" y="112" width="104" height="136" strokeWidth="1.1" opacity="0.8" />
          {[134, 156, 178, 200, 222].map((y) => (
            <line key={y} x1="108" y1={y} x2="212" y2={y} strokeWidth="0.6" opacity="0.45" />
          ))}
          {[129, 150, 170, 191].map((x) => (
            <line key={x} x1={x} y1="112" x2={x} y2="248" strokeWidth="0.6" opacity="0.45" />
          ))}
          <polygon points="160,126 196,178 160,220 124,178" stroke={accent} strokeWidth="2.2" />
          <circle cx="160" cy="176" r="14" stroke={ink} strokeWidth="1.6" />
          <circle cx="160" cy="176" r="4.5" fill={accent} stroke="none" />
          <text x="160" y="239" textAnchor="middle" fill={ink} stroke="none" fontFamily="JetBrains Mono, monospace" fontSize="6.4" letterSpacing="2.8">
            SECTOR 09 // NEO GRID
          </text>
        </g>
      );

    case 'brutalist-arch':
      return (
        <g fill="none" stroke={ink}>
          <rect x="112" y="116" width="96" height="132" strokeWidth="1.2" opacity="0.7" />
          <polygon points="122,226 122,158 148,142 148,226" strokeWidth="1.6" />
          <polygon points="148,226 148,128 176,118 176,226" stroke={accent} strokeWidth="1.8" />
          <polygon points="176,226 176,148 198,162 198,226" strokeWidth="1.6" />
          <line x1="116" y1="226" x2="204" y2="226" strokeWidth="2.2" />
          <text x="160" y="241" textAnchor="middle" fill={ink} stroke="none" fontFamily="Archivo, sans-serif" fontSize="8" fontWeight="900" letterSpacing="4">
            BRUTALIST
          </text>
        </g>
      );

    case 'y2k-chrome':
      return (
        <g fill="none" stroke={ink}>
          <ellipse cx="160" cy="172" rx="64" ry="20" stroke={ink} strokeWidth="1.5" transform="rotate(-14 160 172)" />
          <ellipse cx="160" cy="172" rx="52" ry="15" stroke={accent} strokeWidth="1.3" transform="rotate(14 160 172)" />
          <path d="M160 116 L169 162 L212 172 L169 182 L160 228 L151 182 L108 172 L151 162 Z" fill={ink} stroke="none" />
          <path d="M160 132 L165 166 L196 172 L165 178 L160 212 L155 178 L124 172 L155 166 Z" fill={accent} stroke="none" />
          <text x="160" y="245" textAnchor="middle" fill={ink} stroke="none" fontFamily="Archivo, sans-serif" fontSize="9.5" fontWeight="900" letterSpacing="4.5">
            HYPER 2000
          </text>
        </g>
      );

    case 'future-kinetic':
      return (
        <g fill={ink}>
          <text x="160" y="148" textAnchor="middle" fontFamily="Archivo, sans-serif" fontSize="22" fontWeight="900" fontStyle="italic" letterSpacing="3">
            FUTURE
          </text>
          <text x="160" y="178" textAnchor="middle" fill="none" stroke={accent} strokeWidth="1.4" fontFamily="Archivo, sans-serif" fontSize="22" fontWeight="900" fontStyle="italic" letterSpacing="3">
            KINETIC
          </text>
          <text x="160" y="208" textAnchor="middle" fontFamily="Archivo, sans-serif" fontSize="20" fontWeight="800" fontStyle="italic" letterSpacing="4">
            SYSTEM
          </text>
          <path d="M108 220 L212 220" stroke={accent} strokeWidth="2.4" />
          <text x="160" y="236" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="6" letterSpacing="3" opacity="0.8">
            FLW · MOTION LAB · 26
          </text>
        </g>
      );

    case 'tokyo-shrine':
      return (
        <g fill="none" stroke={ink}>
          <circle cx="160" cy="170" r="46" stroke={accent} strokeWidth="1.4" opacity="0.8" />
          <path d="M114 140 Q160 150 206 140" strokeWidth="5.2" strokeLinecap="round" />
          <line x1="122" y1="158" x2="198" y2="158" strokeWidth="2.8" />
          <line x1="136" y1="145" x2="136" y2="218" strokeWidth="4" />
          <line x1="184" y1="145" x2="184" y2="218" strokeWidth="4" />
          <rect x="154" y="146" width="12" height="12" stroke={accent} strokeWidth="1.4" />
          <line x1="118" y1="220" x2="202" y2="220" strokeWidth="1.2" opacity="0.65" />
          <text x="160" y="242" textAnchor="middle" fill={ink} stroke="none" fontFamily="Cinzel, serif" fontSize="9.5" letterSpacing="4.5">
            KYOTO GATE
          </text>
        </g>
      );

    case 'eclipse-geo':
      return (
        <g fill="none" stroke={ink}>
          <rect x="112" y="114" width="96" height="130" strokeWidth="0.9" opacity="0.4" />
          <circle cx="148" cy="172" r="34" fill={ink} stroke="none" />
          <circle cx="172" cy="172" r="34" stroke={accent} strokeWidth="2.4" />
          <line x1="108" y1="172" x2="212" y2="172" stroke={ink} strokeWidth="0.9" opacity="0.55" />
          <text x="160" y="232" textAnchor="middle" fill={ink} stroke="none" fontFamily="Archivo, sans-serif" fontSize="10.5" fontWeight="800" letterSpacing="5">
            UMBRA
          </text>
          <text x="160" y="244" textAnchor="middle" fill={accent} stroke="none" fontFamily="JetBrains Mono, monospace" fontSize="5.8" letterSpacing="2.6">
            ECLIPSE STUDY 02
          </text>
        </g>
      );

    case 'atelier-crest':
      return (
        <g fill="none" stroke={ink}>
          <path d="M124 118 L196 118 L196 184 Q160 226 124 184 Z" strokeWidth="1.5" />
          <path d="M132 126 L188 126 L188 180 Q160 214 132 180 Z" stroke={accent} strokeWidth="1" opacity="0.8" />
          <text x="160" y="178" textAnchor="middle" fill={ink} stroke="none" fontFamily="Cinzel, serif" fontSize="34" fontWeight="600">
            F
          </text>
          <line x1="142" y1="164" x2="178" y2="148" stroke={accent} strokeWidth="2.2" />
          <text x="160" y="236" textAnchor="middle" fill={ink} stroke="none" fontFamily="Cormorant Garamond, serif" fontSize="11.5" fontWeight="600" letterSpacing="5">
            ATELIER FELLOW
          </text>
        </g>
      );

    case 'botanical-fern':
      return (
        <g fill="none" stroke={ink}>
          <path d="M160 226 Q150 170 166 112" strokeWidth="1.8" />
          <path d="M160 208 Q128 198 118 180" strokeWidth="1.5" />
          <path d="M160 204 Q190 194 202 176" strokeWidth="1.5" />
          <path d="M159 182 Q126 170 116 150" stroke={accent} strokeWidth="1.5" />
          <path d="M160 178 Q194 166 204 146" stroke={accent} strokeWidth="1.5" />
          <path d="M161 154 Q134 142 128 124" strokeWidth="1.3" />
          <path d="M162 150 Q186 140 194 122" strokeWidth="1.3" />
          <circle cx="166" cy="112" r="2.8" fill={accent} stroke="none" />
          <text x="160" y="244" textAnchor="middle" fill={ink} stroke="none" fontFamily="Cormorant Garamond, serif" fontSize="13" fontStyle="italic" letterSpacing="4">
            Botanica
          </text>
        </g>
      );

    case 'lunar-phase':
      return (
        <g fill="none" stroke={ink}>
          <line x1="110" y1="170" x2="210" y2="170" strokeWidth="0.7" opacity="0.45" />
          <circle cx="122" cy="170" r="10" fill={ink} stroke="none" />
          <path d="M144 159 A11 11 0 1 1 144 181 A6 11 0 1 0 144 159" fill={accent} stroke="none" />
          <circle cx="160" cy="170" r="13" stroke={ink} strokeWidth="1.5" />
          <path d="M176 159 A11 11 0 1 0 176 181 A6 11 0 1 1 176 159" fill={accent} stroke="none" />
          <circle cx="198" cy="170" r="10" strokeWidth="1.3" />
          <text x="160" y="218" textAnchor="middle" fill={ink} stroke="none" fontFamily="Cormorant Garamond, serif" fontSize="14" letterSpacing="5">
            SELENE
          </text>
          <text x="160" y="233" textAnchor="middle" fill={accent} stroke="none" fontFamily="JetBrains Mono, monospace" fontSize="5.8" letterSpacing="3">
            LUNAR ARCHIVE · 26
          </text>
        </g>
      );

    case 'wild-iris':
      return (
        <g fill="none" stroke={ink}>
          <path d="M160 226 L160 156" strokeWidth="1.6" />
          <path d="M160 158 Q132 136 146 112 Q164 126 160 158 Z" stroke={accent} strokeWidth="1.6" />
          <path d="M160 158 Q188 136 174 112 Q156 126 160 158 Z" stroke={ink} strokeWidth="1.6" />
          <path d="M160 170 Q120 164 126 192 Q148 194 160 170 Z" strokeWidth="1.3" />
          <path d="M160 170 Q200 164 194 192 Q172 194 160 170 Z" strokeWidth="1.3" />
          <path d="M160 206 Q142 194 134 218" strokeWidth="1.1" opacity="0.7" />
          <path d="M160 206 Q178 194 186 218" strokeWidth="1.1" opacity="0.7" />
          <text x="160" y="244" textAnchor="middle" fill={ink} stroke="none" fontFamily="Cormorant Garamond, serif" fontSize="12" letterSpacing="4">
            WILD IRIS
          </text>
        </g>
      );

    case 'kyoto-crane':
      return (
        <g fill="none" stroke={ink}>
          <circle cx="160" cy="166" r="44" stroke={accent} strokeWidth="1" strokeDasharray="4 4" opacity="0.75" />
          <polygon points="116,164 162,144 206,124 180,174 208,196 156,178 124,208 144,168" strokeWidth="1.8" strokeLinejoin="round" />
          <line x1="162" y1="144" x2="156" y2="178" stroke={accent} strokeWidth="1.2" />
          <text x="160" y="234" textAnchor="middle" fill={ink} stroke="none" fontFamily="Cormorant Garamond, serif" fontSize="13" letterSpacing="5">
            TSURU
          </text>
          <text x="160" y="246" textAnchor="middle" fill={ink} stroke="none" fontFamily="JetBrains Mono, monospace" fontSize="5.5" opacity="0.7" letterSpacing="2.8">
            KYOTO ATELIER
          </text>
        </g>
      );

    case 'y2k-angel':
      return (
        <g fill="none" stroke={ink}>
          <path d="M148 168 Q112 128 96 144 Q120 162 146 180" strokeWidth="1.9" />
          <path d="M144 178 Q116 154 106 168 Q126 180 148 190" stroke={accent} strokeWidth="1.3" />
          <path d="M172 168 Q208 128 224 144 Q200 162 174 180" strokeWidth="1.9" />
          <path d="M176 178 Q204 154 214 168 Q194 180 172 190" stroke={accent} strokeWidth="1.3" />
          <path d="M160 124 L167 162 L202 170 L167 178 L160 216 L153 178 L118 170 L153 162 Z" fill={ink} stroke="none" />
          <circle cx="160" cy="170" r="6" fill={accent} stroke="none" />
          <text x="160" y="242" textAnchor="middle" fill={ink} stroke="none" fontFamily="Archivo, sans-serif" fontSize="9.5" fontWeight="800" letterSpacing="4.5">
            SERAPH 2000
          </text>
        </g>
      );

    case 'velvet-type':
      return (
        <g fill={ink}>
          <text x="160" y="156" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="29" fontStyle="italic" fontWeight="600" letterSpacing="2">
            Poésie
          </text>
          <text x="160" y="182" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="16" fontWeight="500" letterSpacing="5">
            NOCTURNE
          </text>
          <line x1="120" y1="196" x2="200" y2="196" stroke={accent} strokeWidth="1.4" />
          <text x="160" y="216" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="6" letterSpacing="3" opacity="0.8">
            FELLOW FEMME · EDITION 06
          </text>
        </g>
      );

    case 'aura-wave':
      return (
        <g fill="none" stroke={ink}>
          <rect x="112" y="122" width="96" height="106" strokeWidth="1" opacity="0.55" />
          <path d="M112 152 Q136 130 160 152 T208 152" strokeWidth="2.2" />
          <path d="M112 168 Q136 146 160 168 T208 168" stroke={accent} strokeWidth="2" />
          <path d="M112 184 Q136 162 160 184 T208 184" strokeWidth="1.4" opacity="0.8" />
          <path d="M112 200 Q136 178 160 200 T208 200" stroke={accent} strokeWidth="1" opacity="0.6" />
          <text x="160" y="246" textAnchor="middle" fill={ink} stroke="none" fontFamily="Archivo, sans-serif" fontSize="10.5" fontWeight="700" letterSpacing="5">
            AURA FLOW
          </text>
        </g>
      );

    case 'galaxy-orbit':
    default:
      return (
        <g fill="none" stroke={ink}>
          <circle cx="160" cy="172" r="44" strokeWidth="1.1" opacity="0.7" />
          <ellipse cx="160" cy="172" rx="68" ry="18" transform="rotate(-16 160 172)" stroke={accent} strokeWidth="1.8" />
          <circle cx="220" cy="154" r="4.5" fill={accent} stroke="none" />
          <circle cx="160" cy="172" r="14" strokeWidth="1.5" />
          <text
            x="160"
            y="242"
            textAnchor="middle"
            fill={ink}
            stroke="none"
            fontFamily="Archivo, sans-serif"
            fontSize="9"
            fontWeight="700"
            letterSpacing="4.5"
          >
            GALAXY EDITION
          </text>
        </g>
      );
  }
}
