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

function initHome() {
  const root = document.getElementById('app');
  if (!root) return;

  let searchQuery = '';
  let activeCategory = 'Tümü';
  let activeGrade = 'Tüm Sınıflar';

  const shell = el('div', 'portal-shell');

  // Floating decorative toy shapes
  const decor = el('div', 'toy-decor');
  decor.appendChild(el('div', 'toy-shape toy-shape-1'));
  decor.appendChild(el('div', 'toy-shape toy-shape-2'));
  decor.appendChild(el('div', 'toy-shape toy-shape-3'));
  decor.appendChild(el('div', 'toy-shape toy-shape-4'));
  shell.appendChild(decor);

  // Navbar
  const nav = el('header', 'portal-nav');
  const navInner = el('div', 'nav-bar-inner');

  const brand = el('div', 'brand-cluster');
  const brandMark = el('div', 'brand-mark');
  brandMark.innerHTML = `
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <polygon points="16,3 28,9.5 16,16 4,9.5" fill="#FEF08A" stroke="#2D1B0E" stroke-width="1.6"/>
      <polygon points="4,9.5 16,16 16,28.5 4,22" fill="#4ADE80" stroke="#2D1B0E" stroke-width="1.6"/>
      <polygon points="28,9.5 16,16 16,28.5 28,22" fill="#F97316" stroke="#2D1B0E" stroke-width="1.6"/>
    </svg>
  `;
  const brandText = el('div', 'brand-text');
  brandText.appendChild(el('span', 'brand-name', 'Tahta Oyunları'));
  brandText.appendChild(el('span', 'brand-sub', 'Oyuncak Dünyası • Akıllı Tahta Portalı'));
  brand.appendChild(brandMark);
  brand.appendChild(brandText);

  const navActions = el('div', 'nav-actions');
  const countBadge = el('span', 'count-badge', `${apps.length} Uygulama`);
  const fullscreenBtn = el('button', 'btn-pill', 'Tam Ekran');
  fullscreenBtn.type = 'button';
  fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });
  document.addEventListener('fullscreenchange', () => {
    fullscreenBtn.textContent = document.fullscreenElement ? 'Tam Ekrandan Çık' : 'Tam Ekran';
  });
  const navInsta = el('a', 'insta-badge-inline');
  navInsta.href = 'https://www.instagram.com/ciftci_selma/';
  navInsta.target = '_blank';
  navInsta.rel = 'noopener noreferrer';
  navInsta.innerHTML = `
    <span class="insta-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.3">
        <rect x="3" y="3" width="18" height="18" rx="5"/>
        <circle cx="12" cy="12" r="4"/>
        <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/>
      </svg>
    </span>
    <span>@ciftci_selma</span>
  `;
  navActions.appendChild(navInsta);
  navActions.appendChild(countBadge);
  navActions.appendChild(fullscreenBtn);

  navInner.appendChild(brand);
  navInner.appendChild(navActions);
  nav.appendChild(navInner);

  // Main Content
  const main = el('main', 'portal-main');

  const hero = el('section', 'hero-banner');
  const heroCopy = el('div');
  heroCopy.appendChild(el('span', 'hero-kicker', 'Akıllı Tahta Oyun Parkı'));
  heroCopy.appendChild(
    el('h1', 'hero-title', 'Oynayarak Keşfet, 3 Boyutlu Düşün!')
  );
  heroCopy.appendChild(
    el(
      'p',
      'hero-desc',
      'Sınıfta akıllı tahtada, tablette veya bilgisayarda dokunarak keşfet, oynayarak öğren!'
    )
  );
  hero.appendChild(heroCopy);

  const teacherCard = el('a', 'teacher-promo-card');
  teacherCard.href = 'https://www.instagram.com/ciftci_selma/';
  teacherCard.target = '_blank';
  teacherCard.rel = 'noopener noreferrer';
  teacherCard.innerHTML = `
    <span class="teacher-promo-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2">
        <rect x="3" y="3" width="18" height="18" rx="5"/>
        <circle cx="12" cy="12" r="4"/>
        <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/>
      </svg>
    </span>
    <span class="teacher-promo-text">
      <span class="teacher-promo-handle">@ciftci_selma</span>
      <span class="teacher-promo-sub">Özel Ders &amp; İletişim</span>
    </span>
  `;
  hero.appendChild(teacherCard);

  main.appendChild(hero);

  // Search & Category Filter Bar
  const filterBar = el('section', 'filter-bar');

  const searchWrap = el('div', 'search-wrap');
  searchWrap.innerHTML = `
    <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20L16.2 16.2" stroke-linecap="round" />
    </svg>
  `;
  const searchInput = el('input', 'search-input');
  searchInput.type = 'search';
  searchInput.placeholder = 'Uygulama veya konu ara...';
  searchInput.setAttribute('aria-label', 'Uygulama veya konu ara');
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim();
    renderCards();
  });
  searchWrap.appendChild(searchInput);

  const categories = ['Tümü', ...new Set(apps.map((a) => a.category).filter(Boolean))];
  const chipsWrap = el('div', 'category-chips');
  const chipButtons = new Map();

  for (const cat of categories) {
    const chip = el('button', 'cat-chip', cat);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      activeCategory = cat;
      updateFilterButtons();
      renderCards();
    });
    chipsWrap.appendChild(chip);
    chipButtons.set(cat, chip);
  }

  const gradeChipsWrap = el('div', 'category-chips');
  const gradeButtons = new Map();
  for (const grade of ['Tüm Sınıflar', 'İlkokul', 'Ortaokul']) {
    const gChip = el('button', 'cat-chip grade-chip', grade);
    gChip.type = 'button';
    gChip.addEventListener('click', () => {
      activeGrade = grade;
      updateFilterButtons();
      renderCards();
    });
    gradeChipsWrap.appendChild(gChip);
    gradeButtons.set(grade, gChip);
  }

  const filterGroups = el('div', 'filter-groups');
  filterGroups.appendChild(chipsWrap);
  filterGroups.appendChild(gradeChipsWrap);

  filterBar.appendChild(searchWrap);
  filterBar.appendChild(filterGroups);
  main.appendChild(filterBar);

  // Cards Grid
  const grid = el('section', 'apps-grid');
  main.appendChild(grid);

  // Empty Search State
  const emptyState = el('section', 'empty-state hidden');
  emptyState.appendChild(el('h2', 'empty-title', 'Eşleşen uygulama bulunamadı'));
  emptyState.appendChild(
    el('p', 'empty-desc', 'Arama kelimesini değiştirebilir veya filtreyi sıfırlayabilirsiniz.')
  );
  const resetBtn = el('button', 'btn-pill btn-reset', 'Filtreyi Temizle');
  resetBtn.type = 'button';
  resetBtn.addEventListener('click', () => {
    searchQuery = '';
    searchInput.value = '';
    activeCategory = 'Tümü';
    activeGrade = 'Tüm Sınıflar';
    updateFilterButtons();
    renderCards();
  });
  emptyState.appendChild(resetBtn);
  main.appendChild(emptyState);

  // Footer
  const footer = el('footer', 'portal-footer');
  footer.innerHTML = `
    <span>Selma Çiftçi • Matematik &amp; Akıllı Tahta Eğitim Portalı</span>
    <a class="footer-insta-link" href="https://www.instagram.com/ciftci_selma/" target="_blank" rel="noopener noreferrer">
      <span class="insta-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.3">
          <rect x="3" y="3" width="18" height="18" rx="5"/>
          <circle cx="12" cy="12" r="4"/>
          <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/>
        </svg>
      </span>
      <span>Özel Ders ve İletişim: <strong>@ciftci_selma</strong></span>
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

  function matchesGrade(app) {
    if (activeGrade === 'Tüm Sınıflar') return true;
    const gradesStr = (app.grades || []).join(' ').toLocaleLowerCase('tr');
    if (activeGrade === 'İlkokul') {
      return gradesStr.includes('ilkokul') || /[1-4]\./.test(gradesStr);
    }
    if (activeGrade === 'Ortaokul') {
      return gradesStr.includes('ortaokul') || /[5-8]/.test(gradesStr);
    }
    return true;
  }

  function matchesApp(app) {
    if (activeCategory !== 'Tümü' && app.category !== activeCategory) {
      return false;
    }
    if (!matchesGrade(app)) {
      return false;
    }
    if (!searchQuery) return true;
    const q = normalizeTr(searchQuery);
    const haystack = [
      app.title,
      app.subtitle,
      app.description,
      app.category,
      ...(app.grades || []),
      ...(app.tags || []),
    ]
      .map(normalizeTr)
      .join(' ');
    return haystack.includes(q);
  }

  function renderCards() {
    const filtered = apps.filter(matchesApp);
    grid.innerHTML = '';

    if (filtered.length === 0) {
      grid.classList.add('hidden');
      emptyState.classList.remove('hidden');
      return;
    }

    grid.classList.remove('hidden');
    emptyState.classList.add('hidden');

    for (const app of filtered) {
      const card = el('a', 'app-card');
      card.href = app.href;

      const banner = el('div', 'card-banner');
      const c1 = app.accent || '#FDE047';
      const c2 = app.accentSecondary || '#FB923C';
      banner.style.background = `radial-gradient(circle at 50% 45%, #FEF08A 0%, ${c1} 55%, ${c2} 100%)`;

      const topBadges = el('div', 'card-badges-top');
      topBadges.appendChild(el('span', 'cat-pill', app.category || 'Etkinlik'));

      const gradesWrap = el('div', 'grade-pills');
      for (const grade of app.grades || []) {
        gradesWrap.appendChild(el('span', 'grade-pill', grade));
      }
      topBadges.appendChild(gradesWrap);
      banner.appendChild(topBadges);

      const iconHost = el('div');
      iconHost.innerHTML = renderAppIcon(app.icon, c1, c2);
      banner.appendChild(iconHost.firstElementChild);

      const body = el('div', 'card-body');
      body.appendChild(el('h2', 'card-title', app.title));
      if (app.subtitle) {
        body.appendChild(el('p', 'card-subtitle', app.subtitle));
      }
      if (app.description) {
        body.appendChild(el('p', 'card-desc', app.description));
      }

      if (app.tags && app.tags.length > 0) {
        const tagsWrap = el('div', 'card-tags');
        for (const tag of app.tags) {
          tagsWrap.appendChild(el('span', 'tag-chip', tag));
        }
        body.appendChild(tagsWrap);
      }

      body.appendChild(el('span', 'card-cta', 'OYNA! →'));

      card.appendChild(banner);
      card.appendChild(body);
      grid.appendChild(card);
    }
  }

  updateFilterButtons();
  renderCards();
}

initHome();
