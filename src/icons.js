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
