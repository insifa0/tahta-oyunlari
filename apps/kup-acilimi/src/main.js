import './styles.css';
import { FACES, NET_PRESETS } from './nets.js';
import { CubeNetScene } from './scene.js';
import { isMuted, playClick, playError, playFold, playSuccess, setMuted } from '../../../src/shared/sound.js';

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
    ['dice', 'Zar Noktaları'],
    ['arrow', 'Yönlü Ok'],
    ['none', 'Sadece Renk'],
  ]) {
    const opt = el('option', null, txt);
    opt.value = val;
    labelSelect.appendChild(opt);
  }
  brandPill.appendChild(labelSelect);
  topLeft.appendChild(brandPill);

  const topRight = el('div', 'top-group');
  const selectBaseBtn = el('button', 'btn-pill', '🔵 Zemin Nokta Seç');
  selectBaseBtn.type = 'button';
  const threeFaceCamBtn = el('button', 'btn-pill active', '3 Yüzey Açısı');
  threeFaceCamBtn.type = 'button';
  const topCamBtn = el('button', 'btn-pill', 'Üstten Bak');
  topCamBtn.type = 'button';
  const xrayBtn = el('button', 'btn-pill', 'Şeffaf (X-Ray)');
  xrayBtn.type = 'button';
  const soundBtn = el('button', 'btn-pill active', 'Ses Açık');
  soundBtn.type = 'button';
  const fsBtn = el('button', 'btn-pill', 'Tam Ekran');
  fsBtn.type = 'button';

  topRight.appendChild(selectBaseBtn);
  topRight.appendChild(threeFaceCamBtn);
  topRight.appendChild(topCamBtn);
  topRight.appendChild(xrayBtn);
  topRight.appendChild(soundBtn);
  topRight.appendChild(fsBtn);

  topBar.appendChild(topLeft);
  topBar.appendChild(topRight);
  shell.appendChild(topBar);

  // Stage Area below top bar (prevents overlap when top-bar wraps)
  const stageArea = el('div', 'stage-area');
  const canvasMount = el('div', 'canvas-mount');
  stageArea.appendChild(canvasMount);

  // Invalid "Tuzak" Net Warning Banner
  const trapBanner = el(
    'div',
    'trap-banner hidden',
    'Dikkat! Bu açılım katlandığında yüzler çakışır — küp oluşturmaz!'
  );
  stageArea.appendChild(trapBanner);

  // Face Selection & Opposite Guess Game Card
  const faceCard = el('div', 'face-card');
  const faceCardTitle = el('div', 'face-card-title', 'Karşı Yüz Tahmin Oyunu');
  const faceInfo = el('div', 'face-pill-row');
  const faceSwatch = el('div', 'face-swatch');
  faceSwatch.style.backgroundColor = '#FACC15';
  const faceName = el('span', 'face-name', 'Bir yüzeye tıklayın');
  faceInfo.appendChild(faceSwatch);
  faceInfo.appendChild(faceName);

  const guessPrompt = el('div', 'face-card-title hidden', 'Karşısındaki renk hangisi?');
  const guessChoices = el('div', 'guess-choices hidden');
  const guessFeedback = el('div', 'guess-feedback hidden');
  const oppositeBtn = el('button', 'btn-pill', 'Karşı Yüzü Göster');
  oppositeBtn.type = 'button';
  oppositeBtn.disabled = true;

  const setBaseBtn = el('button', 'btn-pill btn-blue-outline', '🔵 Bu Kareyi Zemin Yap');
  setBaseBtn.type = 'button';
  setBaseBtn.disabled = true;

  const baseStatusRow = el('div', 'base-status-row');
  const baseDotIcon = el('span', 'base-dot-icon');
  const baseStatusText = el('span', null, 'Zemin: ALT (1)');
  baseStatusRow.appendChild(baseDotIcon);
  baseStatusRow.appendChild(baseStatusText);

  faceCard.appendChild(faceCardTitle);
  faceCard.appendChild(baseStatusRow);
  faceCard.appendChild(faceInfo);
  faceCard.appendChild(guessPrompt);
  faceCard.appendChild(guessChoices);
  faceCard.appendChild(guessFeedback);
  faceCard.appendChild(oppositeBtn);
  faceCard.appendChild(setBaseBtn);
  stageArea.appendChild(faceCard);

  // Bottom Control Dock (styled as left side dock in CSS)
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
  const prevStepBtn = el('button', 'btn-pill', '◀ 1 Kenar Aç');
  prevStepBtn.type = 'button';
  const nextStepBtn = el('button', 'btn-pill', '1 Kenar Katla ▶');
  nextStepBtn.type = 'button';

  rightCtrls.appendChild(seqBtn);
  rightCtrls.appendChild(prevStepBtn);
  rightCtrls.appendChild(nextStepBtn);

  controlsRow.appendChild(leftCtrls);
  controlsRow.appendChild(rightCtrls);
  dock.appendChild(controlsRow);
  stageArea.appendChild(dock);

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
  stageArea.appendChild(instaBadge);
  shell.appendChild(stageArea);

  root.appendChild(shell);

  let animRaf = null;
  let sequential = false;
  let xrayActive = false;
  let selectBaseMode = false;

  const scene = new CubeNetScene(canvasMount, {
    onCameraManualOrbit() {
      threeFaceCamBtn.classList.remove('active');
      topCamBtn.classList.remove('active');
    },
    onBaseFaceChange(baseFaceId) {
      const bf = FACES[baseFaceId];
      if (bf) {
        baseStatusText.textContent = `Zemin: ${bf.label} (${bf.number})`;
      }
      if (scene.selectedFaceId) {
        setBaseBtn.disabled = scene.selectedFaceId === baseFaceId;
      }
    },
    onFaceSelect(faceId, oppShown) {
      if (selectBaseMode && faceId) {
        scene.setBaseFace(faceId);
        playClick();
      }
      guessFeedback.classList.add('hidden');
      guessChoices.innerHTML = '';

      if (!faceId) {
        faceSwatch.style.backgroundColor = '#FEF08A';
        faceName.textContent = selectBaseMode ? 'Zemin olacak kareye tıklayın' : 'Bir yüzeye tıklayın';
        guessPrompt.classList.add('hidden');
        guessChoices.classList.add('hidden');
        oppositeBtn.disabled = true;
        oppositeBtn.classList.remove('active');
        oppositeBtn.textContent = 'Karşı Yüzü Göster';
        setBaseBtn.disabled = true;
        return;
      }

      const f = FACES[faceId];
      const opp = FACES[f.oppositeId];
      faceSwatch.style.backgroundColor = f.color;
      faceName.textContent = oppShown ? `${f.label} ↔ ${opp.label}` : `${f.label} (${f.number})`;

      guessPrompt.classList.remove('hidden');
      guessChoices.classList.remove('hidden');

      for (const candidate of Object.values(FACES)) {
        if (candidate.id === faceId) continue;
        const sw = el('button', 'guess-swatch');
        sw.type = 'button';
        sw.style.backgroundColor = candidate.color;
        sw.title = candidate.label;
        sw.addEventListener('click', () => {
          guessFeedback.classList.remove('hidden', 'ok', 'err');
          if (candidate.id === f.oppositeId) {
            guessFeedback.classList.add('ok');
            guessFeedback.textContent = `Harika! Karşısı ${opp.label} yüzeyi!`;
            scene.setHighlightOpposite(true);
            playSuccess();
          } else {
            guessFeedback.classList.add('err');
            guessFeedback.textContent = `Bu ${candidate.label}. Tekrar deneyin!`;
            playError();
          }
        });
        guessChoices.appendChild(sw);
      }

      oppositeBtn.disabled = false;
      oppositeBtn.classList.toggle('active', oppShown);
      oppositeBtn.textContent = oppShown ? 'Karşı Yüz Gizle' : 'Karşı Yüzü Göster';
      setBaseBtn.disabled = faceId === scene.baseFaceId;
    },
  });

  function updateSliderUI(progress) {
    const pct = Math.round(progress * 100);
    foldSlider.value = String(pct);
    const stepNum = Math.round(progress * 5);
    if (pct === 0) {
      percentBadge.textContent = '%0 Açık (0/5)';
    } else if (pct === 100) {
      percentBadge.textContent = '%100 Kapalı (5/5)';
    } else if (sequential) {
      percentBadge.textContent = `%${pct} (${stepNum}/5 Kenar)`;
    } else {
      percentBadge.textContent = `%${pct} Katlı`;
    }
  }

  function animateFoldTo(target) {
    if (animRaf) cancelAnimationFrame(animRaf);
    const animTarget = Math.max(0, Math.min(1, target));
    const startVal = scene.foldProgress;
    const startTime = performance.now();
    const baseMs = sequential ? 2400 : 1800;
    const duration = Math.max(280, Math.abs(animTarget - startVal) * baseMs);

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
    playFold();
    animateFoldTo(target);
  });

  openBtn.addEventListener('click', () => {
    playFold();
    animateFoldTo(0);
  });
  closeBtn.addEventListener('click', () => {
    playFold();
    animateFoldTo(1);
  });

  seqBtn.addEventListener('click', () => {
    sequential = !sequential;
    scene.setSequential(sequential);
    seqBtn.classList.toggle('active', sequential);
    seqBtn.textContent = sequential ? 'Mod: Tek Tek (1 Kenar)' : 'Mod: Hepsi Birlikte';
    updateSliderUI(scene.foldProgress);
    playClick();
  });

  prevStepBtn.addEventListener('click', () => {
    if (!sequential) {
      sequential = true;
      scene.setSequential(true);
      seqBtn.classList.add('active');
      seqBtn.textContent = 'Mod: Tek Tek (1 Kenar)';
    }
    const currentStep = Math.round(scene.foldProgress * 5);
    playFold();
    animateFoldTo(Math.max(0, (currentStep - 1) / 5));
  });

  nextStepBtn.addEventListener('click', () => {
    if (!sequential) {
      sequential = true;
      scene.setSequential(true);
      seqBtn.classList.add('active');
      seqBtn.textContent = 'Mod: Tek Tek (1 Kenar)';
    }
    const currentStep = Math.round(scene.foldProgress * 5);
    playFold();
    animateFoldTo(Math.min(1, (currentStep + 1) / 5));
  });

  netSelect.addEventListener('change', () => {
    const preset = NET_PRESETS.find((p) => p.id === netSelect.value);
    trapBanner.classList.toggle('hidden', preset ? preset.valid : true);
    scene.setNet(netSelect.value);
    playClick();
  });

  labelSelect.addEventListener('change', () => {
    scene.setLabelMode(labelSelect.value);
    playClick();
  });

  oppositeBtn.addEventListener('click', () => {
    scene.setHighlightOpposite(!scene.highlightOpposite);
    playClick();
  });

  setBaseBtn.addEventListener('click', () => {
    if (!scene.selectedFaceId) return;
    scene.setBaseFace(scene.selectedFaceId);
    playClick();
  });

  selectBaseBtn.addEventListener('click', () => {
    selectBaseMode = !selectBaseMode;
    selectBaseBtn.classList.toggle('active', selectBaseMode);
    if (!scene.selectedFaceId) {
      faceName.textContent = selectBaseMode ? 'Zemin olacak kareye tıklayın' : 'Bir yüzeye tıklayın';
    }
    playClick();
  });

  threeFaceCamBtn.addEventListener('click', () => {
    scene.setCameraPreset('three');
    threeFaceCamBtn.classList.add('active');
    topCamBtn.classList.remove('active');
    playClick();
  });

  topCamBtn.addEventListener('click', () => {
    scene.setCameraPreset('top');
    topCamBtn.classList.add('active');
    threeFaceCamBtn.classList.remove('active');
    playClick();
  });

  xrayBtn.addEventListener('click', () => {
    xrayActive = !xrayActive;
    scene.setTransparent(xrayActive);
    xrayBtn.classList.toggle('active', xrayActive);
    playClick();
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
}

init();
