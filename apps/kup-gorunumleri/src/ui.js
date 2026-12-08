import { COLORS, DICE_COLOR_ID, VIEWS } from './constants.js';
import { PRESETS } from './presets.js';

function el(tag, className, textContent) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent !== undefined) node.textContent = textContent;
  return node;
}

export class CubeUI {
  constructor(root, handlers) {
    this.root = root;
    this.handlers = handlers;

    this.state = {
      mode: 'add',
      color: COLORS[0].hex,
      activeView: 'iso',
      isOrtho: false,
      orthoLocked: false,
      count: 0,
      canUndo: false,
      canRedo: false,
      drawerOpen: window.innerWidth >= 1024,
      modalOpen: false,
      guessMode: false,
      showCounts: false,
      muted: false,
      revealedViews: new Set(),
      projections: null,
    };

    this._buildDOM();
    this._renderAll();
  }

  _buildDOM() {
    this.shell = el('div', 'app-shell');

    // Left/Main 3D Stage
    this.stageWrap = el('div', 'stage-wrap');
    this.canvasMount = el('div', 'canvas-mount');
    this.stageWrap.appendChild(this.canvasMount);

    // Top Bar
    const topBar = el('div', 'top-bar');

    // Top Left: Home Link + Brand + Counter + Presets
    const topLeft = el('div', 'top-group');
    const homeLink = el('a', 'btn-pill btn-home', '← Ana Sayfa');
    homeLink.href = '/';
    topLeft.appendChild(homeLink);

    const brandPill = el('div', 'glass-pill');
    brandPill.appendChild(el('span', 'brand-title', 'Birim Küpler 3B'));
    this.counterEl = el('span', 'cube-counter', '0 Küp');
    brandPill.appendChild(this.counterEl);

    this.presetSelect = el('select', 'preset-select');
    this.presetSelect.setAttribute('aria-label', 'Örnek Şekiller');
    for (const preset of PRESETS) {
      const opt = el('option', null, preset.name);
      opt.value = preset.id;
      this.presetSelect.appendChild(opt);
    }
    this.presetSelect.addEventListener('change', () => {
      this.handlers.onSelectPreset(this.presetSelect.value);
    });
    brandPill.appendChild(this.presetSelect);
    topLeft.appendChild(brandPill);

    // Top Center: 6-Side Camera Bar
    const topCenter = el('div', 'top-group');
    const viewBar = el('div', 'glass-pill view-bar');
    this.viewButtons = new Map();

    const isoBtn = el('button', 'btn-pill view-btn active', '3B');
    isoBtn.type = 'button';
    isoBtn.addEventListener('click', () => this.handlers.onSelectView('iso'));
    viewBar.appendChild(isoBtn);
    this.viewButtons.set('iso', isoBtn);

    for (const view of VIEWS) {
      const btn = el('button', 'btn-pill view-btn');
      btn.type = 'button';
      const dot = el('span', 'view-dot');
      dot.style.background = view.badgeColor;
      btn.appendChild(dot);
      btn.appendChild(el('span', null, view.label));
      btn.addEventListener('click', () => this.handlers.onSelectView(view.id));
      viewBar.appendChild(btn);
      this.viewButtons.set(view.id, btn);
    }

    this.orthoBtn = el('button', 'btn-pill btn-ortho-toggle', '3B Perspektif');
    this.orthoBtn.type = 'button';
    this.orthoBtn.title = 'Perspektif / Düz (Ortografik) görünüm arasında geçiş yap';
    this.orthoBtn.addEventListener('click', () => this.handlers.onToggleOrtho());
    viewBar.appendChild(this.orthoBtn);

    topCenter.appendChild(viewBar);

    // Top Right: Panel, Big Modal, Sound, Fullscreen
    const topRight = el('div', 'top-group');

    this.drawerToggleBtn = el('button', 'btn-pill btn-icon', '6 Yön Paneli');
    this.drawerToggleBtn.type = 'button';
    this.drawerToggleBtn.addEventListener('click', () => {
      this.state.drawerOpen = !this.state.drawerOpen;
      this._renderDrawerVisibility();
    });
    topRight.appendChild(this.drawerToggleBtn);

    this.modalOpenBtn = el('button', 'btn-pill btn-icon', 'Büyük 6 Yön');
    this.modalOpenBtn.type = 'button';
    this.modalOpenBtn.addEventListener('click', () => {
      this.state.modalOpen = true;
      this._renderModal();
    });
    topRight.appendChild(this.modalOpenBtn);

    this.soundBtn = el('button', 'btn-pill btn-icon', 'Ses Açık');
    this.soundBtn.type = 'button';
    this.soundBtn.addEventListener('click', () => {
      this.state.muted = !this.state.muted;
      this.handlers.onToggleMute(this.state.muted);
      this._renderTopControls();
    });
    topRight.appendChild(this.soundBtn);

    this.fullscreenBtn = el('button', 'btn-pill btn-icon', 'Tam Ekran');
    this.fullscreenBtn.type = 'button';
    this.fullscreenBtn.addEventListener('click', () => this._toggleFullscreen());
    document.addEventListener('fullscreenchange', () => {
      this.fullscreenBtn.textContent = document.fullscreenElement ? 'Tam Ekrandan Çık' : 'Tam Ekran';
    });
    topRight.appendChild(this.fullscreenBtn);

    topBar.appendChild(topLeft);
    topBar.appendChild(topCenter);
    topBar.appendChild(topRight);
    this.stageWrap.appendChild(topBar);

    // Left Side Dock (moved from bottom center so teacher sees the whole 3D stage)
    const sideDockWrap = el('div', 'side-dock-wrap');
    const dock = el('div', 'side-dock');

    this.addBtn = el('button', 'btn-pill btn-mode-add active', '+ Ekle');
    this.addBtn.type = 'button';
    this.addBtn.title = 'Küp Ekle';
    this.addBtn.addEventListener('click', () => this.handlers.onChangeMode('add'));
    dock.appendChild(this.addBtn);

    this.deleteBtn = el('button', 'btn-pill btn-mode-delete', 'Sil');
    this.deleteBtn.type = 'button';
    this.deleteBtn.title = 'Küp Sil';
    this.deleteBtn.addEventListener('click', () => this.handlers.onChangeMode('delete'));
    dock.appendChild(this.deleteBtn);

    dock.appendChild(el('div', 'dock-divider-h'));

    const palette = el('div', 'color-palette');
    this.colorSwatches = new Map();
    for (const c of COLORS) {
      const sw = el('button', 'color-swatch');
      sw.type = 'button';
      sw.style.backgroundColor = c.hex;
      sw.title = c.name;
      sw.setAttribute('aria-label', c.name);
      sw.addEventListener('click', () => this.handlers.onChangeColor(c.hex));
      palette.appendChild(sw);
      this.colorSwatches.set(c.hex, sw);
    }

    // 6-face multi-color Dice Cube swatch
    const diceSw = el('button', 'color-swatch color-swatch-dice');
    diceSw.type = 'button';
    diceSw.title = 'Zar Küpü (6 Yüzeyi Farklı Renk)';
    diceSw.setAttribute('aria-label', 'Zar Küpü (6 Yüzeyi Farklı Renk)');
    diceSw.innerHTML = '<span class="dice-pip-icon" aria-hidden="true"><span></span><span></span><span></span><span></span></span>';
    diceSw.addEventListener('click', () => this.handlers.onChangeColor(DICE_COLOR_ID));
    palette.appendChild(diceSw);
    this.colorSwatches.set(DICE_COLOR_ID, diceSw);

    dock.appendChild(palette);

    dock.appendChild(el('div', 'dock-divider-h'));

    this.undoBtn = el('button', 'btn-pill btn-action', 'Geri Al');
    this.undoBtn.type = 'button';
    this.undoBtn.addEventListener('click', () => this.handlers.onUndo());
    dock.appendChild(this.undoBtn);

    this.redoBtn = el('button', 'btn-pill btn-action', 'İleri Al');
    this.redoBtn.type = 'button';
    this.redoBtn.addEventListener('click', () => this.handlers.onRedo());
    dock.appendChild(this.redoBtn);

    this.clearBtn = el('button', 'btn-pill btn-action btn-clear', 'Temizle');
    this.clearBtn.type = 'button';
    this.clearBtn.addEventListener('click', () => this.handlers.onClear());
    dock.appendChild(this.clearBtn);

    sideDockWrap.appendChild(dock);
    this.stageWrap.appendChild(sideDockWrap);

    // Compact corner hint pill (bottom-left, non-intrusive)
    this.hintPill = el('div', 'hint-pill');
    this.hintPill.appendChild(
      el('span', null, 'Dokun: Küp koy • Sürükle: Çevir')
    );
    const hintClose = el('button', 'hint-close', '×');
    hintClose.type = 'button';
    hintClose.setAttribute('aria-label', 'İpucunu kapat');
    hintClose.addEventListener('click', () => {
      this.hintPill.classList.add('hidden');
    });
    this.hintPill.appendChild(hintClose);
    this.stageWrap.appendChild(this.hintPill);

    // Teacher Instagram watermark badge (bottom-right corner)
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
    this.stageWrap.appendChild(instaBadge);

    // Right Collapsible Drawer (6 Views)
    this.drawer = el('aside', 'views-drawer');
    const drawerHead = el('div', 'drawer-header');
    const drawerTitleRow = el('div', 'drawer-title-row');
    drawerTitleRow.appendChild(el('h2', 'drawer-title', '6 Yön Görünümü'));

    const drawerCloseBtn = el('button', 'btn-pill btn-action', 'Gizle');
    drawerCloseBtn.type = 'button';
    drawerCloseBtn.style.minHeight = '32px';
    drawerCloseBtn.style.padding = '4px 10px';
    drawerCloseBtn.addEventListener('click', () => {
      this.state.drawerOpen = false;
      this._renderDrawerVisibility();
    });
    drawerTitleRow.appendChild(drawerCloseBtn);
    drawerHead.appendChild(drawerTitleRow);

    const drawerCtrls = el('div', 'drawer-controls');
    this.guessBtnDrawer = el('button', 'toggle-chip', 'Tahmin Modu: Kapalı');
    this.guessBtnDrawer.type = 'button';
    this.guessBtnDrawer.addEventListener('click', () => this._toggleGuessMode());

    this.countsBtnDrawer = el('button', 'toggle-chip counts', 'Sayıları Göster');
    this.countsBtnDrawer.type = 'button';
    this.countsBtnDrawer.addEventListener('click', () => this._toggleShowCounts());

    drawerCtrls.appendChild(this.guessBtnDrawer);
    drawerCtrls.appendChild(this.countsBtnDrawer);
    drawerHead.appendChild(drawerCtrls);

    this.drawerGrid = el('div', 'views-grid');
    this.drawer.appendChild(drawerHead);
    this.drawer.appendChild(this.drawerGrid);

    this.shell.appendChild(this.stageWrap);
    this.shell.appendChild(this.drawer);

    // Full-screen 6-View Comparison Modal
    this.modalBackdrop = el('div', 'modal-backdrop hidden');
    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop) {
        this.state.modalOpen = false;
        this._renderModal();
      }
    });

    const modalSheet = el('div', 'modal-sheet');
    const modalHead = el('div', 'modal-header');
    modalHead.appendChild(el('h2', 'modal-title', '6 Taraflı Görünüm Karşılaştırması'));

    const modalCtrls = el('div', 'drawer-controls');
    this.guessBtnModal = el('button', 'toggle-chip', 'Tahmin Modu: Kapalı');
    this.guessBtnModal.type = 'button';
    this.guessBtnModal.addEventListener('click', () => this._toggleGuessMode());

    this.countsBtnModal = el('button', 'toggle-chip counts', 'Sayıları Göster');
    this.countsBtnModal.type = 'button';
    this.countsBtnModal.addEventListener('click', () => this._toggleShowCounts());

    const modalCloseBtn = el('button', 'btn-pill btn-mode-delete', 'Kapat');
    modalCloseBtn.type = 'button';
    modalCloseBtn.style.minHeight = '36px';
    modalCloseBtn.style.padding = '6px 14px';
    modalCloseBtn.addEventListener('click', () => {
      this.state.modalOpen = false;
      this._renderModal();
    });

    modalCtrls.appendChild(this.guessBtnModal);
    modalCtrls.appendChild(this.countsBtnModal);
    modalCtrls.appendChild(modalCloseBtn);
    modalHead.appendChild(modalCtrls);

    this.modalGrid = el('div', 'modal-body');
    modalSheet.appendChild(modalHead);
    modalSheet.appendChild(this.modalGrid);
    this.modalBackdrop.appendChild(modalSheet);

    this.root.appendChild(this.shell);
    this.root.appendChild(this.modalBackdrop);
  }

  getCanvasMount() {
    return this.canvasMount;
  }

  _toggleGuessMode() {
    this.state.guessMode = !this.state.guessMode;
    this.state.revealedViews.clear();
    this._renderProjections();
    this._renderGuessAndCountButtons();
  }

  _toggleShowCounts() {
    this.state.showCounts = !this.state.showCounts;
    this._renderProjections();
    this._renderGuessAndCountButtons();
  }

  _toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  updateState(partial) {
    Object.assign(this.state, partial);
    this._renderAll();
  }

  _renderAll() {
    this._renderTopControls();
    this._renderDock();
    this._renderDrawerVisibility();
    this._renderGuessAndCountButtons();
    this._renderProjections();
    this._renderModal();
  }

  _renderTopControls() {
    this.counterEl.textContent = `${this.state.count} Küp`;

    for (const [id, btn] of this.viewButtons.entries()) {
      btn.classList.toggle('active', id === this.state.activeView);
    }

    this.orthoBtn.textContent = this.state.isOrtho ? 'Düz (Ortografik)' : '3B Perspektif';
    this.orthoBtn.classList.toggle('active', this.state.orthoLocked);

    this.soundBtn.textContent = this.state.muted ? 'Ses Kapalı' : 'Ses Açık';
    this.soundBtn.classList.toggle('active', !this.state.muted);
  }

  _renderDock() {
    this.addBtn.classList.toggle('active', this.state.mode === 'add');
    this.deleteBtn.classList.toggle('active', this.state.mode === 'delete');

    for (const [hex, sw] of this.colorSwatches.entries()) {
      sw.classList.toggle('active', hex === this.state.color);
    }

    this.undoBtn.disabled = !this.state.canUndo;
    this.redoBtn.disabled = !this.state.canRedo;
    this.clearBtn.disabled = this.state.count === 0;
  }

  _renderDrawerVisibility() {
    this.drawer.classList.toggle('collapsed', !this.state.drawerOpen);
    this.drawerToggleBtn.classList.toggle('active', this.state.drawerOpen);
  }

  _renderGuessAndCountButtons() {
    const guessLabel = this.state.guessMode ? 'Tahmin Modu: Açık' : 'Tahmin Modu: Kapalı';
    for (const btn of [this.guessBtnDrawer, this.guessBtnModal]) {
      btn.textContent = guessLabel;
      btn.classList.toggle('active', this.state.guessMode);
    }

    for (const btn of [this.countsBtnDrawer, this.countsBtnModal]) {
      btn.classList.toggle('active', this.state.showCounts);
    }
  }

  _renderModal() {
    this.modalBackdrop.classList.toggle('hidden', !this.state.modalOpen);
    if (this.state.modalOpen) {
      this._renderGridInto(this.modalGrid, true);
    }
  }

  _renderProjections() {
    if (!this.state.projections) return;
    this._renderGridInto(this.drawerGrid, false);
    if (this.state.modalOpen) {
      this._renderGridInto(this.modalGrid, true);
    }
  }

  _renderGridInto(container, isModal) {
    if (!this.state.projections) return;
    container.innerHTML = '';

    for (const view of VIEWS) {
      const proj = this.state.projections[view.id];
      const isVeiled = this.state.guessMode && !this.state.revealedViews.has(view.id);

      const card = el('div', 'view-card');
      if (this.state.activeView === view.id && !isVeiled) {
        card.classList.add('active');
      }

      const head = el('div', 'view-card-head');
      const badge = el('span', 'view-badge', view.label);
      badge.style.backgroundColor = view.badgeColor;
      head.appendChild(badge);

      const countPill = el(
        'span',
        'view-count-pill',
        isVeiled ? '? Kare' : `${proj.visibleCount} Kare`
      );
      head.appendChild(countPill);
      card.appendChild(head);

      const wrapper = el('div', 'proj-wrapper');
      wrapper.appendChild(el('div', 'proj-axis-top', proj.axisLabels.top));

      const midRow = el('div', 'proj-mid-row');
      midRow.appendChild(el('div', 'proj-axis-side', proj.axisLabels.left));

      const grid = el('div', 'proj-grid');
      for (let r = 0; r < proj.rows; r++) {
        for (let c = 0; c < proj.cols; c++) {
          const cellData = proj.cells[r][c];
          const cell = el('div', 'proj-cell');
          if (cellData) {
            cell.classList.add('filled');
            cell.style.backgroundColor = cellData.color;
            if (this.state.showCounts) {
              cell.textContent = String(cellData.count);
            } else if (cellData.pips) {
              cell.classList.add('has-pips');
              cell.dataset.pips = String(cellData.pips);
              for (let p = 0; p < cellData.pips; p++) {
                cell.appendChild(el('span', 'proj-pip'));
              }
            }
          }
          grid.appendChild(cell);
        }
      }
      midRow.appendChild(grid);
      midRow.appendChild(el('div', 'proj-axis-side', proj.axisLabels.right));

      wrapper.appendChild(midRow);
      wrapper.appendChild(el('div', 'proj-axis-bottom', proj.axisLabels.bottom));

      if (isVeiled) {
        const veil = el('div', 'guess-veil');
        veil.appendChild(el('div', 'guess-veil-q', '?'));
        veil.appendChild(el('div', 'guess-veil-text', 'Tahmin Et! Dokun ve Gör'));
        wrapper.appendChild(veil);
      }

      card.appendChild(wrapper);

      card.addEventListener('click', () => {
        if (isVeiled) {
          this.state.revealedViews.add(view.id);
          this.handlers.onRevealView?.(view.id);
          this._renderProjections();
        } else {
          if (isModal) {
            this.state.modalOpen = false;
            this._renderModal();
          }
          this.handlers.onSelectView(view.id);
        }
      });

      container.appendChild(card);
    }
  }
}
