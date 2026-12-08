---
name: tahta-oyunlari-gelistirme
description: >-
  Tahta Oyunları projesinin mimarisi, uygulama yapısı, test komutları,
  Windows PowerShell çalışma kuralları ve değişiklik günlüğü standartları.
---

# Tahta Oyunları Geliştirme & Doğrulama Rehberi

## 1. Proje Yapısı
- **Ana Portal:** `index.html`, `src/home.js`, `src/home.css`, `src/icons.js`, `src/shared/sound.js`
- **Alt Uygulamalar (`apps/`):**
  - `apps/kup-gorunumleri`: Birim Küpler 3B (tek renkli küpler + 6 yüzeyi farklı renk/zar desenli `dice` küpü, 6 yön 2B projeksiyon).
  - `apps/kup-acilimi`: Küp Açılımı 3B (varsayılan `sequential: true` ile her seferinde 1 kenar katlama, 11 geçerli + 2 tuzak açılım).
  - `apps/sekil-dondurme`: Şekil Döndürme Atölyesi (çok adımlı döndürme + yatay/dikey ayna yansıtma).
  - `apps/kagit-katlama`: Kağıt Katlama ve Kesme (sürükle-katla ve çok katmanlı kesik simetrisi).

## 2. Çalışma ve Düzenleme Kuralları
- **Windows PowerShell:** Dosya içi arama için `rg` yerine `Select-String` kullan; komut zincirlemede `&&` yerine `;` kullan.
- **Önce Oku, Sonra Düzenle:** `edit_file` çağırmadan önce hedef satırları `read_file` ile oku; çok satırlı `import` veya blokları ezberden tahmin etme.
- **Three.js Dikkat Noktaları:**
  - `BoxGeometry` materyal dizisi sırası: `[+x, -x, +y, -y, +z, -z]` (Sağ, Sol, Üst, Alt, Ön, Arka).
  - Özel çok yüzlü materyal ID'leri (`'dice'` gibi) tek materyalli `ghostMesh.material.color.set(...)` çağrısına doğrudan gönderilmemeli; geçerli bir hex fallback kullanılmalıdır.

## 3. Zorunlu Doğrulama ve Dokümantasyon
Her özellik veya arayüz değişikliğinden sonra sırayla çalıştır:
1. `npm test` (`test:projections`, `test:nets`, `test:rotation`, `test:paper`)
2. `npm run build` (`vite build` ile tüm uygulamaların hatasız paketlendiğini doğrula)
3. Yapılan değişiklikleri ve varsa karşılaşılan hataları/çözümleri kök dizindeki `DEGISIKLIKLER_VE_NOTLAR.md` dosyasına ekle.
