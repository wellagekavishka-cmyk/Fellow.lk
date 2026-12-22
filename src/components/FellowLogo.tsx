/**
 * Official FELLOW Streetwear Brand Logo.
 * Faithfully renders the luxury slashed-'F' serif monogram, widely tracked
 * FELLOW wordmark, hairline rule, PREMIUM APPAREL, and — EST. 2026 —.
 */

export function FellowMonogramMark({
  size = 28,
  color = '#FFFFFF',
  className = '',
}: {
  size?: number;
  color?: string;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 76"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Classic high-contrast serif capital F with diagonal editorial slash */}
      <path
        d="M15 8H50L51 20H49.4C48.4 13.8 45.8 11.2 38.8 11.2H27.8V36H36.6C42 36 44.2 33.8 45.2 28.4H46.8V46.6H45.2C44.2 41.2 42 39 36.6 39H27.8V60.2C27.8 65.4 29.4 66.8 34.4 67.4V69H14.6V67.4C19.6 66.8 21.2 65.4 21.2 60.2V16.8C21.2 11.6 19.6 10.2 14.6 9.6V8H15Z"
        fill={color}
      />
      {/* Signature diagonal slash cutting through the F stem like the official emblem */}
      <path
        d="M11.5 45.5L36.5 29.5"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="square"
      />
    </svg>
  );
}

export function FellowLogo({
  className = '',
  compact = false,
  variant = 'horizontal',
  color = '#FFFFFF',
}: {
  className?: string;
  compact?: boolean;
  variant?: 'horizontal' | 'stacked';
  color?: string;
}) {
  if (variant === 'stacked') {
    return (
      <div className={`inline-flex flex-col items-center select-none text-center ${className}`}>
        <FellowMonogramMark size={compact ? 42 : 56} color={color} />
        <span
          className="mt-3 font-serif font-normal tracking-[0.34em] pl-[0.34em] leading-none"
          style={{
            color,
            fontSize: compact ? '24px' : '32px',
            fontFamily: "'Cormorant Garamond', 'Playfair Display', Georgia, serif",
          }}
        >
          FELLOW
        </span>
        <span
          className="block my-3.5"
          style={{ width: compact ? 38 : 48, height: 1, backgroundColor: color, opacity: 0.72 }}
        />
        <span
          className="uppercase tracking-[0.3em] pl-[0.3em] font-light leading-none"
          style={{
            color,
            fontSize: compact ? '9px' : '11px',
            opacity: 0.88,
            fontFamily: "'Manrope', sans-serif",
          }}
        >
          Premium Apparel
        </span>
        <span
          className="mt-2.5 flex items-center gap-2 uppercase tracking-[0.26em] leading-none"
          style={{
            color,
            fontSize: compact ? '8px' : '9px',
            opacity: 0.7,
            fontFamily: "'Manrope', sans-serif",
          }}
        >
          <span className="inline-block w-3 h-[1px]" style={{ backgroundColor: color }} />
          EST. 2026
          <span className="inline-block w-3 h-[1px]" style={{ backgroundColor: color }} />
        </span>
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <FellowMonogramMark size={compact ? 22 : 26} color={color} />
      <span className="flex flex-col leading-none">
        <span
          className="font-normal tracking-[0.26em] text-[18px]"
          style={{
            color,
            fontFamily: "'Cormorant Garamond', 'Playfair Display', Georgia, serif",
          }}
        >
          FELLOW
        </span>
        {!compact && (
          <span
            className="text-[7px] uppercase tracking-[0.32em] mt-0.5 opacity-60"
            style={{ color, fontFamily: "'Manrope', sans-serif" }}
          >
            Est. 2026
          </span>
        )}
      </span>
    </span>
  );
}

/**
 * Produces a crisp transparent SVG data URL of the official FELLOW emblem
 * for stamping directly onto the 3D T-shirt Design Studio canvas and print exports.
 */
export function getOfficialFellowLogoDataUrl(
  mode: 'monogram' | 'stacked' | 'wordmark' = 'stacked',
  color = '#FFFFFF',
): string {
  const safeColor = encodeURIComponent(color);
  let svg = '';
  if (mode === 'monogram') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="600" viewBox="0 0 64 76">
      <path d="M15 8H50L51 20H49.4C48.4 13.8 45.8 11.2 38.8 11.2H27.8V36H36.6C42 36 44.2 33.8 45.2 28.4H46.8V46.6H45.2C44.2 41.2 42 39 36.6 39H27.8V60.2C27.8 65.4 29.4 66.8 34.4 67.4V69H14.6V67.4C19.6 66.8 21.2 65.4 21.2 60.2V16.8C21.2 11.6 19.6 10.2 14.6 9.6V8H15Z" fill="${safeColor}"/>
      <path d="M12.5 41.5L47.5 19.5" stroke="${safeColor}" stroke-width="3.2" stroke-linecap="square"/>
    </svg>`;
  } else if (mode === 'wordmark') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="240" viewBox="0 0 900 240">
      <text x="450" y="135" text-anchor="middle" fill="${safeColor}" font-family="Georgia, 'Times New Roman', serif" font-size="112" letter-spacing="36">FELLOW</text>
      <text x="450" y="192" text-anchor="middle" fill="${safeColor}" opacity="0.78" font-family="Arial, sans-serif" font-size="22" letter-spacing="12">— EST. 2026 —</text>
    </svg>`;
  } else {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="680" viewBox="0 0 760 680">
      <g transform="translate(312, 54) scale(2.12)">
        <path d="M15 8H50L51 20H49.4C48.4 13.8 45.8 11.2 38.8 11.2H27.8V36H36.6C42 36 44.2 33.8 45.2 28.4H46.8V46.6H45.2C44.2 41.2 42 39 36.6 39H27.8V60.2C27.8 65.4 29.4 66.8 34.4 67.4V69H14.6V67.4C19.6 66.8 21.2 65.4 21.2 60.2V16.8C21.2 11.6 19.6 10.2 14.6 9.6V8H15Z" fill="${safeColor}"/>
        <path d="M12.5 41.5L47.5 19.5" stroke="${safeColor}" stroke-width="3.2" stroke-linecap="square"/>
      </g>
      <text x="380" y="346" text-anchor="middle" fill="${safeColor}" font-family="Georgia, 'Times New Roman', serif" font-size="108" letter-spacing="34">FELLOW</text>
      <line x1="322" y1="418" x2="438" y2="418" stroke="${safeColor}" stroke-width="2.5" opacity="0.8"/>
      <text x="380" y="492" text-anchor="middle" fill="${safeColor}" font-family="Arial, sans-serif" font-size="28" letter-spacing="11" opacity="0.92">PREMIUM APPAREL</text>
      <line x1="252" y1="564" x2="292" y2="564" stroke="${safeColor}" stroke-width="2" opacity="0.72"/>
      <text x="380" y="572" text-anchor="middle" fill="${safeColor}" font-family="Arial, sans-serif" font-size="22" letter-spacing="9" opacity="0.78">EST. 2026</text>
      <line x1="468" y1="564" x2="508" y2="564" stroke="${safeColor}" stroke-width="2" opacity="0.72"/>
    </svg>`;
  }
  return `data:image/svg+xml;charset=utf-8,${svg.replace(/\n\s+/g, ' ').replace(/#/g, '%23')}`;
}
