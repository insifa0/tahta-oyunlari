import './styles.css';
import {
  CUT_SHAPES,
  CUT_SIZES,
  FOLD_DEFS,
  getFoldedRegion,
  makeCutShape,
  pointInPolygon,
  renderPaperToCanvas,
} from './paperEngine.js';

function el(tag, className, textContent) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent !== undefined) node.textContent = textContent;
  return node;
}

function cloneState(s) {
  return {
    folds: [...s.folds],
    cuts: s.cuts.map((c) => ({
      foldDepth: c.foldDepth,
      poly: c.poly.map((p) => [...p]),
    })),
    unfolded: s.unfolded,
    label: s.label,
  };
}

function init() {
  const root = document.getElementById('app');
  if (!root) return;

  const state = {
    folds: [],
    cuts: [],
    unfolded: false,
    label: 'Başlangıç (Düz Kare Kağıt)',
  };

  const history = [];
  let activeShape = CUT_SHAPES[0].id;
  let activeSize = CUT_SIZES[1].radius;
  let hoverCoords = null;
  let lastMetrics = { originX: 35, originY: 35, size: 370 };

  const shell = el('div', 'app-shell');

  // Top Bar
  const topBar = el('header', 'top-bar');
  const topLeft = el('div', 'top-group');
  const homeBtn = el('a', 'btn-pill', '← Ana Sayfa');
  homeBtn.href = '/';
  topLeft.appendChild(homeBtn);
  topLeft.appendChild(el('span', 'brand-title', 'Kağıt Katlama ve Kesme'));
  const stepBadge = el('span', 'step-badge', '0 Kat • 0 Kesik');
  topLeft.appendChild(stepBadge);

  const topRight = el('div', 'top-group');
  const undoBtn = el('button', 'btn-pill', 'Geri Al');
  undoBtn.type = 'button';
  undoBtn.disabled = true;
  const resetBtn = el('button', 'btn-pill btn-coral', 'Baştan Başla');
  resetBtn.type = 'button';
  topRight.appendChild(undoBtn);
  topRight.appendChild(resetBtn);

  topBar.appendChild(topLeft);
  topBar.appendChild(topRight);
  shell.appendChild(topBar);

  // Workspace
  const workspace = el('div', 'workspace');

  // Main Paper Stage
  const stageCard = el('section', 'stage-card');
  const stageHint = el(
    'div',
    'stage-hint',
    '1) Sağdan kağıdı katla • 2) Kağıdın kenarına veya ortasına tıklayarak kesik at • 3) Kağıdı Aç!'
  );

  const mainCanvas = document.createElement('canvas');
  mainCanvas.className = 'paper-canvas';
  mainCanvas.width = 480;
  mainCanvas.height = 480;

  const unfoldBtn = el('button', 'btn-pill btn-green', 'Kağıdı Aç!');
  unfoldBtn.type = 'button';

  stageCard.appendChild(stageHint);
  stageCard.appendChild(mainCanvas);
  stageCard.appendChild(unfoldBtn);

  // Side Controls
  const sidePanel = el('aside', 'side-panel');

  // Fold Controls
  const foldBlock = el('div', 'panel-block');
  foldBlock.appendChild(el('h3', 'panel-title', 'Adım 1: Kağıdı Katla (En fazla 2 kat)'));
  const foldBtnsWrap = el('div', 'btn-grid-2');
  const foldButtons = [];

  for (const key of ['vertical', 'horizontal', 'diag_tl_br', 'diag_tr_bl']) {
    const def = FOLD_DEFS[key];
    const btn = el('button', 'btn-pill', def.label);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      if (state.folds.length >= 2 || state.unfolded) return;
      history.push(cloneState(state));
      state.folds.push(key);
      state.label = def.label;
      renderAll();
    });
    foldBtnsWrap.appendChild(btn);
    foldButtons.push(btn);
  }
  foldBlock.appendChild(foldBtnsWrap);
  sidePanel.appendChild(foldBlock);

  // Cut Controls
  const cutBlock = el('div', 'panel-block');
  cutBlock.appendChild(el('h3', 'panel-title', 'Adım 2: Makas Şekli ve Boyutu'));

  const shapeRow = el('div', 'btn-grid-2');
  const shapeBtns = new Map();
  for (const sh of CUT_SHAPES) {
    const b = el('button', 'btn-pill', sh.label);
    b.type = 'button';
    b.addEventListener('click', () => {
      activeShape = sh.id;
      updateToolButtons();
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
      updateToolButtons();
    });
    sizeRow.appendChild(b);
    sizeBtns.set(sz.radius, b);
  }
  cutBlock.appendChild(sizeRow);
  sidePanel.appendChild(cutBlock);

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
  sidePanel.appendChild(prevBlock);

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

  mainCanvas.addEventListener('pointermove', (e) => {
    if (state.unfolded) {
      hoverCoords = null;
      return;
    }
    const pt = toNormalized(e.clientX, e.clientY);
    const region = getFoldedRegion(state.folds);
    if (pointInPolygon(pt, region)) {
      hoverCoords = pt;
    } else {
      hoverCoords = null;
    }
    drawMain();
  });

  mainCanvas.addEventListener('pointerleave', () => {
    hoverCoords = null;
    drawMain();
  });

  mainCanvas.addEventListener('pointerdown', (e) => {
    if (state.unfolded) return;
    const pt = toNormalized(e.clientX, e.clientY);
    const region = getFoldedRegion(state.folds);
    if (!pointInPolygon(pt, region)) return;

    history.push(cloneState(state));
    const poly = makeCutShape(activeShape, pt[0], pt[1], activeSize);
    state.cuts.push({
      foldDepth: state.folds.length,
      poly,
    });
    state.label = 'Kesik Atıldı';
    renderAll();
  });

  unfoldBtn.addEventListener('click', () => {
    history.push(cloneState(state));
    state.unfolded = !state.unfolded;
    state.label = state.unfolded ? 'Kağıt Açıldı' : 'Tekrar Katlandı';
    hoverCoords = null;
    renderAll();
  });

  undoBtn.addEventListener('click', () => {
    const prev = history.pop();
    if (!prev) return;
    state.folds = prev.folds;
    state.cuts = prev.cuts;
    state.unfolded = prev.unfolded;
    state.label = prev.label;
    hoverCoords = null;
    renderAll();
  });

  resetBtn.addEventListener('click', () => {
    if (state.folds.length === 0 && state.cuts.length === 0 && !state.unfolded) return;
    history.push(cloneState(state));
    state.folds = [];
    state.cuts = [];
    state.unfolded = false;
    state.label = 'Baştan Başlandı';
    hoverCoords = null;
    renderAll();
  });

  function updateToolButtons() {
    for (const [id, b] of shapeBtns.entries()) {
      b.classList.toggle('active', id === activeShape);
    }
    for (const [rad, b] of sizeBtns.entries()) {
      b.classList.toggle('active', rad === activeSize);
    }
  }

  function drawMain() {
    const hoverPoly = hoverCoords
      ? makeCutShape(activeShape, hoverCoords[0], hoverCoords[1], activeSize)
      : null;
    lastMetrics = renderPaperToCanvas(mainCanvas, state, { hoverPoly });
  }

  function renderAll() {
    stepBadge.textContent = `${state.folds.length} Kat • ${state.cuts.length} Kesik`;
    undoBtn.disabled = history.length === 0;

    const foldDisabled = state.folds.length >= 2 || state.unfolded;
    for (const b of foldButtons) {
      b.disabled = foldDisabled;
    }

    mainCanvas.classList.toggle('unfolded', state.unfolded);
    unfoldBtn.textContent = state.unfolded ? 'Tekrar Katla' : 'Kağıdı Aç!';

    if (state.unfolded) {
      stageHint.textContent = 'Açık görünüm: Kesiklerin simetrisini ve kat izlerini inceleyin!';
    } else if (state.folds.length === 0) {
      stageHint.textContent = 'Sağdan katlama yönü seçin veya kağıdın üzerine tıklayıp kesik atın.';
    } else {
      stageHint.textContent = 'Katlı kağıdın kenarlarına, köşelerine veya ortasına dokunarak kesik atın, ardından Kağıdı Aç!';
    }

    // Update Previous Step thumbnail
    if (history.length > 0) {
      const prev = history[history.length - 1];
      renderPaperToCanvas(prevCanvas, prev, { padding: 14 });
      prevLabel.textContent = `Bir önceki durum: ${prev.label} (${prev.folds.length} kat, ${prev.cuts.length} kesik)`;
    } else {
      renderPaperToCanvas(prevCanvas, { folds: [], cuts: [], unfolded: false }, { padding: 14 });
      prevLabel.textContent = 'Henüz önceki adım yok. İlk işlemden sonra burada görünür.';
    }

    updateToolButtons();
    drawMain();
  }

  renderAll();
}

init();
