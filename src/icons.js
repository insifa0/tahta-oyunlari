const ICONS = {
  cube: () => `
    <svg viewBox="0 0 220 130" class="card-svg" aria-hidden="true">
      <!-- Warm wooden/toy floor grid -->
      <g stroke="rgba(45,27,14,0.28)" stroke-width="1.3" fill="none">
        <polygon points="110,118 42,84 110,50 178,84" fill="rgba(255,255,255,0.42)" />
        <line x1="65" y1="73" x2="133" y2="107" />
        <line x1="87" y1="62" x2="155" y2="96" />
        <line x1="65" y1="96" x2="133" y2="62" />
        <line x1="87" y1="107" x2="155" y2="73" />
      </g>
      <!-- Top sunshine yellow cube -->
      <g transform="translate(88, 16)">
        <polygon points="22,0 44,11 22,22 0,11" fill="#FEF08A" stroke="#2D1B0E" stroke-width="1.6" />
        <polygon points="0,11 22,22 22,46 0,35" fill="#FACC15" stroke="#2D1B0E" stroke-width="1.6" />
        <polygon points="44,11 22,22 22,46 44,35" fill="#CA8A04" stroke="#2D1B0E" stroke-width="1.6" />
      </g>
      <!-- Left cherry coral cube -->
      <g transform="translate(66, 38)">
        <polygon points="22,0 44,11 22,22 0,11" fill="#FDA4AF" stroke="#2D1B0E" stroke-width="1.6" />
        <polygon points="0,11 22,22 22,46 0,35" fill="#FF3B5C" stroke="#2D1B0E" stroke-width="1.6" />
        <polygon points="44,11 22,22 22,46 44,35" fill="#BE123C" stroke="#2D1B0E" stroke-width="1.6" />
      </g>
      <!-- Right lavender purple cube -->
      <g transform="translate(110, 38)">
        <polygon points="22,0 44,11 22,22 0,11" fill="#DDD6FE" stroke="#2D1B0E" stroke-width="1.6" />
        <polygon points="0,11 22,22 22,46 0,35" fill="#A78BFA" stroke="#2D1B0E" stroke-width="1.6" />
        <polygon points="44,11 22,22 22,46 44,35" fill="#6D28D9" stroke="#2D1B0E" stroke-width="1.6" />
      </g>
      <!-- Front grass green cube -->
      <g transform="translate(88, 50)">
        <polygon points="22,0 44,11 22,22 0,11" fill="#86EFAC" stroke="#2D1B0E" stroke-width="1.6" />
        <polygon points="0,11 22,22 22,46 0,35" fill="#22C55E" stroke="#2D1B0E" stroke-width="1.6" />
        <polygon points="44,11 22,22 22,46 44,35" fill="#15803D" stroke="#2D1B0E" stroke-width="1.6" />
      </g>
    </svg>
  `,
  cubeNet: () => `
    <svg viewBox="0 0 220 130" class="card-svg" aria-hidden="true">
      <g transform="translate(56, 12)" stroke="#2D1B0E" stroke-width="2">
        <!-- Cross-shaped colorful cube net -->
        <rect x="28" y="0" width="26" height="26" rx="4" fill="#8B5CF6" />
        <rect x="0" y="26" width="26" height="26" rx="4" fill="#F59E0B" />
        <rect x="28" y="26" width="26" height="26" rx="4" fill="#06B6D4" />
        <rect x="56" y="26" width="26" height="26" rx="4" fill="#22C55E" />
        <rect x="84" y="26" width="26" height="26" rx="4" fill="#FACC15" />
        <rect x="28" y="52" width="26" height="26" rx="4" fill="#FF3B5C" />
        <!-- Fold dashed lines -->
        <line x1="28" y1="26" x2="54" y2="26" stroke="#FFFFFF" stroke-width="1.5" stroke-dasharray="3,2" />
        <line x1="28" y1="52" x2="54" y2="52" stroke="#FFFFFF" stroke-width="1.5" stroke-dasharray="3,2" />
      </g>
    </svg>
  `,
  rotate: () => `
    <svg viewBox="0 0 220 130" class="card-svg" aria-hidden="true">
      <!-- 3x3 colorful L-pattern -->
      <g transform="translate(74, 29)" stroke="#2D1B0E" stroke-width="2">
        <rect x="0" y="0" width="22" height="22" rx="4" fill="#C084FC" />
        <rect x="24" y="0" width="22" height="22" rx="4" fill="#FFFFFF" />
        <rect x="48" y="0" width="22" height="22" rx="4" fill="#FFFFFF" />
        <rect x="0" y="24" width="22" height="22" rx="4" fill="#C084FC" />
        <rect x="24" y="24" width="22" height="22" rx="4" fill="#FFFFFF" />
        <rect x="48" y="24" width="22" height="22" rx="4" fill="#FFFFFF" />
        <rect x="0" y="48" width="22" height="22" rx="4" fill="#EC4899" />
        <rect x="24" y="48" width="22" height="22" rx="4" fill="#EC4899" />
        <rect x="48" y="48" width="22" height="22" rx="4" fill="#FACC15" />
      </g>
      <!-- Curved CW/CCW rotation arrows -->
      <path d="M56 46 A42 42 0 0 0 58 88" fill="none" stroke="#2D1B0E" stroke-width="4" stroke-linecap="round" />
      <polygon points="52,38 64,45 52,52" fill="#FACC15" stroke="#2D1B0E" stroke-width="1.6" />
      <path d="M164 46 A42 42 0 0 1 162 88" fill="none" stroke="#2D1B0E" stroke-width="4" stroke-linecap="round" />
      <polygon points="168,94 156,87 168,80" fill="#4ADE80" stroke="#2D1B0E" stroke-width="1.6" />
    </svg>
  `,
  paperFold: () => `
    <svg viewBox="0 0 220 130" class="card-svg" aria-hidden="true">
      <!-- Folded paper sheet -->
      <g transform="translate(64, 16)">
        <rect x="0" y="0" width="92" height="96" rx="8" fill="#FFFBEB" stroke="#2D1B0E" stroke-width="2.4" />
        <!-- Folded right half tint -->
        <rect x="46" y="0" width="46" height="96" rx="4" fill="#FED7AA" opacity="0.65" />
        <!-- Dashed crease line -->
        <line x1="46" y1="4" x2="46" y2="92" stroke="#EA580C" stroke-width="2.4" stroke-dasharray="6,4" />
        <!-- Symmetric cutout notches -->
        <polygon points="46,28 32,42 46,56 60,42" fill="#FF3B5C" stroke="#2D1B0E" stroke-width="1.8" />
        <circle cx="23" cy="72" r="8" fill="#2D1B0E" opacity="0.18" />
        <circle cx="69" cy="72" r="8" fill="#2D1B0E" opacity="0.18" />
        <!-- Sparkle -->
        <path d="M84 14 L88 22 L96 26 L88 30 L84 38 L80 30 L72 26 L80 22 Z" fill="#FACC15" stroke="#2D1B0E" stroke-width="1.5" />
      </g>
    </svg>
  `,
  grid: (accent = '#4ADE80', secondary = '#FB923C') => `
    <svg viewBox="0 0 220 130" class="card-svg" aria-hidden="true">
      <g transform="translate(65, 20)" stroke="#2D1B0E" stroke-width="1.8">
        <rect x="0" y="0" width="28" height="28" rx="6" fill="${accent}" />
        <rect x="31" y="0" width="28" height="28" rx="6" fill="#FACC15" />
        <rect x="62" y="0" width="28" height="28" rx="6" fill="#FFFFFF" />
        <rect x="0" y="31" width="28" height="28" rx="6" fill="${secondary}" />
        <rect x="31" y="31" width="28" height="28" rx="6" fill="#FF3B5C" />
        <rect x="62" y="31" width="28" height="28" rx="6" fill="#F472B6" />
        <rect x="0" y="62" width="28" height="28" rx="6" fill="#FFFFFF" />
        <rect x="31" y="62" width="28" height="28" rx="6" fill="#A78BFA" />
        <rect x="62" y="62" width="28" height="28" rx="6" fill="${accent}" />
      </g>
    </svg>
  `,
  math: (accent = '#4ADE80', secondary = '#FF3B5C') => `
    <svg viewBox="0 0 220 130" class="card-svg" aria-hidden="true">
      <g transform="translate(46, 28)">
        <rect x="0" y="0" width="54" height="54" rx="14" fill="${accent}" stroke="#2D1B0E" stroke-width="2" />
        <path d="M16 27 H38 M27 16 V38" stroke="#2D1B0E" stroke-width="5" stroke-linecap="round" />
        <rect x="70" y="16" width="54" height="54" rx="14" fill="${secondary}" stroke="#2D1B0E" stroke-width="2" />
        <path d="M86 35 L108 51 M108 35 L86 51" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" />
      </g>
    </svg>
  `,
  puzzle: (accent = '#A78BFA', secondary = '#FACC15') => `
    <svg viewBox="0 0 220 130" class="card-svg" aria-hidden="true">
      <g transform="translate(68, 22)" stroke="#2D1B0E" stroke-width="2">
        <path d="M0,12 H36 A10,10 0 1 1 52,12 H84 V44 A10,10 0 1 1 84,60 V90 H0 Z" fill="${accent}" />
        <circle cx="42" cy="48" r="14" fill="${secondary}" />
      </g>
    </svg>
  `,
  spark: (accent = '#FACC15', secondary = '#F97316') => `
    <svg viewBox="0 0 220 130" class="card-svg" aria-hidden="true">
      <path d="M110 18 L124 52 L160 65 L124 78 L110 112 L96 78 L60 65 L96 52 Z" fill="${accent}" stroke="#2D1B0E" stroke-width="2.2" />
    </svg>
  `,
};

export function renderAppIcon(iconName, accent, secondary) {
  const renderer = ICONS[iconName] || ICONS.spark;
  return renderer(accent, secondary);
}
