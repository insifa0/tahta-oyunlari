import './home.css';
import apps from 'virtual:apps-manifest';
import { renderAppIcon } from './icons.js';

function el(tag, className, textContent) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent !== undefined) node.textContent = textContent;
  return node;
}

function normalizeTr(text) {
  return String(text || '').toLocaleLowerCase('tr');
}

const CARD_CTA_COLORS = ['cta-green', 'cta-orange', 'cta-blue', 'cta-pink'];

function initHome() {
  const root = document.getElementById('app');
  if (!root) return;

  let searchQuery = '';
  let activeCategory = 'Tümü';
  let activeGrade = 'Tüm Sınıflar';

  const shell = el('div', 'portal-shell');

  // Top Wooden Game HUD Bar
  const nav = el('header', 'portal-nav');
  const navInner = el('div', 'wood-hud-bar');

  const brand = el('a', 'brand-cluster');
  brand.href = '/';
  const brandMark = el('div', 'brand-mark');
  brandMark.innerHTML = `
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <polygon points="16,3 28,9.5 16,16 4,9.5" fill="#FEF08A" stroke="#2D1B0E" stroke-width="1.8"/>
      <polygon points="4,9.5 16,16 16,28.5 4,22" fill="#3B82F6" stroke="#2D1B0E" stroke-width="1.8"/>
      <polygon points="28,9.5 16,16 16,28.5 28,22" fill="#FF3B5C" stroke="#2D1B0E" stroke-width="1.8"/>
    </svg>
  `;
  const brandText = el('div', 'brand-text');
  brandText.appendChild(el('span', 'brand-name', 'Tahta Oyunları'));
  brand.appendChild(brandMark);
  brand.appendChild(brandText);

  // Center HUD Category / Grade Pills
  const hudFilters = el('div', 'hud-filters');
  const categories = ['Tümü', ...new Set(apps.map((a) => a.category).filter(Boolean))];
  const chipButtons = new Map();

  for (const cat of categories) {
    const chip = el('button', 'hud-pill', cat);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      activeCategory = cat;
      updateFilterButtons();
      renderCards();
    });
    hudFilters.appendChild(chip);
    chipButtons.set(cat, chip);
  }

  const gradeButtons = new Map();
  for (const g of ['İlkokul', 'Ortaokul']) {
    const gBtn = el('button', 'hud-pill hud-pill-grade', g);
    gBtn.type = 'button';
    gBtn.addEventListener('click', () => {
      activeGrade = activeGrade === g ? 'Tüm Sınıflar' : g;
      updateFilterButtons();
      renderCards();
    });
    hudFilters.appendChild(gBtn);
    gradeButtons.set(g, gBtn);
  }

  // Right HUD Actions (Search + Fullscreen)
  const navActions = el('div', 'nav-actions');

  const searchWrap = el('div', 'hud-search-wrap');
  searchWrap.innerHTML = `
    <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20L16.2 16.2" stroke-linecap="round" />
    </svg>
  `;
  const searchInput = el('input', 'hud-search-input');
  searchInput.type = 'search';
  searchInput.placeholder = 'Oyun ara...';
  searchInput.setAttribute('aria-label', 'Oyun ara');
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim();
    renderCards();
  });
  searchWrap.appendChild(searchInput);

  const fullscreenBtn = el('button', 'hud-icon-btn', '⛶ Tam Ekran');
  fullscreenBtn.type = 'button';
  fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });
  document.addEventListener('fullscreenchange', () => {
    fullscreenBtn.textContent = document.fullscreenElement ? '✕ Çık' : '⛶ Tam Ekran';
  });

  navActions.appendChild(searchWrap);
  navActions.appendChild(fullscreenBtn);

  navInner.appendChild(brand);
  navInner.appendChild(hudFilters);
  navInner.appendChild(navActions);
  nav.appendChild(navInner);

  // Main Island Lobby Content
  const main = el('main', 'portal-main');

  // Center Parchment Hero Banner ("ZEP Zekâ Oyunları") with Explorer Characters
  const heroStage = el('section', 'hero-stage');

  const heroRow = el('div', 'hero-characters-row');

  const boyImg = document.createElement('img');
  boyImg.src = '/images/explorer-boy.png';
  boyImg.alt = 'Kaşif Çocuk';
  boyImg.className = 'hero-explorer explorer-left';
  heroRow.appendChild(boyImg);

  const parchmentSign = el('div', 'parchment-sign');
  parchmentSign.innerHTML = `
    <div class="parchment-rope rope-left" aria-hidden="true"></div>
    <div class="parchment-rope rope-right" aria-hidden="true"></div>
    <svg class="parchment-compass" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="24" stroke="#8C6239" stroke-width="2.5" stroke-dasharray="4 3"/>
      <polygon points="32,8 37,27 56,32 37,37 32,56 27,37 8,32 27,27" fill="#B47B44" opacity="0.45"/>
      <circle cx="32" cy="32" r="5" fill="#6B4423"/>
    </svg>
    <div class="parchment-map-trail" aria-hidden="true"></div>
    <div class="parchment-kicker">ZEP</div>
    <h1 class="parchment-title">Zekâ Oyunları</h1>
  `;

  const heroPlayBtn = el('a', 'btn-hero-play', 'Hemen Oyna ▶');
  heroPlayBtn.href = apps[0]?.href || '/apps/kup-gorunumleri/';
  parchmentSign.appendChild(heroPlayBtn);
  heroRow.appendChild(parchmentSign);

  const girlImg = document.createElement('img');
  girlImg.src = '/images/explorer-girl.png';
  girlImg.alt = 'Kaşif Kız';
  girlImg.className = 'hero-explorer explorer-right';
  heroRow.appendChild(girlImg);

  heroStage.appendChild(heroRow);

  // Teacher Private Lesson Pill right under the hero CTA
  const teacherBar = el('a', 'teacher-pill-bar');
  teacherBar.href = 'https://www.instagram.com/ciftci_selma_/';
  teacherBar.target = '_blank';
  teacherBar.rel = 'noopener noreferrer';
  teacherBar.innerHTML = `
    <span class="teacher-avatar" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2">
        <rect x="3" y="3" width="18" height="18" rx="5"/>
        <circle cx="12" cy="12" r="4"/>
        <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/>
      </svg>
    </span>
    <span class="teacher-pill-text">
      <strong>Selma Öğretmen ile Özel Ders</strong>
      <span class="teacher-pill-handle">@ciftci_selma_ • 1–6. Sınıf &amp; ZEP</span>
    </span>
    <span class="teacher-pill-arrow" aria-hidden="true">›</span>
  `;
  heroStage.appendChild(teacherBar);
  main.appendChild(heroStage);

  // Stone Tablet Game Cards Shelf
  const shelf = el('section', 'stone-shelf');
  const grid = el('section', 'cards-grid');
  const emptyState = el('div', 'empty-state hidden');
  emptyState.appendChild(el('p', null, 'Aradığınız kritere uygun oyun bulunamadı.'));
  const resetBtn = el('button', 'hud-pill active', 'Filtreleri Temizle');
  resetBtn.type = 'button';
  resetBtn.addEventListener('click', () => {
    searchQuery = '';
    activeCategory = 'Tümü';
    activeGrade = 'Tüm Sınıflar';
    searchInput.value = '';
    updateFilterButtons();
    renderCards();
  });
  emptyState.appendChild(resetBtn);

  shelf.appendChild(grid);
  shelf.appendChild(emptyState);
  main.appendChild(shelf);

  // Bottom Footer Strip
  const footer = el('footer', 'portal-footer');
  footer.innerHTML = `
    <span>Selma Çiftçi • 27 Yıllık Sınıf Öğretmeni • Online Özel Ders &amp; ZEP</span>
    <a class="footer-insta-link" href="https://www.instagram.com/ciftci_selma_/" target="_blank" rel="noopener noreferrer">
      <span>Instagram: <strong>@ciftci_selma_</strong></span>
    </a>
  `;

  shell.appendChild(nav);
  shell.appendChild(main);
  shell.appendChild(footer);
  root.appendChild(shell);

  function updateFilterButtons() {
    for (const [cat, btn] of chipButtons.entries()) {
      btn.classList.toggle('active', cat === activeCategory);
    }
    for (const [grade, btn] of gradeButtons.entries()) {
      btn.classList.toggle('active', grade === activeGrade);
    }
  }

  function renderCards() {
    grid.innerHTML = '';
    const q = normalizeTr(searchQuery);

    const filtered = apps.filter((app) => {
      if (activeCategory !== 'Tümü' && app.category !== activeCategory) {
        return false;
      }
      if (activeGrade !== 'Tüm Sınıflar') {
        const grades = app.grades || [];
        if (!grades.includes(activeGrade)) return false;
      }
      if (!q) return true;
      const haystack = normalizeTr(
        [app.title, app.subtitle, app.description, app.category, ...(app.tags || [])].join(' ')
      );
      return haystack.includes(q);
    });

    emptyState.classList.toggle('hidden', filtered.length > 0);

    filtered.forEach((app, idx) => {
      const [c1, c2] = app.accentColors || ['#FF8A00', '#FFD400'];
      const ctaClass = CARD_CTA_COLORS[idx % CARD_CTA_COLORS.length];

      const card = el('a', 'stone-card');
      card.href = app.href;

      const gradeBadge = (app.grades || [])[1] || (app.grades || [])[0] || '';
      if (gradeBadge) {
        card.appendChild(el('span', 'stone-grade-pill', gradeBadge));
      }

      card.appendChild(el('h2', 'stone-card-title', app.title));

      const artWrap = el('div', 'stone-art-wrap');
      artWrap.innerHTML = renderAppIcon(app.icon, c1, c2);
      card.appendChild(artWrap);

      if (app.subtitle) {
        card.appendChild(el('p', 'stone-card-sub', app.subtitle));
      }

      const cta = el('span', `stone-play-btn ${ctaClass}`, 'Oyna ▶');
      card.appendChild(cta);

      grid.appendChild(card);
    });
  }

  updateFilterButtons();
  renderCards();
}

initHome();
