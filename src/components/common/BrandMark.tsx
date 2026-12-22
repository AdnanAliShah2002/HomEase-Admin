import React from 'react';

export type HomEaseBrandVariant = 'standard' | 'reversed' | 'monochrome';

interface BrandMarkProps {
  size?: number;
  variant?: HomEaseBrandVariant;
  monochromeColor?: string;
  tile?: boolean;
  className?: string;
}

/**
 * Exact HomEase Brand Kit vector home symbol (240x240 viewBox).
 * Colors follow Brand Kit tokens: Evergreen #153C30, Warm Ivory #FAF9F5, Apricot #FF9368.
 */
export const HomEaseBrandMark: React.FC<BrandMarkProps> = ({
  size = 36,
  variant = 'standard',
  monochromeColor = '#153C30',
  tile = false,
  className = '',
}) => {
  const primaryFill =
    variant === 'standard'
      ? '#153C30'
      : variant === 'reversed'
      ? '#FAF9F5'
      : monochromeColor;
  const accentFill =
    variant === 'monochrome' ? monochromeColor : '#FF9368';

  const svg = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 240 240"
      width={tile ? Math.round(size * 0.72) : size}
      height={tile ? Math.round(size * 0.72) : size}
      aria-hidden="true"
      className={tile ? '' : className}
    >
      <path
        d="M24 119 V106 Q24 93 35 83 L105 24 Q120 11 135 24 L178 61 C177 85 156 104 121 105 C84 106 53 97 24 119 Z"
        fill={primaryFill}
      />
      <path
        d="M24 128 C52 107 82 114 118 114 C151 114 168 139 168 172 V214 H148 V170 C148 154 135 141 120 141 C105 141 92 154 92 170 V214 H51 Q24 214 24 187 Z"
        fill={primaryFill}
      />
      <path
        d="M185 66 L205 83 Q216 93 216 106 V187 Q216 214 189 214 H175 V172 C175 140 155 118 132 111 C158 104 181 88 185 66 Z"
        fill={accentFill}
      />
    </svg>
  );

  if (!tile) {
    return svg;
  }

  return (
    <span
      style={{ width: size, height: size }}
      className={`inline-flex items-center justify-center rounded-xl bg-[#153C30] shrink-0 shadow-sm ${className}`}
    >
      {svg}
    </span>
  );
};

interface WordmarkProps {
  height?: number;
  color?: string;
  className?: string;
}

const WORDMARK_GLYPHS = [
  {
    transform: 'translate(49.1057 242) scale(0.0466825 -0.0466825)',
    d: 'M78 0 Q62 0 62 16 V686 Q62 702 78 702 H215 Q231 702 231 686 V428 H501 V686 Q501 702 517 702 H654 Q670 702 670 686 V16 Q670 0 654 0 H517 Q501 0 501 16 V283 H231 V16 Q231 0 215 0 Z',
  },
  {
    transform: 'translate(82.4837 242) scale(0.0466825 -0.0466825)',
    d: 'M28 279Q28 365 66.0 430.5Q104 496 170.0 531.0Q236 566 318 566Q400 566 466.0 531.0Q532 496 570.0 430.5Q608 365 608 279Q608 193 569.5 127.5Q531 62 464.5 27.0Q398 -8 316 -8Q234 -8 168.5 27.0Q103 62 65.5 127.0Q28 192 28 279ZM434 279Q434 346 400.5 382.0Q367 418 318 418Q268 418 235.0 382.5Q202 347 202 279Q202 212 234.5 176.0Q267 140 316 140Q365 140 399.5 176.0Q434 212 434 279Z',
  },
  {
    transform: 'translate(111.3802 242) scale(0.0466825 -0.0466825)',
    d: 'M1001 326V0H831V303Q831 357 802.5 386.5Q774 416 724 416Q674 416 645.5 386.5Q617 357 617 303V0H447V303Q447 357 418.5 386.5Q390 416 340 416Q290 416 261.5 386.5Q233 357 233 303V0H62V558H233V488Q259 523 301.0 543.5Q343 564 396 564Q459 564 508.5 537.0Q558 510 586 460Q615 506 665.0 535.0Q715 564 774 564Q878 564 939.5 501.0Q1001 438 1001 326Z',
  },
  {
    transform: 'translate(160.4435 242) scale(0.0466825 -0.0466825)',
    d: 'M78 0 Q62 0 62 16 V686 Q62 702 78 702 H477 Q493 702 493 686 V579 Q493 563 477 563 H231 V419 H438 Q454 419 454 403 V310 Q454 294 438 294 H231 V139 H477 Q493 139 493 123 V16 Q493 0 477 0 Z',
  },
  {
    transform: 'translate(184.4850 242) scale(0.0466825 -0.0466825)',
    d: 'M274 566Q333 566 377.5 542.0Q422 518 446 479V558H617V0H446V79Q421 40 376.5 16.0Q332 -8 273 -8Q205 -8 149.0 27.5Q93 63 60.5 128.5Q28 194 28 280Q28 366 60.5 431.0Q93 496 149.0 531.0Q205 566 274 566ZM324 417Q273 417 237.5 380.5Q202 344 202 280Q202 216 237.5 178.5Q273 141 324 141Q375 141 410.5 178.0Q446 215 446 279Q446 343 410.5 380.0Q375 417 324 417Z',
  },
  {
    transform: 'translate(215.2488 242) scale(0.0466825 -0.0466825)',
    d: 'M32 183H201Q204 154 228.0 136.0Q252 118 287 118Q319 118 336.5 130.5Q354 143 354 163Q354 187 329.0 198.5Q304 210 248 224Q188 238 148.0 253.5Q108 269 79.0 302.5Q50 336 50 393Q50 441 76.5 480.5Q103 520 154.5 543.0Q206 566 277 566Q382 566 442.5 514.0Q503 462 512 376H354Q350 405 328.5 422.0Q307 439 272 439Q242 439 226.0 427.5Q210 416 210 396Q210 372 235.5 360.0Q261 348 315 336Q377 320 416.0 304.5Q455 289 484.5 254.5Q514 220 515 162Q515 113 487.5 74.5Q460 36 408.5 14.0Q357 -8 289 -8Q216 -8 159.0 17.0Q102 42 69.0 85.5Q36 129 32 183Z',
  },
  {
    transform: 'translate(240.5507 242) scale(0.0466825 -0.0466825)',
    d: 'M585 238H198Q202 186 231.5 158.5Q261 131 304 131Q368 131 393 185H575Q561 130 524.5 86.0Q488 42 433.0 17.0Q378 -8 310 -8Q228 -8 164.0 27.0Q100 62 64.0 127.0Q28 192 28 279Q28 366 63.5 431.0Q99 496 163.0 531.0Q227 566 310 566Q391 566 454.0 532.0Q517 498 552.5 435.0Q588 372 588 288Q588 264 585 238ZM413 333Q413 377 383.0 403.0Q353 429 308 429Q265 429 235.5 404.0Q206 379 199 333Z',
  },
];

/**
 * Exact custom geometric HomEase wordmark from HomEase-Brand-Kit/homease-lockup.svg.
 */
export const HomEaseWordmark: React.FC<WordmarkProps> = ({
  height = 18,
  color = '#153C30',
  className = '',
}) => {
  const aspect = 216 / 33.143;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="52 209.23 216 33.143"
      width={height * aspect}
      height={height}
      role="img"
      aria-label="HomEase"
      className={className}
    >
      {WORDMARK_GLYPHS.map((glyph, idx) => (
        <path key={idx} d={glyph.d} transform={glyph.transform} fill={color} />
      ))}
    </svg>
  );
};
