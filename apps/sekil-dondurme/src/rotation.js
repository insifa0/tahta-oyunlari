export const PAINT_COLORS = [
  { hex: '#FF3B5C', name: 'Kırmızı' },
  { hex: '#FACC15', name: 'Sarı' },
  { hex: '#22C55E', name: 'Yeşil' },
  { hex: '#06B6D4', name: 'Turkuaz' },
  { hex: '#8B5CF6', name: 'Mor' },
  { hex: '#FB923C', name: 'Turuncu' },
  { hex: '#2D1B0E', name: 'Koyu' },
];

export const PAINT_CANVAS_COLORS = [
  { hex: '#FF3B5C', name: 'Kırmızı' },
  { hex: '#EC4899', name: 'Pembe' },
  { hex: '#FB923C', name: 'Turuncu' },
  { hex: '#FACC15', name: 'Sarı' },
  { hex: '#22C55E', name: 'Yeşil' },
  { hex: '#84CC16', name: 'Açık Yeşil' },
  { hex: '#06B6D4', name: 'Turkuaz' },
  { hex: '#3B82F6', name: 'Mavi' },
  { hex: '#1E3A8A', name: 'Lacivert' },
  { hex: '#8B5CF6', name: 'Mor' },
  { hex: '#2D1B0E', name: 'Siyah' },
  { hex: '#9CA3AF', name: 'Gri' },
  { hex: '#FFFFFF', name: 'Beyaz' },
];

export const QUICK_ANGLES = [15, 30, 45, 60, 90, 120, 180];
export const MAX_STEPS = 5;

export const PRESET_PATTERNS = [
  {
    id: 'l_shape',
    name: 'L-Şekli',
    grid: [
      ['#8B5CF6', null, null],
      ['#8B5CF6', null, null],
      ['#FF3B5C', '#FF3B5C', '#FACC15'],
    ],
  },
  {
    id: 'arrow',
    name: 'Ok İşareti',
    grid: [
      [null, '#22C55E', null],
      ['#22C55E', '#22C55E', '#22C55E'],
      [null, '#FACC15', null],
    ],
  },
  {
    id: 'stairs',
    name: 'Merdiven',
    grid: [
      ['#06B6D4', null, null],
      ['#06B6D4', '#22C55E', null],
      ['#06B6D4', '#22C55E', '#FB923C'],
    ],
  },
  {
    id: 't_block',
    name: 'T-Blok',
    grid: [
      ['#FF3B5C', '#FF3B5C', '#FF3B5C'],
      [null, '#FACC15', null],
      [null, '#FACC15', null],
    ],
  },
  {
    id: 'cat',
    name: 'Sevimli Kedi',
    grid: [
      ['#FB923C', null, '#FB923C'],
      ['#FACC15', '#2D1B0E', '#FACC15'],
      [null, '#FF3B5C', null],
    ],
  },
  {
    id: 'corner_star',
    name: 'Köşe Yıldızı',
    grid: [
      ['#FACC15', '#06B6D4', null],
      ['#06B6D4', null, null],
      [null, null, '#8B5CF6'],
    ],
  },
];

export function createEmptyGrid() {
  return [
    [null, null, null],
    [null, null, null],
    [null, null, null],
  ];
}

export function cloneGrid(grid) {
  return grid.map((row) => [...row]);
}

export function rotateGridCW(grid) {
  const next = createEmptyGrid();
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      next[c][2 - r] = grid[r][c];
    }
  }
  return next;
}

export function rotateGridCCW(grid) {
  const next = createEmptyGrid();
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      next[2 - c][r] = grid[r][c];
    }
  }
  return next;
}

export function flipGridHorizontal(grid) {
  return grid.map((row) => [...row].reverse());
}

export function flipGridVertical(grid) {
  return [...grid].reverse().map((row) => [...row]);
}

export function normalizeAngle(deg) {
  return ((deg % 360) + 360) % 360;
}

/**
 * Appends a rotation delta step to a rotation chain, capped at MAX_STEPS (5).
 */
export function appendRotationStep(steps, deltaDeg) {
  if (steps.length >= MAX_STEPS) return steps;
  const prevTotal = steps.length > 0 ? steps[steps.length - 1].cumulativeAngle : 0;
  const cumulativeAngle = prevTotal + deltaDeg;
  return [
    ...steps,
    {
      stepIndex: steps.length + 1,
      deltaDeg,
      cumulativeAngle,
      normalizedAngle: normalizeAngle(cumulativeAngle),
    },
  ];
}

/**
 * Returns the 4 rotational symmetry points (0°, 90°, 180°, 270° CW)
 * around the center of a square canvas of given size.
 */
export function getFourWayRotatedPoints(x, y, size) {
  const half = size / 2;
  const dx = x - half;
  const dy = y - half;
  return [
    { x: half + dx, y: half + dy },
    { x: half - dy, y: half + dx },
    { x: half - dx, y: half - dy },
    { x: half + dy, y: half - dx },
  ];
}
