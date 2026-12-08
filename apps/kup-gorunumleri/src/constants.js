export const GRID_SIZE = 7;
export const GRID_MIN = -3;
export const GRID_MAX = 3;
export const Y_MIN = 0;
export const Y_MAX = 6;

export const COLORS = [
  { hex: '#00d4ff', name: 'Turkuaz' },
  { hex: '#ff5c6c', name: 'Kırmızı' },
  { hex: '#4ade80', name: 'Yeşil' },
  { hex: '#f472b6', name: 'Pembe' },
  { hex: '#facc15', name: 'Sarı' },
  { hex: '#a78bfa', name: 'Mor' },
  { hex: '#fb923c', name: 'Turuncu' },
];

export const DICE_COLOR_ID = 'dice';

// BoxGeometry material order: +x (right), -x (left), +y (top), -y (bottom), +z (front), -z (back)
export const DICE_FACES = [
  { viewId: 'right', color: '#10B981', pips: 3, name: 'Sağ (3)' },
  { viewId: 'left', color: '#3B82F6', pips: 4, name: 'Sol (4)' },
  { viewId: 'top', color: '#FACC15', pips: 2, name: 'Üst (2)' },
  { viewId: 'bottom', color: '#A855F7', pips: 5, name: 'Alt (5)' },
  { viewId: 'front', color: '#FF3B5C', pips: 1, name: 'Ön (1)' },
  { viewId: 'back', color: '#FB923C', pips: 6, name: 'Arka (6)' },
];

export const DICE_FACE_BY_VIEW = Object.fromEntries(DICE_FACES.map((f) => [f.viewId, f]));

export const VIEWS = [
  {
    id: 'front',
    label: 'Ön',
    badgeColor: '#FF3B5C',
    direction: [0, 0, 1],
    axisLabels: { top: 'ÜST', bottom: 'ALT', left: 'SOL', right: 'SAĞ' },
  },
  {
    id: 'back',
    label: 'Arka',
    badgeColor: '#8B5CF6',
    direction: [0, 0, -1],
    axisLabels: { top: 'ÜST', bottom: 'ALT', left: 'SAĞ', right: 'SOL' },
  },
  {
    id: 'right',
    label: 'Sağ',
    badgeColor: '#10B981',
    direction: [1, 0, 0],
    axisLabels: { top: 'ÜST', bottom: 'ALT', left: 'ÖN', right: 'ARKA' },
  },
  {
    id: 'left',
    label: 'Sol',
    badgeColor: '#F59E0B',
    direction: [-1, 0, 0],
    axisLabels: { top: 'ÜST', bottom: 'ALT', left: 'ARKA', right: 'ÖN' },
  },
  {
    id: 'top',
    label: 'Üst',
    badgeColor: '#06B6D4',
    direction: [0, 1, 0],
    axisLabels: { top: 'ARKA', bottom: 'ÖN', left: 'SOL', right: 'SAĞ' },
  },
  {
    id: 'bottom',
    label: 'Alt',
    badgeColor: '#EC4899',
    direction: [0, -1, 0],
    axisLabels: { top: 'ÖN', bottom: 'ARKA', left: 'SOL', right: 'SAĞ' },
  },
];

export const VIEW_MAP = Object.fromEntries(VIEWS.map((v) => [v.id, v]));
