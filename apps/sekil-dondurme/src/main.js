import './styles.css';
import {
  PAINT_COLORS,
  PRESET_PATTERNS,
  cloneGrid,
  createEmptyGrid,
  normalizeAngle,
} from './rotation.js';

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
    visualAngle: 0,
    showGhost: true,
    showImageGrid: true,
    imageSrc: null,
    history: [],
  };

  function pushHistory() {
    state.history.push({
      mode: state.mode,
      grid: cloneGrid(state.grid),
      visualAngle: state.visualAngle,
      imageSrc: state.imageSrc,
    });
    if (state.history.length > 40) state.history.shift();
    updateUndoBtn();
  }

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
  const undoBtn = el('button', 'btn-pill', 'Geri Al');
  undoBtn.type = 'button';
  undoBtn.disabled = true;
  const resetBtn = el('button', 'btn-pill', 'Sıfırla (0°)');
  resetBtn.type = 'button';

  topRight.appendChild(anglePill);
  topRight.appendChild(ghostBtn);
  topRight.appendChild(undoBtn);
  topRight.appendChild(resetBtn);

  topBar.appendChild(topLeft);
  topBar.appendChild(topRight);
  shell.appendChild(topBar);

  // Workspace
  const workspace = el('div', 'workspace');

  // Left Stage Card
  const stageCard = el('section', 'stage-card');
  const arena = el('div', 'rotate-arena');
  const ghostLayer = el('div', 'ghost-layer');
  const activeLayer = el('div', 'active-layer');
  arena.appendChild(ghostLayer);
  arena.appendChild(activeLayer);
  stageCard.appendChild(arena);

  const rotateBtns = el('div', 'rotate-buttons');
  const ccwBtn = el('button', 'btn-pill btn-rotate-ccw', '⟲ Saat Yönü Tersi (-90°)');
  ccwBtn.type = 'button';
  const cwBtn = el('button', 'btn-pill btn-rotate-cw', '⟳ Saat Yönü (+90°)');
  cwBtn.type = 'button';
  rotateBtns.appendChild(ccwBtn);
  rotateBtns.appendChild(cwBtn);
  stageCard.appendChild(rotateBtns);

  // Right Side Panel
  const sidePanel = el('aside', 'side-panel');

  // Mini Reference (0° original)
  const refSection = el('div');
  refSection.appendChild(el('h3', 'panel-section-title', 'Başlangıç Hali (0°)'));
  const miniRefWrap = el('div', 'mini-ref-wrap');
  const miniRefBox = el('div', 'mini-ref-box');
  miniRefWrap.appendChild(miniRefBox);
  miniRefWrap.appendChild(
    el(
      'div',
      null,
      'Döndürdüğünüzde bu başlangıç haliyle farkı kolayca karşılaştırabilirsiniz.'
    )
  );
  miniRefWrap.lastChild.style.fontSize = '12.5px';
  miniRefWrap.lastChild.style.fontWeight = '700';
  miniRefWrap.lastChild.style.color = '#6B4C35';
  refSection.appendChild(miniRefWrap);
  sidePanel.appendChild(refSection);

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
    pushHistory();
    state.grid = createEmptyGrid();
    renderArena();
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
      pushHistory();
      state.grid = cloneGrid(preset.grid);
      state.visualAngle = 0;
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
    el('div', null, 'Bilgisayardan görsel seçin, sürükleyip bırakın ya da doğrudan Ctrl+V ile yapıştırın.')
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
    pushHistory();
    state.imageSrc = SAMPLE_IMAGE_SVG;
    state.visualAngle = 0;
    renderAll();
  });

  const gridOverlayToggle = el('button', 'btn-pill active', '3×3 Kılavuz: Açık');
  gridOverlayToggle.type = 'button';
  gridOverlayToggle.addEventListener('click', () => {
    state.showImageGrid = !state.showImageGrid;
    gridOverlayToggle.classList.toggle('active', state.showImageGrid);
    gridOverlayToggle.textContent = state.showImageGrid ? '3×3 Kılavuz: Açık' : '3×3 Kılavuz: Kapalı';
    renderArena();
  });

  uploadBox.appendChild(fileInput);
  uploadBox.appendChild(pickFileBtn);
  uploadBox.appendChild(sampleImgBtn);
  uploadBox.appendChild(gridOverlayToggle);
  imagePanel.appendChild(uploadBox);
  sidePanel.appendChild(imagePanel);

  workspace.appendChild(stageCard);
  workspace.appendChild(sidePanel);
  shell.appendChild(workspace);
  root.appendChild(shell);

  function loadImageFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      pushHistory();
      state.mode = 'image';
      state.imageSrc = reader.result;
      state.visualAngle = 0;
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

  // Drag & drop on both uploadBox and stageCard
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

  // Global Ctrl+V Paste image support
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

  function updateUndoBtn() {
    undoBtn.disabled = state.history.length === 0;
  }

  function updatePalette() {
    for (const [hex, sw] of swatchMap.entries()) {
      sw.classList.toggle('active', hex === state.paintColor);
    }
  }

  function build3x3GridElement(interactive) {
    const gridEl = el('div', 'grid-3x3');
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const cell = el('div', 'grid-cell');
        const val = state.grid[r][c];
        if (val) cell.style.backgroundColor = val;
        if (interactive) {
          cell.addEventListener('click', () => {
            pushHistory();
            state.grid[r][c] = state.grid[r][c] === state.paintColor ? null : state.paintColor;
            renderArena();
            renderMiniRef();
          });
        }
        gridEl.appendChild(cell);
      }
    }
    return gridEl;
  }

  function buildImageStageElement(interactive) {
    const wrap = el('div', 'image-stage');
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

    const overlay = el('div', state.showImageGrid ? 'image-grid-overlay' : 'image-grid-overlay hidden');
    for (let i = 0; i < 9; i++) overlay.appendChild(el('div'));
    wrap.appendChild(overlay);
    return wrap;
  }

  function renderArena() {
    ghostLayer.innerHTML = '';
    activeLayer.innerHTML = '';

    ghostLayer.classList.toggle('hidden', !state.showGhost);

    if (state.mode === 'grid') {
      ghostLayer.appendChild(build3x3GridElement(false));
      activeLayer.appendChild(build3x3GridElement(true));
    } else {
      ghostLayer.appendChild(buildImageStageElement(false));
      activeLayer.appendChild(buildImageStageElement(true));
    }

    activeLayer.style.transform = `rotate(${state.visualAngle}deg)`;
    anglePill.textContent = `Açı: ${normalizeAngle(state.visualAngle)}°`;
  }

  function renderMiniRef() {
    miniRefBox.innerHTML = '';
    if (state.mode === 'grid') {
      const g = el('div', 'mini-ref-grid');
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const cell = el('div', 'mini-ref-cell');
          if (state.grid[r][c]) cell.style.backgroundColor = state.grid[r][c];
          g.appendChild(cell);
        }
      }
      miniRefBox.appendChild(g);
    } else if (state.imageSrc) {
      const img = document.createElement('img');
      img.src = state.imageSrc;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'contain';
      miniRefBox.appendChild(img);
    }
  }

  function renderAll() {
    modeGridBtn.classList.toggle('active', state.mode === 'grid');
    modeImageBtn.classList.toggle('active', state.mode === 'image');
    gridPanel.classList.toggle('hidden', state.mode !== 'grid');
    imagePanel.classList.toggle('hidden', state.mode !== 'image');
    ghostBtn.classList.toggle('active', state.showGhost);
    ghostBtn.textContent = state.showGhost ? 'Başlangıç İzi: Açık' : 'Başlangıç İzi: Kapalı';

    updatePalette();
    updateUndoBtn();
    renderArena();
    renderMiniRef();
  }

  cwBtn.addEventListener('click', () => {
    pushHistory();
    state.visualAngle += 90;
    activeLayer.style.transform = `rotate(${state.visualAngle}deg)`;
    anglePill.textContent = `Açı: ${normalizeAngle(state.visualAngle)}°`;
  });

  ccwBtn.addEventListener('click', () => {
    pushHistory();
    state.visualAngle -= 90;
    activeLayer.style.transform = `rotate(${state.visualAngle}deg)`;
    anglePill.textContent = `Açı: ${normalizeAngle(state.visualAngle)}°`;
  });

  modeGridBtn.addEventListener('click', () => {
    state.mode = 'grid';
    renderAll();
  });

  modeImageBtn.addEventListener('click', () => {
    state.mode = 'image';
    renderAll();
  });

  ghostBtn.addEventListener('click', () => {
    state.showGhost = !state.showGhost;
    renderAll();
  });

  undoBtn.addEventListener('click', () => {
    const prev = state.history.pop();
    if (!prev) return;
    state.mode = prev.mode;
    state.grid = prev.grid;
    state.visualAngle = prev.visualAngle;
    state.imageSrc = prev.imageSrc;
    renderAll();
  });

  resetBtn.addEventListener('click', () => {
    if (state.visualAngle === 0) return;
    pushHistory();
    state.visualAngle = 0;
    renderAll();
  });

  renderAll();
}

init();
