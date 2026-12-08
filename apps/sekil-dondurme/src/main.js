import './styles.css';
import {
  MAX_STEPS,
  PAINT_COLORS,
  PRESET_PATTERNS,
  QUICK_ANGLES,
  appendRotationStep,
  cloneGrid,
  createEmptyGrid,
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
    mode: 'grid', // 'grid' | 'image'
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
  const modeImageBtn = el('button', 'btn-pill', 'Görsel Yükle / Ctrl+V');
  modeImageBtn.type = 'button';
  topLeft.appendChild(modeGridBtn);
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
  const popStepBtn = el('button', 'btn-pill', 'Son Adımı Sil');
  popStepBtn.type = 'button';
  const resetStepsBtn = el('button', 'btn-pill', 'Adımları Sıfırla');
  resetStepsBtn.type = 'button';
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

  root.appendChild(shell);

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

  function renderStoryboard() {
    storyboardStrip.innerHTML = '';
    storyboardTitle.textContent = `Döndürme Adımları (${state.steps.length} / ${MAX_STEPS}) — Her Adımı Yan Yana Gör`;

    const currentInspected =
      state.inspectedStep !== null ? state.inspectedStep : state.steps.length;

    // Initial 0° card
    const initCard = el('div', 'story-step-card');
    if (currentInspected === 0) initCard.classList.add('active');
    const initTop = el('div', 'story-step-top');
    initTop.appendChild(el('span', null, 'Başlangıç'));
    initCard.appendChild(initTop);
    initCard.appendChild(buildMiniPreviewNode(0));
    initCard.appendChild(el('span', 'story-angle-text', '0°'));
    initCard.addEventListener('click', () => {
      state.inspectedStep = 0;
      playClick();
      renderAll();
    });
    storyboardStrip.appendChild(initCard);

    for (const st of state.steps) {
      storyboardStrip.appendChild(el('span', 'story-arrow', '→'));
      const card = el('div', 'story-step-card');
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

      card.addEventListener('click', () => {
        state.inspectedStep = st.stepIndex === state.steps.length ? null : st.stepIndex;
        playClick();
        renderAll();
      });
      storyboardStrip.appendChild(card);
    }
  }

  function renderArena() {
    ghostLayer.innerHTML = '';
    activeLayer.innerHTML = '';
    ghostLayer.classList.toggle('hidden', !state.showGhost);

    if (state.mode === 'grid') {
      ghostLayer.appendChild(build3x3Element(false, true));
      activeLayer.appendChild(build3x3Element(true, false));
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
    modeImageBtn.classList.toggle('active', state.mode === 'image');
    gridPanel.classList.toggle('hidden', state.mode !== 'grid');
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

  modeImageBtn.addEventListener('click', () => {
    state.mode = 'image';
    playClick();
    renderAll();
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
