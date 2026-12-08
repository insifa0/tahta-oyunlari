import './styles.css';
import {
  CUT_SHAPES,
  CUT_SIZES,
  MAX_FOLDS,
  PAPER_COLORS,
  clipPolygonByFold,
  createAdaptiveQuickFold,
  createBisectorFold,
  distanceToPolygon,
  getFoldedRegion,
  makeCutShape,
  reflectPolygon,
  renderPaperToCanvas,
  validateFold,
} from './paperEngine.js';
import { isMuted, playClick, playCut, playFold, setMuted } from '../../../src/shared/sound.js';

function el(tag, className, textContent) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent !== undefined) node.textContent = textContent;
  return node;
}

function cloneState(s) {
  return {
    folds: s.folds.map((f) => ({ ...f })),
    cuts: s.cuts.map((c) => ({
      foldDepth: c.foldDepth,
      poly: c.poly.map((p) => [...p]),
    })),
    unfoldCount: s.unfoldCount,
    paperColor: s.paperColor,
    label: s.label,
  };
}

function init() {
  const root = document.getElementById('app');
  if (!root) return;

  const state = {
    folds: [],
    cuts: [],
    unfoldCount: 0,
    paperColor: PAPER_COLORS[0].hex,
    label: 'Başlangıç (Düz Kare Kağıt)',
  };

  const history = [];
  let toolMode = 'fold'; // 'fold' (drag corner/edge) | 'cut'
  let activeShape = CUT_SHAPES[0].id;
  let activeSize = CUT_SIZES[1].radius;
  let hoverCoords = null;
  let dragStart = null;
  let dragPreview = null;
  let lastMetrics = { originX: 48, originY: 48, size: 384 };

  const shell = el('div', 'app-shell');

  // Top Bar
  const topBar = el('header', 'top-bar');
  const topLeft = el('div', 'top-group');
  const homeBtn = el('a', 'btn-pill', '← Ana Sayfa');
  homeBtn.href = '/';
  topLeft.appendChild(homeBtn);
  topLeft.appendChild(el('span', 'brand-title', 'Kağıt Katlama ve Kesme'));
  const stepBadge = el('span', 'step-badge', '0 / 5 Kat • 0 Kesik');
  topLeft.appendChild(stepBadge);

  const topRight = el('div', 'top-group');
  const undoBtn = el('button', 'btn-pill', 'Geri Al');
  undoBtn.type = 'button';
  undoBtn.disabled = true;
  const soundBtn = el('button', 'btn-pill active', 'Ses Açık');
  soundBtn.type = 'button';
  const fsBtn = el('button', 'btn-pill', 'Tam Ekran');
  fsBtn.type = 'button';
  const resetBtn = el('button', 'btn-pill btn-coral', 'Baştan Başla');
  resetBtn.type = 'button';

  topRight.appendChild(undoBtn);
  topRight.appendChild(soundBtn);
  topRight.appendChild(fsBtn);
  topRight.appendChild(resetBtn);

  topBar.appendChild(topLeft);
  topBar.appendChild(topRight);
  shell.appendChild(topBar);

  // Workspace
  const workspace = el('div', 'workspace');

  // Left Side Panel (Mode Tabs + Unfold Actions + Previous Step Preview)
  const leftPanel = el('aside', 'left-panel');

  const modeBlock = el('div', 'panel-block');
  modeBlock.appendChild(el('h3', 'panel-title', 'Araç Modu'));
  const modeTabs = el('div', 'mode-tabs');
  const foldModeBtn = el('button', 'btn-pill active', '✋ Tut & Katla');
  foldModeBtn.type = 'button';
  const cutModeBtn = el('button', 'btn-pill', '✂️ Makas (Kesik)');
  cutModeBtn.type = 'button';
  modeTabs.appendChild(foldModeBtn);
  modeTabs.appendChild(cutModeBtn);
  modeBlock.appendChild(modeTabs);
  leftPanel.appendChild(modeBlock);

  const unfoldBlock = el('div', 'panel-block');
  unfoldBlock.appendChild(el('h3', 'panel-title', 'Kağıdı Aç'));
  const unfoldActions = el('div', 'unfold-actions');
  const stepUnfoldBtn = el('button', 'btn-pill', '1 Kat Aç');
  stepUnfoldBtn.type = 'button';
  const unfoldAllBtn = el('button', 'btn-pill btn-green', 'Tamamını Aç!');
  unfoldAllBtn.type = 'button';
  unfoldActions.appendChild(stepUnfoldBtn);
  unfoldActions.appendChild(unfoldAllBtn);
  unfoldBlock.appendChild(unfoldActions);
  leftPanel.appendChild(unfoldBlock);

  // Main Paper Stage (center, clean)
  const stageCard = el('section', 'stage-card');
  const stageHint = el('div', 'stage-hint');

  const mainCanvas = document.createElement('canvas');
  mainCanvas.className = 'paper-canvas';
  mainCanvas.width = 500;
  mainCanvas.height = 500;

  stageCard.appendChild(stageHint);
  stageCard.appendChild(mainCanvas);

  // Side Controls
  const sidePanel = el('aside', 'side-panel');

  // Quick Fold Controls
  const foldBlock = el('div', 'panel-block');
  foldBlock.appendChild(el('h3', 'panel-title', `Hızlı Katlama (En fazla ${MAX_FOLDS} kat)`));
  const foldBtnsWrap = el('div', 'btn-grid-2');
  const quickFoldButtons = [];

  for (const [kind, label] of [
    ['vertical', 'Dikey Katla'],
    ['horizontal', 'Yatay Katla'],
    ['diag_tl_br', 'Köşegen ↘'],
    ['diag_tr_bl', 'Köşegen ↙'],
  ]) {
    const btn = el('button', 'btn-pill', label);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      if (state.folds.length >= MAX_FOLDS || state.unfoldCount > 0) return;
      const region = getFoldedRegion(state.folds);
      const fold = createAdaptiveQuickFold(region, kind);
      if (!fold || !validateFold(region, fold)) return;
      history.push(cloneState(state));
      state.folds.push(fold);
      state.label = fold.label;
      playFold();
      renderAll();
    });
    foldBtnsWrap.appendChild(btn);
    quickFoldButtons.push({ kind, btn });
  }
  foldBlock.appendChild(foldBtnsWrap);
  sidePanel.appendChild(foldBlock);

  // Cut Controls
  const cutBlock = el('div', 'panel-block');
  cutBlock.appendChild(el('h3', 'panel-title', 'Makas Şekli ve Boyutu'));

  const shapeRow = el('div', 'btn-grid-2');
  const shapeBtns = new Map();
  for (const sh of CUT_SHAPES) {
    const b = el('button', 'btn-pill', sh.label);
    b.type = 'button';
    b.addEventListener('click', () => {
      activeShape = sh.id;
      toolMode = 'cut';
      playClick();
      renderAll();
    });
    shapeRow.appendChild(b);
    shapeBtns.set(sh.id, b);
  }
  cutBlock.appendChild(shapeRow);

  const sizeRow = el('div', 'btn-row');
  const sizeBtns = new Map();
  for (const sz of CUT_SIZES) {
    const b = el('button', 'btn-pill', sz.label);
    b.type = 'button';
    b.style.flex = '1';
    b.addEventListener('click', () => {
      activeSize = sz.radius;
      toolMode = 'cut';
      playClick();
      renderAll();
    });
    sizeRow.appendChild(b);
    sizeBtns.set(sz.radius, b);
  }
  cutBlock.appendChild(sizeRow);
  sidePanel.appendChild(cutBlock);

  // Paper Color Picker
  const colorBlock = el('div', 'panel-block');
  colorBlock.appendChild(el('h3', 'panel-title', 'El İşi Kağıdı Rengi'));
  const colorRow = el('div', 'btn-row');
  const paperSwatches = new Map();
  for (const pc of PAPER_COLORS) {
    const sw = el('button', 'paper-swatch');
    sw.type = 'button';
    sw.style.backgroundColor = pc.hex;
    sw.title = pc.name;
    sw.addEventListener('click', () => {
      state.paperColor = pc.hex;
      playClick();
      renderAll();
    });
    colorRow.appendChild(sw);
    paperSwatches.set(pc.hex, sw);
  }
  colorBlock.appendChild(colorRow);
  sidePanel.appendChild(colorBlock);

  // Previous Step Preview Block
  const prevBlock = el('div', 'panel-block');
  prevBlock.appendChild(el('h3', 'panel-title', 'Önceki Adım Önizlemesi'));
  const prevWrap = el('div', 'prev-step-wrap');
  const prevCanvas = document.createElement('canvas');
  prevCanvas.className = 'prev-canvas';
  prevCanvas.width = 180;
  prevCanvas.height = 180;
  const prevLabel = el('div', 'prev-label', 'Henüz önceki adım yok.');
  prevWrap.appendChild(prevCanvas);
  prevWrap.appendChild(prevLabel);
  prevBlock.appendChild(prevWrap);
  leftPanel.appendChild(prevBlock);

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
  sidePanel.appendChild(instaBadge);

  workspace.appendChild(leftPanel);
  workspace.appendChild(stageCard);
  workspace.appendChild(sidePanel);
  shell.appendChild(workspace);

  root.appendChild(shell);

  function toNormalized(clientX, clientY) {
    const rect = mainCanvas.getBoundingClientRect();
    const scaleX = mainCanvas.width / rect.width;
    const scaleY = mainCanvas.height / rect.height;
    const px = (clientX - rect.left) * scaleX;
    const py = (clientY - rect.top) * scaleY;
    const nx = ((px - lastMetrics.originX) / lastMetrics.size) * 2 - 1;
    const ny = ((py - lastMetrics.originY) / lastMetrics.size) * 2 - 1;
    return [nx, ny];
  }

  mainCanvas.addEventListener('pointerdown', (e) => {
    if (state.unfoldCount > 0) return;
    const pt = toNormalized(e.clientX, e.clientY);
    const region = getFoldedRegion(state.folds);

    if (toolMode === 'fold') {
      if (state.folds.length >= MAX_FOLDS) return;
      if (distanceToPolygon(pt, region) <= 0.14) {
        dragStart = pt;
        mainCanvas.setPointerCapture?.(e.pointerId);
      }
      return;
    }

    // Cut mode with generous edge/corner touch tolerance (0.09)
    if (distanceToPolygon(pt, region) <= 0.09) {
      history.push(cloneState(state));
      const poly = makeCutShape(activeShape, pt[0], pt[1], activeSize);
      state.cuts.push({
        foldDepth: state.folds.length,
        poly,
      });
      state.label = 'Kesik Atıldı';
      playCut();
      renderAll();
    }
  });

  mainCanvas.addEventListener('pointermove', (e) => {
    if (state.unfoldCount > 0) {
      hoverCoords = null;
      dragPreview = null;
      return;
    }
    const pt = toNormalized(e.clientX, e.clientY);
    const region = getFoldedRegion(state.folds);

    if (toolMode === 'fold' && dragStart) {
      const fold = createBisectorFold(dragStart, pt, 'Elle Katlama');
      if (fold) {
        const valid = validateFold(region, fold);
        const opp = { ...fold, nx: -fold.nx, ny: -fold.ny, d: -fold.d };
        const away = clipPolygonByFold(region, opp);
        const flapPoly = reflectPolygon(away, fold);
        dragPreview = { fold, flapPoly, valid };
      } else {
        dragPreview = null;
      }
      drawMain();
      return;
    }

    if (toolMode === 'cut') {
      hoverCoords = distanceToPolygon(pt, region) <= 0.09 ? pt : null;
      drawMain();
    }
  });

  function finishDrag(e) {
    if (!dragStart) return;
    const pt = toNormalized(e.clientX, e.clientY);
    const region = getFoldedRegion(state.folds);
    const fold = createBisectorFold(dragStart, pt, 'Elle Katlama');
    dragStart = null;
    dragPreview = null;

    if (fold && validateFold(region, fold) && state.folds.length < MAX_FOLDS) {
      history.push(cloneState(state));
      state.folds.push(fold);
      state.label = 'Elle Katlandı';
      playFold();
      renderAll();
    } else {
      drawMain();
    }
  }

  mainCanvas.addEventListener('pointerup', finishDrag);
  mainCanvas.addEventListener('pointercancel', () => {
    dragStart = null;
    dragPreview = null;
    drawMain();
  });

  mainCanvas.addEventListener('pointerleave', () => {
    hoverCoords = null;
    if (!dragStart) drawMain();
  });

  foldModeBtn.addEventListener('click', () => {
    toolMode = 'fold';
    hoverCoords = null;
    playClick();
    renderAll();
  });

  cutModeBtn.addEventListener('click', () => {
    toolMode = 'cut';
    dragStart = null;
    dragPreview = null;
    playClick();
    renderAll();
  });

  stepUnfoldBtn.addEventListener('click', () => {
    if (state.unfoldCount >= state.folds.length) return;
    history.push(cloneState(state));
    state.unfoldCount += 1;
    state.label = `${state.unfoldCount}. Kat Açıldı`;
    hoverCoords = null;
    playFold();
    renderAll();
  });

  unfoldAllBtn.addEventListener('click', () => {
    history.push(cloneState(state));
    if (state.unfoldCount < state.folds.length) {
      state.unfoldCount = state.folds.length;
      state.label = 'Kağıt Tamamen Açıldı';
    } else {
      state.unfoldCount = 0;
      state.label = 'Tekrar Katlandı';
    }
    hoverCoords = null;
    playFold();
    renderAll();
  });

  undoBtn.addEventListener('click', () => {
    const prev = history.pop();
    if (!prev) return;
    state.folds = prev.folds;
    state.cuts = prev.cuts;
    state.unfoldCount = prev.unfoldCount;
    state.paperColor = prev.paperColor;
    state.label = prev.label;
    hoverCoords = null;
    playClick();
    renderAll();
  });

  resetBtn.addEventListener('click', () => {
    if (state.folds.length === 0 && state.cuts.length === 0 && state.unfoldCount === 0) return;
    history.push(cloneState(state));
    state.folds = [];
    state.cuts = [];
    state.unfoldCount = 0;
    state.label = 'Baştan Başlandı';
    hoverCoords = null;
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

  function updateToolButtons() {
    foldModeBtn.classList.toggle('active', toolMode === 'fold');
    cutModeBtn.classList.toggle('active', toolMode === 'cut');

    for (const [id, b] of shapeBtns.entries()) {
      b.classList.toggle('active', id === activeShape && toolMode === 'cut');
    }
    for (const [rad, b] of sizeBtns.entries()) {
      b.classList.toggle('active', rad === activeSize && toolMode === 'cut');
    }
    for (const [hex, sw] of paperSwatches.entries()) {
      sw.classList.toggle('active', hex === state.paperColor);
    }
  }

  function drawMain() {
    const hoverPoly =
      toolMode === 'cut' && hoverCoords
        ? makeCutShape(activeShape, hoverCoords[0], hoverCoords[1], activeSize)
        : null;
    lastMetrics = renderPaperToCanvas(mainCanvas, state, {
      hoverPoly,
      dragPreview,
      showHandles: toolMode === 'fold' && state.folds.length < MAX_FOLDS,
    });
  }

  function renderAll() {
    stepBadge.textContent = `${state.folds.length} / ${MAX_FOLDS} Kat • ${state.cuts.length} Kesik`;
    undoBtn.disabled = history.length === 0;

    const region = getFoldedRegion(state.folds);
    const foldDisabled = state.folds.length >= MAX_FOLDS || state.unfoldCount > 0;
    for (const { kind, btn } of quickFoldButtons) {
      if (foldDisabled) {
        btn.disabled = true;
      } else {
        const candidate = createAdaptiveQuickFold(region, kind);
        btn.disabled = !candidate || !validateFold(region, candidate);
      }
    }

    const isFullyUnfolded = state.folds.length > 0 && state.unfoldCount >= state.folds.length;
    stepUnfoldBtn.disabled = state.folds.length === 0 || isFullyUnfolded;
    unfoldAllBtn.disabled = state.folds.length === 0 && state.cuts.length === 0;
    unfoldAllBtn.textContent = isFullyUnfolded ? 'Tekrar Katla' : 'Tamamını Aç!';

    mainCanvas.classList.toggle('unfolded', state.unfoldCount > 0);
    mainCanvas.classList.toggle('cut-mode', toolMode === 'cut' && state.unfoldCount === 0);

    if (state.unfoldCount > 0) {
      stageHint.textContent =
        state.unfoldCount < state.folds.length
          ? `${state.unfoldCount} kat açıldı — devam etmek için "1 Kat Aç" veya "Tamamını Aç!" kullanın.`
          : 'Tam açık görünüm: Kesiklerin simetrisini ve kat izlerini inceleyin!';
    } else if (toolMode === 'fold') {
      stageHint.textContent =
        state.folds.length >= MAX_FOLDS
          ? 'En fazla 5 kat yapıldı! Şimdi Makas moduna geçip kesik atabilirsiniz.'
          : 'Sarı köşe veya beyaz kenar noktalarından tutup sürükleyerek katlayın (ya da sağdan hızlı katla seçin).';
    } else {
      stageHint.textContent =
        'Katlı kağıdın kenarına, köşesine veya ortasına dokunarak kesik atın, sonra açın!';
    }

    if (history.length > 0) {
      const prev = history[history.length - 1];
      renderPaperToCanvas(prevCanvas, prev, { padding: 14, hideNumbers: true });
      prevLabel.textContent = `Bir önceki: ${prev.label} (${prev.folds.length} kat, ${prev.cuts.length} kesik)`;
    } else {
      renderPaperToCanvas(
        prevCanvas,
        { folds: [], cuts: [], unfoldCount: 0, paperColor: state.paperColor },
        { padding: 14, hideNumbers: true }
      );
      prevLabel.textContent = 'Henüz önceki adım yok. İlk işlemden sonra burada görünür.';
    }

    updateToolButtons();
    drawMain();
  }

  renderAll();
}

init();
