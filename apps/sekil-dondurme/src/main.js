import './styles.css';
import {
  MAX_STEPS,
  PAINT_CANVAS_COLORS,
  PAINT_COLORS,
  PRESET_PATTERNS,
  QUICK_ANGLES,
  appendRotationStep,
  cloneGrid,
  createEmptyGrid,
  getFourWayRotatedPoints,
  normalizeAngle,
} from './rotation.js';
import { isMuted, playClick, playRotate, setMuted } from '../../../src/shared/sound.js';

function el(tag, className, textContent) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent !== undefined) node.textContent = textContent;
  return node;
}

const SAMPLE_IMAGE_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
    <rect width="300" height="300" fill="#FFF8E7"/>
    <polygon points="150,35 230,130 180,130 180,255 120,255 120,130 70,130" fill="#FF3B5C" stroke="#2D1B0E" stroke-width="8"/>
    <circle cx="220" cy="68" r="26" fill="#FACC15" stroke="#2D1B0E" stroke-width="6"/>
    <rect x="42" y="205" width="44" height="44" rx="10" fill="#22C55E" stroke="#2D1B0E" stroke-width="6"/>
  </svg>
`);

function init() {
  const root = document.getElementById('app');
  if (!root) return;

  const state = {
    mode: 'grid', // 'grid' | 'image' | 'paint'
    grid: cloneGrid(PRESET_PATTERNS[0].grid),
    paintColor: PAINT_COLORS[0].hex,
    selectedDegree: 90,
    steps: [], // Array of { stepIndex, deltaDeg, cumulativeAngle, normalizedAngle }
    inspectedStep: null, // null = live latest step, 0 = initial 0°, or 1..steps.length
    showGhost: true,
    showImageGrid: false, // Default OFF so uploaded/pasted images stay clean
    imageSrc: null,
    flipX: false,
    flipY: false,
    // Paint (4-quadrant 90° symmetry) state
    paintTool: 'pen', // 'pen' | 'brush' | 'bucket' | 'eraser'
    paintBrushSize: 'md', // 'sm' | 'md' | 'lg'
    paintDrawColor: PAINT_CANVAS_COLORS[0].hex,
    paintShowGrid: true,
    paintSymmetry: true,
    paintSnapshotUrl: null,
    isStoryboardExpanded: false,
  };

  const shell = el('div', 'app-shell');

  // Top Bar
  const topBar = el('header', 'top-bar');
  const topLeft = el('div', 'top-group');
  const homeBtn = el('a', 'btn-pill', '← Ana Sayfa');
  homeBtn.href = '/';
  topLeft.appendChild(homeBtn);
  topLeft.appendChild(el('span', 'brand-title', 'Şekil Döndürme Atölyesi'));

  const modeGridBtn = el('button', 'btn-pill active', '3×3 Desen');
  modeGridBtn.type = 'button';
  const modePaintBtn = el('button', 'btn-pill', 'Kalemle Çiz (4 Kare)');
  modePaintBtn.type = 'button';
  const modeImageBtn = el('button', 'btn-pill', 'Görsel Yükle / Ctrl+V');
  modeImageBtn.type = 'button';
  topLeft.appendChild(modeGridBtn);
  topLeft.appendChild(modePaintBtn);
  topLeft.appendChild(modeImageBtn);

  const topRight = el('div', 'top-group');
  const anglePill = el('span', 'angle-pill', 'Açı: 0°');
  const ghostBtn = el('button', 'btn-pill active', 'Başlangıç İzi: Açık');
  ghostBtn.type = 'button';
  const soundBtn = el('button', 'btn-pill active', 'Ses Açık');
  soundBtn.type = 'button';
  const fsBtn = el('button', 'btn-pill', 'Tam Ekran');
  fsBtn.type = 'button';

  topRight.appendChild(anglePill);
  topRight.appendChild(ghostBtn);
  topRight.appendChild(soundBtn);
  topRight.appendChild(fsBtn);

  topBar.appendChild(topLeft);
  topBar.appendChild(topRight);
  shell.appendChild(topBar);

  // Top Visual Storyboard Strip (Always visible above workspace!)
  const storyboardCard = el('section', 'storyboard-card');
  const storyboardHead = el('div', 'storyboard-head');
  const storyboardTitle = el(
    'h2',
    'storyboard-title',
    'Döndürme Adımları (0 / 5) — Her Adımı Yan Yana Gör'
  );
  const storyCtrls = el('div', 'top-group');
  const expandStoryBtn = el('button', 'btn-pill', '🔍 Adımları Büyüt');
  expandStoryBtn.type = 'button';
  const popStepBtn = el('button', 'btn-pill', 'Son Adımı Sil');
  popStepBtn.type = 'button';
  const resetStepsBtn = el('button', 'btn-pill', 'Adımları Sıfırla');
  resetStepsBtn.type = 'button';
  storyCtrls.appendChild(expandStoryBtn);
  storyCtrls.appendChild(popStepBtn);
  storyCtrls.appendChild(resetStepsBtn);

  storyboardHead.appendChild(storyboardTitle);
  storyboardHead.appendChild(storyCtrls);
  const storyboardStrip = el('div', 'storyboard-strip');
  storyboardCard.appendChild(storyboardHead);
  storyboardCard.appendChild(storyboardStrip);
  shell.appendChild(storyboardCard);

  // Main Workspace (Left Controls | Center Stage | Right Palette/Presets)
  const workspace = el('div', 'workspace');

  // Left Controls Panel (Angles, Rotate & Mirror)
  const leftPanel = el('aside', 'left-panel');

  leftPanel.appendChild(el('h3', 'panel-section-title', 'Döndürme Açısı'));
  const quickAnglesRow = el('div', 'quick-angles-row');
  const angleChipMap = new Map();

  for (const deg of QUICK_ANGLES) {
    const chip = el('button', 'btn-pill angle-chip', `${deg}°`);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      state.selectedDegree = deg;
      customInput.value = String(deg);
      playClick();
      updateAngleChips();
    });
    quickAnglesRow.appendChild(chip);
    angleChipMap.set(deg, chip);
  }

  const customInput = el('input', 'custom-angle-input');
  customInput.type = 'number';
  customInput.min = '1';
  customInput.max = '360';
  customInput.value = String(state.selectedDegree);
  customInput.setAttribute('aria-label', 'Serbest Derece');
  customInput.addEventListener('input', () => {
    const val = Math.max(1, Math.min(360, Number(customInput.value) || 0));
    if (val > 0) {
      state.selectedDegree = val;
      updateAngleChips();
    }
  });
  quickAnglesRow.appendChild(customInput);
  leftPanel.appendChild(quickAnglesRow);

  const rotateBtns = el('div', 'rotate-buttons');
  const ccwBtn = el('button', 'btn-pill btn-rotate-ccw', '⟲ -90°');
  ccwBtn.type = 'button';
  ccwBtn.title = 'Saat Yönü Tersi';
  const cwBtn = el('button', 'btn-pill btn-rotate-cw', '⟳ +90°');
  cwBtn.type = 'button';
  cwBtn.title = 'Saat Yönü';
  rotateBtns.appendChild(ccwBtn);
  rotateBtns.appendChild(cwBtn);
  leftPanel.appendChild(rotateBtns);

  const limitHint = el(
    'div',
    'limit-hint hidden',
    'En fazla 5 adım eklendi — Sıfırla veya Son Adımı Sil kullanın.'
  );
  leftPanel.appendChild(limitHint);

  const mirrorSectionTitle = el('h3', 'panel-section-title', 'Ayna (Yansıma)');
  mirrorSectionTitle.style.marginTop = '4px';
  leftPanel.appendChild(mirrorSectionTitle);

  const mirrorBtns = el('div', 'mirror-buttons');
  const mirrorHBtn = el('button', 'btn-pill btn-mirror', '⇄ Yatay Ayna');
  mirrorHBtn.type = 'button';
  const mirrorVBtn = el('button', 'btn-pill btn-mirror', '⇅ Dikey Ayna');
  mirrorVBtn.type = 'button';
  mirrorBtns.appendChild(mirrorHBtn);
  mirrorBtns.appendChild(mirrorVBtn);
  leftPanel.appendChild(mirrorBtns);

  // Center Stage Card (clean, unobstructed)
  const stageCard = el('section', 'stage-card');
  const arena = el('div', 'rotate-arena');
  const activeLayer = el('div', 'active-layer');
  const ghostLayer = el('div', 'ghost-layer');
  arena.appendChild(activeLayer);
  arena.appendChild(ghostLayer);
  stageCard.appendChild(arena);

  // Right Side Panel
  const sidePanel = el('aside', 'side-panel');

  // Grid Controls Section
  const gridPanel = el('div');
  gridPanel.appendChild(el('h3', 'panel-section-title', 'Kare Boyama Rengi'));
  const paletteRow = el('div', 'palette-row');
  const swatchMap = new Map();

  for (const c of PAINT_COLORS) {
    const sw = el('button', 'color-swatch');
    sw.type = 'button';
    sw.style.backgroundColor = c.hex;
    sw.title = c.name;
    sw.addEventListener('click', () => {
      state.paintColor = c.hex;
      playClick();
      updatePalette();
    });
    paletteRow.appendChild(sw);
    swatchMap.set(c.hex, sw);
  }
  const clearGridBtn = el('button', 'btn-pill', 'Temizle');
  clearGridBtn.type = 'button';
  clearGridBtn.style.padding = '5px 11px';
  clearGridBtn.style.fontSize = '12px';
  clearGridBtn.addEventListener('click', () => {
    state.grid = createEmptyGrid();
    playClick();
    renderAll();
  });
  paletteRow.appendChild(clearGridBtn);
  gridPanel.appendChild(paletteRow);

  const presetTitle = el('h3', 'panel-section-title', 'Hazır 3×3 Desenler');
  presetTitle.style.marginTop = '14px';
  gridPanel.appendChild(presetTitle);

  const presetsGrid = el('div', 'presets-grid');
  for (const preset of PRESET_PATTERNS) {
    const pBtn = el('button', 'btn-pill', preset.name);
    pBtn.type = 'button';
    pBtn.style.fontSize = '12.5px';
    pBtn.addEventListener('click', () => {
      state.grid = cloneGrid(preset.grid);
      state.steps = [];
      state.inspectedStep = null;
      playClick();
      renderAll();
    });
    presetsGrid.appendChild(pBtn);
  }
  gridPanel.appendChild(presetsGrid);
  sidePanel.appendChild(gridPanel);

  // Image Controls Section
  const imagePanel = el('div', 'hidden');
  imagePanel.appendChild(el('h3', 'panel-section-title', 'Görsel Yükle veya Yapıştır'));

  const uploadBox = el('div', 'upload-box');
  uploadBox.appendChild(
    el('div', null, 'Görseli seçin, sürükleyip bırakın ya da doğrudan Ctrl+V ile yapıştırın.')
  );
  uploadBox.firstChild.style.fontSize = '12.5px';
  uploadBox.firstChild.style.fontWeight = '700';

  const fileInput = el('input', 'hidden');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';

  const pickFileBtn = el('button', 'btn-pill', 'Dosyadan Görsel Seç');
  pickFileBtn.type = 'button';
  pickFileBtn.addEventListener('click', () => fileInput.click());

  const sampleImgBtn = el('button', 'btn-pill', 'Örnek Görsel Yükle');
  sampleImgBtn.type = 'button';
  sampleImgBtn.addEventListener('click', () => {
    state.imageSrc = SAMPLE_IMAGE_SVG;
    state.steps = [];
    state.inspectedStep = null;
    playClick();
    renderAll();
  });

  const gridOverlayToggle = el('button', 'btn-pill', '3×3 Kılavuz: Kapalı');
  gridOverlayToggle.type = 'button';
  gridOverlayToggle.addEventListener('click', () => {
    state.showImageGrid = !state.showImageGrid;
    playClick();
    renderAll();
  });

  uploadBox.appendChild(fileInput);
  uploadBox.appendChild(pickFileBtn);
  uploadBox.appendChild(sampleImgBtn);
  uploadBox.appendChild(gridOverlayToggle);
  imagePanel.appendChild(uploadBox);
  sidePanel.appendChild(imagePanel);

  // Paint (4-Quadrant 90° Symmetry) Controls Section
  const paintPanel = el('div', 'hidden paint-panel');
  paintPanel.appendChild(el('h3', 'panel-section-title', 'Çizim Araçları (4 Kare)'));

  const paintToolsGrid = el('div', 'paint-tools-grid');
  const paintToolBtns = new Map();
  const PAINT_TOOLS = [
    { id: 'pen', label: '✏️ Kalem' },
    { id: 'brush', label: '🖌️ Fırça' },
    { id: 'bucket', label: '💧 Kova' },
    { id: 'eraser', label: '🧽 Silgi' },
  ];
  for (const t of PAINT_TOOLS) {
    const btn = el('button', 'btn-pill paint-tool-btn', t.label);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      state.paintTool = t.id;
      playClick();
      updatePaintControls();
    });
    paintToolsGrid.appendChild(btn);
    paintToolBtns.set(t.id, btn);
  }
  paintPanel.appendChild(paintToolsGrid);

  const sizeRow = el('div', 'paint-size-row');
  const sizeBtns = new Map();
  for (const sz of [
    { id: 'sm', label: 'İnce' },
    { id: 'md', label: 'Orta' },
    { id: 'lg', label: 'Kalın' },
  ]) {
    const btn = el('button', 'btn-pill paint-size-btn', sz.label);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      state.paintBrushSize = sz.id;
      playClick();
      updatePaintControls();
    });
    sizeRow.appendChild(btn);
    sizeBtns.set(sz.id, btn);
  }
  paintPanel.appendChild(sizeRow);

  const paintPaletteTitle = el('h3', 'panel-section-title', 'Kalem Rengi');
  paintPaletteTitle.style.marginTop = '8px';
  paintPanel.appendChild(paintPaletteTitle);

  const paintPaletteRow = el('div', 'palette-row paint-palette-row');
  const paintSwatchMap = new Map();
  for (const c of PAINT_CANVAS_COLORS) {
    const sw = el('button', 'color-swatch paint-swatch');
    sw.type = 'button';
    sw.style.backgroundColor = c.hex;
    sw.title = c.name;
    sw.addEventListener('click', () => {
      state.paintDrawColor = c.hex;
      if (state.paintTool === 'eraser') state.paintTool = 'pen';
      playClick();
      updatePaintControls();
    });
    paintPaletteRow.appendChild(sw);
    paintSwatchMap.set(c.hex, sw);
  }
  paintPanel.appendChild(paintPaletteRow);

  const paintActionsGrid = el('div', 'paint-actions-grid');
  const paintUndoBtn = el('button', 'btn-pill', '↩ Geri Al');
  paintUndoBtn.type = 'button';
  const paintClearBtn = el('button', 'btn-pill', '✕ Temizle');
  paintClearBtn.type = 'button';
  const paintGridToggle = el('button', 'btn-pill active', 'Kılavuz: Açık');
  paintGridToggle.type = 'button';
  const paintSymmetryToggle = el('button', 'btn-pill active', '90° Simetri: Açık');
  paintSymmetryToggle.type = 'button';

  paintActionsGrid.appendChild(paintUndoBtn);
  paintActionsGrid.appendChild(paintClearBtn);
  paintActionsGrid.appendChild(paintGridToggle);
  paintActionsGrid.appendChild(paintSymmetryToggle);
  paintPanel.appendChild(paintActionsGrid);
  sidePanel.appendChild(paintPanel);

  const instaBadge = el('a', 'insta-badge');
  instaBadge.href = 'https://www.instagram.com/ciftci_selma_/';
  instaBadge.target = '_blank';
  instaBadge.rel = 'noopener noreferrer';
  instaBadge.innerHTML = `
    <span class="insta-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2">
        <rect x="3" y="3" width="18" height="18" rx="5"/>
        <circle cx="12" cy="12" r="4"/>
        <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/>
      </svg>
    </span>
    <span class="insta-meta">
      <span class="insta-handle">@ciftci_selma_</span>
      <span class="insta-sub">Özel Ders &amp; İletişim</span>
    </span>
  `;

  workspace.appendChild(leftPanel);
  workspace.appendChild(stageCard);

  instaBadge.className = 'insta-badge';
  sidePanel.appendChild(instaBadge);
  workspace.appendChild(sidePanel);
  shell.appendChild(workspace);

  // Enlarged Storyboard Modal
  const storyModalBackdrop = el('div', 'story-modal-backdrop hidden');
  const storyModalCard = el('div', 'story-modal-card');
  const storyModalHead = el('div', 'story-modal-head');
  const storyModalTitle = el('h2', 'story-modal-title', 'Döndürme Adımları — Büyük Görünüm');
  const storyModalCloseBtn = el('button', 'btn-pill', 'Kapat ✕');
  storyModalCloseBtn.type = 'button';
  storyModalHead.appendChild(storyModalTitle);
  storyModalHead.appendChild(storyModalCloseBtn);
  const storyModalGrid = el('div', 'story-modal-grid');
  storyModalCard.appendChild(storyModalHead);
  storyModalCard.appendChild(storyModalGrid);
  storyModalBackdrop.appendChild(storyModalCard);
  shell.appendChild(storyModalBackdrop);

  root.appendChild(shell);

  // Persistent 4-Quadrant Paint Canvas (480x480)
  const PAINT_SIZE = 480;
  const paintCanvas = document.createElement('canvas');
  paintCanvas.width = PAINT_SIZE;
  paintCanvas.height = PAINT_SIZE;
  paintCanvas.className = 'paint-canvas';
  const paintCtx = paintCanvas.getContext('2d', { willReadFrequently: true });
  const paintHistory = [];
  const MAX_PAINT_HISTORY = 20;

  function resetPaintCanvasSurface() {
    paintCtx.fillStyle = '#FFFFFF';
    paintCtx.fillRect(0, 0, PAINT_SIZE, PAINT_SIZE);
    state.paintSnapshotUrl = paintCanvas.toDataURL('image/png');
  }

  function pushPaintHistory() {
    paintHistory.push(paintCtx.getImageData(0, 0, PAINT_SIZE, PAINT_SIZE));
    if (paintHistory.length > MAX_PAINT_HISTORY) paintHistory.shift();
  }

  function syncPaintSnapshot() {
    state.paintSnapshotUrl = paintCanvas.toDataURL('image/png');
  }

  resetPaintCanvasSurface();

  function hexToRgba(hex) {
    const clean = hex.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
      255,
    ];
  }

  function floodFillAt(imgData, sx, sy, fillRgba) {
    const w = imgData.width;
    const h = imgData.height;
    const x0 = Math.max(0, Math.min(w - 1, Math.round(sx)));
    const y0 = Math.max(0, Math.min(h - 1, Math.round(sy)));
    const data = imgData.data;
    const startIdx = (y0 * w + x0) * 4;
    const tr = data[startIdx];
    const tg = data[startIdx + 1];
    const tb = data[startIdx + 2];
    const ta = data[startIdx + 3];
    const [fr, fg, fb, fa] = fillRgba;

    if (
      Math.abs(tr - fr) <= 4 &&
      Math.abs(tg - fg) <= 4 &&
      Math.abs(tb - fb) <= 4 &&
      Math.abs(ta - fa) <= 4
    ) {
      return;
    }

    const visited = new Uint8Array(w * h);
    const stack = [x0, y0];
    const tol = 36;

    while (stack.length > 0) {
      const y = stack.pop();
      const x = stack.pop();
      const p = y * w + x;
      if (visited[p]) continue;
      const idx = p * 4;
      if (
        Math.abs(data[idx] - tr) > tol ||
        Math.abs(data[idx + 1] - tg) > tol ||
        Math.abs(data[idx + 2] - tb) > tol ||
        Math.abs(data[idx + 3] - ta) > tol
      ) {
        continue;
      }
      visited[p] = 1;
      data[idx] = fr;
      data[idx + 1] = fg;
      data[idx + 2] = fb;
      data[idx + 3] = fa;

      if (x > 0) stack.push(x - 1, y);
      if (x < w - 1) stack.push(x + 1, y);
      if (y > 0) stack.push(x, y - 1);
      if (y < h - 1) stack.push(x, y + 1);
    }
  }

  function getStrokeWidth() {
    const map = {
      pen: { sm: 3, md: 6, lg: 10 },
      brush: { sm: 10, md: 16, lg: 24 },
      eraser: { sm: 10, md: 18, lg: 28 },
    };
    return (map[state.paintTool] || map.pen)[state.paintBrushSize] || 6;
  }

  function mapClientToCanvas(clientX, clientY) {
    const rect = arena.getBoundingClientRect();
    const halfW = (paintCanvas.clientWidth || rect.width) / 2;
    const halfH = (paintCanvas.clientHeight || rect.height) / 2;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const nx = (clientX - cx) / halfW;
    const ny = (clientY - cy) / halfH;

    const sx = state.flipX ? -1 : 1;
    const sy = state.flipY ? -1 : 1;
    const ux = nx / sx;
    const uy = ny / sy;

    const rad = (-getActiveAngle() * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const rx = ux * cos - uy * sin;
    const ry = ux * sin + uy * cos;

    return {
      x: ((rx + 1) / 2) * PAINT_SIZE,
      y: ((ry + 1) / 2) * PAINT_SIZE,
    };
  }

  function drawSymmetricSegment(p0, p1) {
    const color = state.paintTool === 'eraser' ? '#FFFFFF' : state.paintDrawColor;
    const width = getStrokeWidth();
    const pts0 = state.paintSymmetry
      ? getFourWayRotatedPoints(p0.x, p0.y, PAINT_SIZE)
      : [p0];
    const pts1 = state.paintSymmetry
      ? getFourWayRotatedPoints(p1.x, p1.y, PAINT_SIZE)
      : [p1];

    paintCtx.save();
    paintCtx.strokeStyle = color;
    paintCtx.fillStyle = color;
    paintCtx.lineWidth = width;
    paintCtx.lineCap = 'round';
    paintCtx.lineJoin = 'round';

    for (let i = 0; i < pts0.length; i++) {
      const a = pts0[i];
      const b = pts1[i];
      paintCtx.beginPath();
      paintCtx.moveTo(a.x, a.y);
      paintCtx.lineTo(b.x, b.y);
      paintCtx.stroke();
    }
    paintCtx.restore();
  }

  let isDrawing = false;
  let lastPaintPt = null;

  paintCanvas.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'paint') return;
    e.preventDefault();
    const pt = mapClientToCanvas(e.clientX, e.clientY);

    if (state.paintTool === 'bucket') {
      pushPaintHistory();
      const imgData = paintCtx.getImageData(0, 0, PAINT_SIZE, PAINT_SIZE);
      const rgba = hexToRgba(state.paintDrawColor);
      const targets = state.paintSymmetry
        ? getFourWayRotatedPoints(pt.x, pt.y, PAINT_SIZE)
        : [pt];
      for (const t of targets) {
        floodFillAt(imgData, t.x, t.y, rgba);
      }
      paintCtx.putImageData(imgData, 0, 0);
      syncPaintSnapshot();
      playClick();
      renderStoryboard();
      updatePaintControls();
      return;
    }

    pushPaintHistory();
    isDrawing = true;
    lastPaintPt = pt;
    paintCanvas.setPointerCapture?.(e.pointerId);
    drawSymmetricSegment(pt, pt);
  });

  paintCanvas.addEventListener('pointermove', (e) => {
    if (!isDrawing || state.mode !== 'paint') return;
    const pt = mapClientToCanvas(e.clientX, e.clientY);
    drawSymmetricSegment(lastPaintPt, pt);
    lastPaintPt = pt;
  });

  function finishStroke() {
    if (!isDrawing) return;
    isDrawing = false;
    lastPaintPt = null;
    syncPaintSnapshot();
    renderStoryboard();
    if (state.showGhost) renderArena();
    updatePaintControls();
  }

  paintCanvas.addEventListener('pointerup', finishStroke);
  paintCanvas.addEventListener('pointercancel', finishStroke);

  paintUndoBtn.addEventListener('click', () => {
    if (paintHistory.length === 0) return;
    const prev = paintHistory.pop();
    paintCtx.putImageData(prev, 0, 0);
    syncPaintSnapshot();
    playClick();
    renderAll();
  });

  paintClearBtn.addEventListener('click', () => {
    pushPaintHistory();
    resetPaintCanvasSurface();
    playClick();
    renderAll();
  });

  paintGridToggle.addEventListener('click', () => {
    state.paintShowGrid = !state.paintShowGrid;
    playClick();
    renderAll();
  });

  paintSymmetryToggle.addEventListener('click', () => {
    state.paintSymmetry = !state.paintSymmetry;
    playClick();
    renderAll();
  });

  function updatePaintControls() {
    for (const [id, btn] of paintToolBtns.entries()) {
      btn.classList.toggle('active', id === state.paintTool);
    }
    for (const [sz, btn] of sizeBtns.entries()) {
      btn.classList.toggle('active', sz === state.paintBrushSize);
    }
    for (const [hex, sw] of paintSwatchMap.entries()) {
      sw.classList.toggle('active', hex === state.paintDrawColor && state.paintTool !== 'eraser');
    }
    paintUndoBtn.disabled = paintHistory.length === 0;
    paintGridToggle.classList.toggle('active', state.paintShowGrid);
    paintGridToggle.textContent = state.paintShowGrid
      ? 'Kılavuz: Açık'
      : 'Kılavuz: Kapalı';
    paintSymmetryToggle.classList.toggle('active', state.paintSymmetry);
    paintSymmetryToggle.textContent = state.paintSymmetry
      ? '90° Simetri: Açık'
      : '90° Simetri: Kapalı';
  }

  function loadImageFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      state.mode = 'image';
      state.imageSrc = reader.result;
      state.steps = [];
      state.inspectedStep = null;
      playClick();
      renderAll();
    };
    reader.readAsDataURL(file);
  }

  fileInput.addEventListener('change', () => {
    if (fileInput.files?.[0]) {
      loadImageFile(fileInput.files[0]);
      fileInput.value = '';
    }
  });

  for (const target of [uploadBox, stageCard]) {
    target.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadBox.classList.add('dragover');
    });
    target.addEventListener('dragleave', () => {
      uploadBox.classList.remove('dragover');
    });
    target.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadBox.classList.remove('dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) loadImageFile(file);
    });
  }

  window.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          loadImageFile(file);
          break;
        }
      }
    }
  });

  function getActiveAngle() {
    if (state.inspectedStep === 0) return 0;
    if (typeof state.inspectedStep === 'number' && state.steps[state.inspectedStep - 1]) {
      return state.steps[state.inspectedStep - 1].cumulativeAngle;
    }
    return state.steps.length > 0 ? state.steps[state.steps.length - 1].cumulativeAngle : 0;
  }

  function updateAngleChips() {
    for (const [deg, chip] of angleChipMap.entries()) {
      chip.classList.toggle('active', deg === state.selectedDegree);
    }
    ccwBtn.textContent = `⟲ -${state.selectedDegree}°`;
    cwBtn.textContent = `⟳ +${state.selectedDegree}°`;
  }

  function updatePalette() {
    for (const [hex, sw] of swatchMap.entries()) {
      sw.classList.toggle('active', hex === state.paintColor);
    }
  }

  function build3x3Element(interactive, isGhost) {
    const gridEl = el('div', isGhost ? 'grid-3x3 ghost' : 'grid-3x3');
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const cell = el('div', 'grid-cell');
        const val = state.grid[r][c];
        if (val) cell.style.backgroundColor = val;
        if (interactive) {
          cell.addEventListener('click', () => {
            state.grid[r][c] = state.grid[r][c] === state.paintColor ? null : state.paintColor;
            playClick();
            renderAll();
          });
        }
        gridEl.appendChild(cell);
      }
    }
    return gridEl;
  }

  function buildImageElement(interactive, isGhost) {
    const wrap = el('div', isGhost ? 'image-stage ghost' : 'image-stage');
    if (state.imageSrc) {
      const img = document.createElement('img');
      img.src = state.imageSrc;
      img.alt = 'Döndürülen görsel';
      wrap.appendChild(img);
    } else if (interactive) {
      wrap.appendChild(
        el(
          'div',
          'drop-placeholder',
          'Sağdaki panelden görsel seçin, buraya sürükleyin veya Ctrl+V ile yapıştırın!'
        )
      );
    }

    if (!isGhost) {
      const overlay = el('div', state.showImageGrid ? 'image-grid-overlay' : 'image-grid-overlay hidden');
      for (let i = 0; i < 9; i++) overlay.appendChild(el('div'));
      wrap.appendChild(overlay);
    }
    return wrap;
  }

  function buildMiniPreviewNode(angle) {
    const box = el('div', 'story-preview-box');
    const inner = el('div', 'story-preview-inner');
    const sx = state.flipX ? -1 : 1;
    const sy = state.flipY ? -1 : 1;
    inner.style.transform = `scale(${sx}, ${sy}) rotate(${angle}deg)`;

    if (state.mode === 'grid') {
      const g = el('div', 'grid-3x3');
      g.style.gap = '2px';
      g.style.padding = '4px';
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const cell = el('div', 'grid-cell');
          cell.style.borderRadius = '3px';
          cell.style.borderWidth = '1px';
          cell.style.boxShadow = 'none';
          if (state.grid[r][c]) cell.style.backgroundColor = state.grid[r][c];
          g.appendChild(cell);
        }
      }
      inner.appendChild(g);
    } else if (state.mode === 'paint' && state.paintSnapshotUrl) {
      const img = document.createElement('img');
      img.src = state.paintSnapshotUrl;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'contain';
      inner.appendChild(img);
    } else if (state.imageSrc) {
      const img = document.createElement('img');
      img.src = state.imageSrc;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'contain';
      inner.appendChild(img);
    }
    box.appendChild(inner);
    return box;
  }

  function buildPaintElement(isGhost) {
    const wrap = el('div', isGhost ? 'paint-stage ghost' : 'paint-stage');
    if (isGhost) {
      if (state.paintSnapshotUrl) {
        const img = document.createElement('img');
        img.src = state.paintSnapshotUrl;
        img.alt = 'Başlangıç çizimi';
        wrap.appendChild(img);
      }
      return wrap;
    }

    wrap.appendChild(paintCanvas);
    if (state.paintShowGrid) {
      const overlay = el('div', 'paint-quad-overlay');
      for (let i = 0; i < 4; i++) overlay.appendChild(el('div'));
      wrap.appendChild(overlay);
    }
    return wrap;
  }

  function populateStoryboardContainer(container, isLarge) {
    container.innerHTML = '';
    const currentInspected =
      state.inspectedStep !== null ? state.inspectedStep : state.steps.length;

    const initCard = el('div', isLarge ? 'story-step-card large' : 'story-step-card');
    if (currentInspected === 0) initCard.classList.add('active');
    const initTop = el('div', 'story-step-top');
    initTop.appendChild(el('span', null, 'Başlangıç'));
    initCard.appendChild(initTop);
    initCard.appendChild(buildMiniPreviewNode(0));
    initCard.appendChild(el('span', 'story-angle-text', '0°'));
    initCard.addEventListener('click', (e) => {
      e.stopPropagation();
      state.inspectedStep = 0;
      playClick();
      renderAll();
    });
    container.appendChild(initCard);

    for (const st of state.steps) {
      if (!isLarge) container.appendChild(el('span', 'story-arrow', '→'));
      const card = el('div', isLarge ? 'story-step-card large' : 'story-step-card');
      if (currentInspected === st.stepIndex) card.classList.add('active');

      const top = el('div', 'story-step-top');
      top.appendChild(el('span', null, `${st.stepIndex}. Adım`));
      if (st.stepIndex === state.steps.length) {
        top.appendChild(el('span', 'story-badge-final', 'Son Hal'));
      }
      card.appendChild(top);
      card.appendChild(buildMiniPreviewNode(st.cumulativeAngle));
      const sign = st.deltaDeg >= 0 ? `+${st.deltaDeg}°` : `${st.deltaDeg}°`;
      card.appendChild(el('span', 'story-angle-text', `${sign} → ${st.normalizedAngle}°`));

      card.addEventListener('click', (e) => {
        e.stopPropagation();
        state.inspectedStep = st.stepIndex === state.steps.length ? null : st.stepIndex;
        playClick();
        renderAll();
      });
      container.appendChild(card);
    }
  }

  function renderStoryboard() {
    storyboardTitle.textContent = `Döndürme Adımları (${state.steps.length} / ${MAX_STEPS}) — Her Adımı Yan Yana Gör`;
    populateStoryboardContainer(storyboardStrip, false);
    storyModalBackdrop.classList.toggle('hidden', !state.isStoryboardExpanded);
    if (state.isStoryboardExpanded) {
      storyModalTitle.textContent = `Döndürme Adımları (${state.steps.length} / ${MAX_STEPS}) — Büyük Görünüm`;
      populateStoryboardContainer(storyModalGrid, true);
    }
  }

  function renderArena() {
    ghostLayer.innerHTML = '';
    activeLayer.innerHTML = '';
    ghostLayer.classList.toggle('hidden', !state.showGhost);

    if (state.mode === 'grid') {
      ghostLayer.appendChild(build3x3Element(false, true));
      activeLayer.appendChild(build3x3Element(true, false));
    } else if (state.mode === 'paint') {
      ghostLayer.appendChild(buildPaintElement(true));
      activeLayer.appendChild(buildPaintElement(false));
    } else {
      ghostLayer.appendChild(buildImageElement(false, true));
      activeLayer.appendChild(buildImageElement(true, false));
    }

    const angle = getActiveAngle();
    const sx = state.flipX ? -1 : 1;
    const sy = state.flipY ? -1 : 1;
    activeLayer.style.transform = `scale(${sx}, ${sy}) rotate(${angle}deg)`;
    const mirrorLabels = [];
    if (state.flipX) mirrorLabels.push('Yatay');
    if (state.flipY) mirrorLabels.push('Dikey');
    const mirrorSuffix = mirrorLabels.length > 0 ? ` • Ayna: ${mirrorLabels.join('+')}` : '';
    anglePill.textContent = `Açı: ${normalizeAngle(angle)}°${mirrorSuffix}`;
  }

  function renderAll() {
    modeGridBtn.classList.toggle('active', state.mode === 'grid');
    modePaintBtn.classList.toggle('active', state.mode === 'paint');
    modeImageBtn.classList.toggle('active', state.mode === 'image');
    gridPanel.classList.toggle('hidden', state.mode !== 'grid');
    paintPanel.classList.toggle('hidden', state.mode !== 'paint');
    imagePanel.classList.toggle('hidden', state.mode !== 'image');

    ghostBtn.classList.toggle('active', state.showGhost);
    ghostBtn.textContent = state.showGhost ? 'Başlangıç İzi: Açık' : 'Başlangıç İzi: Kapalı';

    mirrorHBtn.classList.toggle('active', state.flipX);
    mirrorVBtn.classList.toggle('active', state.flipY);

    gridOverlayToggle.classList.toggle('active', state.showImageGrid);
    gridOverlayToggle.textContent = state.showImageGrid ? '3×3 Kılavuz: Açık' : '3×3 Kılavuz: Kapalı';

    const capped = state.steps.length >= MAX_STEPS;
    cwBtn.disabled = capped;
    ccwBtn.disabled = capped;
    limitHint.classList.toggle('hidden', !capped);

    popStepBtn.disabled = state.steps.length === 0;
    resetStepsBtn.disabled = state.steps.length === 0 && !state.flipX && !state.flipY;

    updateAngleChips();
    updatePalette();
    updatePaintControls();
    renderStoryboard();
    renderArena();
  }

  cwBtn.addEventListener('click', () => {
    if (state.steps.length >= MAX_STEPS) return;
    state.steps = appendRotationStep(state.steps, state.selectedDegree);
    state.inspectedStep = null;
    playRotate();
    renderAll();
  });

  ccwBtn.addEventListener('click', () => {
    if (state.steps.length >= MAX_STEPS) return;
    state.steps = appendRotationStep(state.steps, -state.selectedDegree);
    state.inspectedStep = null;
    playRotate();
    renderAll();
  });

  popStepBtn.addEventListener('click', () => {
    if (state.steps.length === 0) return;
    state.steps = state.steps.slice(0, -1);
    state.inspectedStep = null;
    playClick();
    renderAll();
  });

  resetStepsBtn.addEventListener('click', () => {
    if (state.steps.length === 0 && !state.flipX && !state.flipY) return;
    state.steps = [];
    state.inspectedStep = null;
    state.flipX = false;
    state.flipY = false;
    playClick();
    renderAll();
  });

  mirrorHBtn.addEventListener('click', () => {
    state.flipX = !state.flipX;
    playRotate();
    renderAll();
  });

  mirrorVBtn.addEventListener('click', () => {
    state.flipY = !state.flipY;
    playRotate();
    renderAll();
  });

  modeGridBtn.addEventListener('click', () => {
    state.mode = 'grid';
    playClick();
    renderAll();
  });

  modePaintBtn.addEventListener('click', () => {
    state.mode = 'paint';
    playClick();
    renderAll();
  });

  modeImageBtn.addEventListener('click', () => {
    state.mode = 'image';
    playClick();
    renderAll();
  });

  function openStoryboardModal() {
    state.isStoryboardExpanded = true;
    playClick();
    renderStoryboard();
  }

  function closeStoryboardModal() {
    if (!state.isStoryboardExpanded) return;
    state.isStoryboardExpanded = false;
    playClick();
    renderStoryboard();
  }

  expandStoryBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openStoryboardModal();
  });

  storyboardCard.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    openStoryboardModal();
  });

  storyModalCloseBtn.addEventListener('click', closeStoryboardModal);
  storyModalBackdrop.addEventListener('click', (e) => {
    if (e.target === storyModalBackdrop) closeStoryboardModal();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.isStoryboardExpanded) {
      closeStoryboardModal();
    }
  });

  ghostBtn.addEventListener('click', () => {
    state.showGhost = !state.showGhost;
    playClick();
    renderAll();
  });

  soundBtn.addEventListener('click', () => {
    setMuted(!isMuted());
    soundBtn.classList.toggle('active', !isMuted());
    soundBtn.textContent = isMuted() ? 'Ses Kapalı' : 'Ses Açık';
  });

  fsBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });
  document.addEventListener('fullscreenchange', () => {
    fsBtn.textContent = document.fullscreenElement ? 'Tam Ekrandan Çık' : 'Tam Ekran';
  });

  renderAll();
}

init();
