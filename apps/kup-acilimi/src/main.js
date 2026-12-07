import './styles.css';
import { FACES, NET_PRESETS } from './nets.js';
import { CubeNetScene } from './scene.js';

function el(tag, className, textContent) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent !== undefined) node.textContent = textContent;
  return node;
}

function init() {
  const root = document.getElementById('app');
  if (!root) return;

  const shell = el('div', 'app-shell');
  const canvasMount = el('div', 'canvas-mount');
  shell.appendChild(canvasMount);

  // Top Bar
  const topBar = el('div', 'top-bar');
  const topLeft = el('div', 'top-group');

  const homeBtn = el('a', 'btn-pill', '← Ana Sayfa');
  homeBtn.href = '/';
  topLeft.appendChild(homeBtn);

  const brandPill = el('div', 'glass-pill');
  brandPill.appendChild(el('span', 'brand-title', 'Küp Açılımı 3B'));

  const netSelect = el('select', 'toy-select');
  netSelect.setAttribute('aria-label', 'Açılım Şablonu');
  for (const preset of NET_PRESETS) {
    const opt = el('option', null, preset.name);
    opt.value = preset.id;
    netSelect.appendChild(opt);
  }
  brandPill.appendChild(netSelect);

  const labelSelect = el('select', 'toy-select');
  labelSelect.setAttribute('aria-label', 'Yüzey Etiketi');
  for (const [val, txt] of [
    ['name', 'Yüzey Adı'],
    ['number', 'Sayı (1–6)'],
    ['none', 'Sadece Renk'],
  ]) {
    const opt = el('option', null, txt);
    opt.value = val;
    labelSelect.appendChild(opt);
  }
  brandPill.appendChild(labelSelect);
  topLeft.appendChild(brandPill);

  const topRight = el('div', 'top-group');
  const threeFaceCamBtn = el('button', 'btn-pill active', '3 Yüzey Açısı');
  threeFaceCamBtn.type = 'button';
  const topCamBtn = el('button', 'btn-pill', 'Üstten Bak');
  topCamBtn.type = 'button';
  const fsBtn = el('button', 'btn-pill', 'Tam Ekran');
  fsBtn.type = 'button';

  topRight.appendChild(threeFaceCamBtn);
  topRight.appendChild(topCamBtn);
  topRight.appendChild(fsBtn);

  topBar.appendChild(topLeft);
  topBar.appendChild(topRight);
  shell.appendChild(topBar);

  // Face Selection / Opposite Face Info Card
  const faceCard = el('div', 'face-card');
  const faceCardTitle = el('div', 'face-card-title', 'Yüzeye Dokun & Karşısını Bul');
  const faceInfo = el('div', 'face-pill-row');
  const faceSwatch = el('div', 'face-swatch');
  faceSwatch.style.backgroundColor = '#FACC15';
  const faceName = el('span', 'face-name', 'Bir yüzeye tıklayın');
  faceInfo.appendChild(faceSwatch);
  faceInfo.appendChild(faceName);

  const oppositeBtn = el('button', 'btn-pill', 'Karşı Yüzü Göster');
  oppositeBtn.type = 'button';
  oppositeBtn.disabled = true;

  faceCard.appendChild(faceCardTitle);
  faceCard.appendChild(faceInfo);
  faceCard.appendChild(oppositeBtn);
  shell.appendChild(faceCard);

  // Bottom Control Dock
  const dock = el('div', 'bottom-dock');

  const sliderRow = el('div', 'slider-row');
  sliderRow.appendChild(el('span', 'slider-label', 'Açık (%0)'));

  const foldSlider = el('input', 'fold-slider');
  foldSlider.type = 'range';
  foldSlider.min = '0';
  foldSlider.max = '100';
  foldSlider.value = '100';
  foldSlider.setAttribute('aria-label', 'Katlanma Oranı');

  sliderRow.appendChild(foldSlider);
  sliderRow.appendChild(el('span', 'slider-label', 'Kapalı (%100)'));
  const percentBadge = el('span', 'percent-badge', '%100 Kapalı');
  sliderRow.appendChild(percentBadge);
  dock.appendChild(sliderRow);

  const controlsRow = el('div', 'controls-row');
  const leftCtrls = el('div', 'controls-group');
  const rightCtrls = el('div', 'controls-group');

  const playBtn = el('button', 'btn-pill btn-green', 'Aç / Kapat Oynat');
  playBtn.type = 'button';
  const openBtn = el('button', 'btn-pill', 'Tam Aç (%0)');
  openBtn.type = 'button';
  const closeBtn = el('button', 'btn-pill', 'Tam Kapat (%100)');
  closeBtn.type = 'button';

  leftCtrls.appendChild(playBtn);
  leftCtrls.appendChild(openBtn);
  leftCtrls.appendChild(closeBtn);

  const seqBtn = el('button', 'btn-pill', 'Mod: Hepsi Birlikte');
  seqBtn.type = 'button';
  const prevStepBtn = el('button', 'btn-pill', '◀ Önceki Adım');
  prevStepBtn.type = 'button';
  const nextStepBtn = el('button', 'btn-pill', 'Sonraki Adım ▶');
  nextStepBtn.type = 'button';

  rightCtrls.appendChild(seqBtn);
  rightCtrls.appendChild(prevStepBtn);
  rightCtrls.appendChild(nextStepBtn);

  controlsRow.appendChild(leftCtrls);
  controlsRow.appendChild(rightCtrls);
  dock.appendChild(controlsRow);
  shell.appendChild(dock);

  root.appendChild(shell);

  let animTarget = null;
  let animRaf = null;
  let sequential = false;

  const scene = new CubeNetScene(canvasMount, {
    onFaceSelect(faceId, oppShown) {
      if (!faceId) {
        faceSwatch.style.backgroundColor = '#FEF08A';
        faceName.textContent = 'Bir yüzeye tıklayın';
        oppositeBtn.disabled = true;
        oppositeBtn.classList.remove('active');
        oppositeBtn.textContent = 'Karşı Yüzü Göster';
        return;
      }
      const f = FACES[faceId];
      const opp = FACES[f.oppositeId];
      faceSwatch.style.backgroundColor = f.color;
      faceName.textContent = oppShown ? `${f.label} ↔ ${opp.label}` : `${f.label} (${f.number})`;
      oppositeBtn.disabled = false;
      oppositeBtn.classList.toggle('active', oppShown);
      oppositeBtn.textContent = oppShown ? 'Karşı Yüz Gizle' : 'Karşı Yüzü Göster';
    },
  });

  function updateSliderUI(progress) {
    const pct = Math.round(progress * 100);
    foldSlider.value = String(pct);
    if (pct === 0) {
      percentBadge.textContent = '%0 Açık';
    } else if (pct === 100) {
      percentBadge.textContent = '%100 Kapalı';
    } else {
      percentBadge.textContent = `%${pct} Katlı`;
    }
  }

  function animateFoldTo(target) {
    if (animRaf) cancelAnimationFrame(animRaf);
    animTarget = Math.max(0, Math.min(1, target));
    const startVal = scene.foldProgress;
    const startTime = performance.now();
    const duration = Math.max(260, Math.abs(animTarget - startVal) * 1400);

    const step = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const k = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const val = startVal + (animTarget - startVal) * k;
      scene.setFoldProgress(val);
      updateSliderUI(val);
      if (t < 1) {
        animRaf = requestAnimationFrame(step);
      } else {
        animRaf = null;
        animTarget = null;
      }
    };
    animRaf = requestAnimationFrame(step);
  }

  foldSlider.addEventListener('input', () => {
    if (animRaf) {
      cancelAnimationFrame(animRaf);
      animRaf = null;
    }
    const p = Number(foldSlider.value) / 100;
    scene.setFoldProgress(p);
    updateSliderUI(p);
  });

  playBtn.addEventListener('click', () => {
    const target = scene.foldProgress > 0.5 ? 0 : 1;
    animateFoldTo(target);
  });

  openBtn.addEventListener('click', () => animateFoldTo(0));
  closeBtn.addEventListener('click', () => animateFoldTo(1));

  seqBtn.addEventListener('click', () => {
    sequential = !sequential;
    scene.setSequential(sequential);
    seqBtn.classList.toggle('active', sequential);
    seqBtn.textContent = sequential ? 'Mod: Adım Adım' : 'Mod: Hepsi Birlikte';
  });

  prevStepBtn.addEventListener('click', () => {
    if (!sequential) {
      sequential = true;
      scene.setSequential(true);
      seqBtn.classList.add('active');
      seqBtn.textContent = 'Mod: Adım Adım';
    }
    const currentStep = Math.round(scene.foldProgress * 5);
    animateFoldTo(Math.max(0, (currentStep - 1) / 5));
  });

  nextStepBtn.addEventListener('click', () => {
    if (!sequential) {
      sequential = true;
      scene.setSequential(true);
      seqBtn.classList.add('active');
      seqBtn.textContent = 'Mod: Adım Adım';
    }
    const currentStep = Math.round(scene.foldProgress * 5);
    animateFoldTo(Math.min(1, (currentStep + 1) / 5));
  });

  netSelect.addEventListener('change', () => scene.setNet(netSelect.value));
  labelSelect.addEventListener('change', () => scene.setLabelMode(labelSelect.value));
  oppositeBtn.addEventListener('click', () => scene.revealOpposite());

  threeFaceCamBtn.addEventListener('click', () => {
    scene.setCameraPreset('three');
    threeFaceCamBtn.classList.add('active');
    topCamBtn.classList.remove('active');
  });

  topCamBtn.addEventListener('click', () => {
    scene.setCameraPreset('top');
    topCamBtn.classList.add('active');
    threeFaceCamBtn.classList.remove('active');
  });

  fsBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });
}

init();
