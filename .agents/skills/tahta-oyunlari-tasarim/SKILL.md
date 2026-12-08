---
name: tahta-oyunlari-tasarim
description: >-
  Tahta Oyunları akıllı tahta portalı ve alt uygulamaları için arayüz, yerleşim,
  sığdırma ve öğretmen (@ciftci_selma_) iletişim rozeti tasarım kuralları.
  Yeni bir uygulama eklerken veya mevcut uygulamaların UI/CSS düzenini güncellerken kullanın.
---

# Tahta Oyunları Arayüz & Akıllı Tahta Tasarım Rehberi

Bu proje sınıf içi akıllı tahta, tablet ve özel ders kullanımı için tasarlanmıştır. Öğretmenin ve öğrencilerin ekranın ortasındaki 3B/2B çalışma alanını kesintisiz görebilmesi birincil önceliktir.

## 1. Yerleşim ve Ekrana Sığdırma Kuralları
- **Orta Sahneyi Açık Bırak:** Araç çubuklarını, renk paletlerini, döndürme/katlama butonlarını ekranın **alt ortasına veya merkezine koyma**. Bunun yerine **sol kenar** (`.side-dock`, `.left-panel`) ve **sağ kenar** (`.side-panel`, `.views-drawer`) panellerini kullan.
- **Tek Ekrana Sığdır (`100vh`):** Masaüstü ve akıllı tahta çözünürlüklerinde tüm bileşenler kaydırma çubuğu (scroll) olmadan tek ekrana sığmalıdır (`height: 100vh; overflow: hidden;`).
- **Mobil Geri Dönüşü:** Dar ekranlarda taşmayı önlemek için `@media (max-width: 960px)` altında `height: auto; min-height: 100vh; overflow-y: auto;` ve tek sütunlu grid (`grid-template-columns: 1fr`) uygula.
- **Toybox Tema Dili:**
  - Arka plan: Krem-şeftali-kayısı gradyan (`#FFF8E7` → `#FFEBD0` → `#FFE4B5`) + noktalı ızgara.
  - Kenarlık ve gölge: Koyu kakao (`#2D1B0E`, `2.5px–3px solid`) ve alt kalın gölge (`box-shadow: 0 4px 0 #D9B382`).

## 2. Öğretmen & Özel Ders Markalaması (`@ciftci_selma_`)
- **Ana Sayfa (`src/home.js`, `src/home.css`):**
  - Tropik ada arka planı (`/images/island-bg.jpg`), ahşap HUD bar (`.wood-hud-bar`), kaşif karakterler (`explorer-boy.png`, `explorer-girl.png`), parşömen hero (`.parchment-sign`), taş tablet kartları (`.stone-card`), `.teacher-pill-bar` (`@ciftci_selma_` + `Özel Ders & İletişim`) ve `.portal-footer` yer almalıdır.
- **Alt Uygulamalar (`apps/*/src/`):**
  - Masaüstü bilgisayar (1366×768+) ekranlarında tüm bileşenler kaydırma çubuğu olmadan ve buton kesilmeden tek ekrana sığmalıdır.
  - `.insta-badge` kartı sağ/sol panel içinde akış içi (`margin-top: auto`) veya sahneyi/paneli kapatmayan köşede konumlandırılmalıdır (`position: fixed` ile `.side-panel` üzerine binmemelidir).
    - Instagram kamera SVG ikonu (`.insta-icon`)
    - Üst satır: `@ciftci_selma_` (`.insta-handle`)
    - Alt satır: `Özel Ders & İletişim` (`.insta-sub`)
    - Bağlantı: `https://www.instagram.com/ciftci_selma_/` (`target="_blank" rel="noopener noreferrer"`).
