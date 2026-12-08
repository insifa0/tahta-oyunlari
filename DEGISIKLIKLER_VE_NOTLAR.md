# Yapılan Değişiklikler ve Hata/Ders Notları

Tarih: 8 Aralık 2026  
İstek Sahibi: Öğretmen (`@ciftci_selma_`)

---

## 1. Yapılan Değişiklikler

### A. Birim Küpler 3B (`apps/kup-gorunumleri`)
- **Kontrol Paneli Sol Kenara Alındı:** Görselde alt ortada yer alan ve 3B sahnenin alt kısmını kapatan kontrol barı (`+ Ekle`, `Sil`, renk paleti, `Geri Al`, `İleri Al`, `Temizle`), ekranın **sol kenarına** dikey kompakt bir panel (`.side-dock-wrap` / `.side-dock`) olarak taşındı (`src/ui.js`, `src/styles.css`).
- **İpucu Çubuğu Küçültüldü:** `"Dokun: Küp koy • Sürükle: Çevir"` ipucu çubuğu sahneyi kapatmayacak şekilde sol alt köşeye küçük, kapatılabilir rozet olarak yerleştirildi.
- **6 Yüzeyi Farklı Renk ve Zar Desenli Küp Eklendi:**
  - `src/constants.js` içine `DICE_COLOR_ID = 'dice'` ve Three.js `BoxGeometry` yüz sırasına göre (`+x`, `-x`, `+y`, `-y`, `+z`, `-z`) 6 farklı renk ve 1–6 noktalı `DICE_FACES` tanımlandı.
  - `src/scene.js` içine `createDiceFaceTexture(colorHex, pips)` eklendi; zar küpü seçildiğinde her yüzeye ayrı renk ve zar noktası dokusu uygulandı.
  - `src/projections.js` ve `src/ui.js` güncellendi: Zar küpü kullanıldığında 6 Yön Görünümü panelindeki 2B projeksiyonlarda da ilgili yöne bakan yüzün rengi ve zar noktaları (`.proj-cell.has-pips`) gösteriliyor.
  - `scripts/test-projections.mjs` içine 6 yüzlü zar küpü projeksiyon testi eklendi.

### B. Şekil Döndürme Atölyesi (`apps/sekil-dondurme`)
- **3 Sütunlu & Tek Ekrana Sığan Yerleşim:** `src/styles.css` ve `src/main.js` güncellenerek sahne altındaki kontroller sol kenar paneline (`.left-panel`), renk/desen/görsel kontrolleri sağ kenar paneline (`.side-panel`) alındı. Üst adım şeridi (`.storyboard-card`) ve sahne boyutu `100vh` içine taşmadan sığacak şekilde sıkıştırıldı.
- **Ayna (Yansıma) Özelliği Eklendi:**
  - `src/rotation.js` içine `flipGridHorizontal` ve `flipGridVertical` fonksiyonları eklendi.
  - Sol panele **`⇄ Yatay Ayna`** ve **`⇅ Dikey Ayna`** butonları eklendi; hem **3×3 Desen** hem **Görsel** modunda, ayrıca üstteki adım önizlemelerinde anlık yansıtma çalışıyor. `Adımları Sıfırla` ayna durumunu da sıfırlıyor.
  - `scripts/test-rotation.mjs` içine yatay ve dikey ayna birim testleri eklendi.

### C. Küp Açılımı 3B (`apps/kup-acilimi`) ve Kağıt Katlama (`apps/kagit-katlama`)
- **Küp Açılımı 3B:** Alt ortadaki geniş kontrol barı (`.bottom-dock`) ekranın **sol kenarına** dikey panel olarak taşındı; sağ üstteki tahmin kartı (`.face-card`) daha kompakt hale getirildi (`src/styles.css`, `src/main.js`).
- **Tek Seferde 1 Kenar Katlama (Adım Adım Varsayılan Mod):** `src/scene.js` ve `src/main.js` içinde varsayılan katlama modu `sequential = true` (`Mod: Tek Tek (1 Kenar)`) olarak ayarlandı; butonlar `◀ 1 Kenar Aç` ve `1 Kenar Katla ▶` olarak netleştirildi, yüzde rozetine `(X/5 Kenar)` bilgisi eklendi ve animasyon süresi tek tek izlenebilecek şekilde akıcılaştırıldı.
- **Kağıt Katlama:** Sahne üstündeki araç sekmeleri (`Tut & Katla`, `Makas`), `Kağıdı Aç` butonları ve `Önceki Adım Önizlemesi` ekranın **sol paneline** (`.left-panel`) alındı; tüm uygulama `100vh` tek ekrana sığdırıldı (`src/main.js`, `src/styles.css`).

### D. Instagram ve Özel Ders Görünürlüğü (`@ciftci_selma_`)
- **Ana Sayfa (`src/home.js`, `src/home.css`):** Üst menüye şık Instagram rozeti, Hero banner içine sağ tarafa belirgin **`@ciftci_selma_ — Özel Ders & İletişim`** kartı (`.teacher-promo-card`) ve sayfa altına sade iletişim footer'ı (`.portal-footer`) eklendi.
- **Alt Uygulamalar:** Sağ alt köşedeki küçük rozet yerine, Instagram kamera SVG ikonlu, **`@ciftci_selma_`** ve **`Özel Ders & İletişim`** yazılı, rahat okunan iki satırlı zarif kenar kartı (`.insta-badge`) uygulandı.

### E. 3A Ada Lobisi & ZEP Zekâ Oyunları Ana Sayfa Yenilemesi
- **Arka Plan & Görsel Kimlik:** `public/images/island-bg.jpg` tropik ada sahnesi eklendi (`src/home.css`).
- **Ahşap Oyun HUD & Parşömen Hero:** Üst menü ahşap oyun barına (`.wood-hud-bar`), orta alan ise pusulalı parşömen tabelaya (`ZEP Zekâ Oyunları` + `Hemen Oyna ▶` + `Selma Öğretmen ile Özel Ders • @ciftci_selma_`) dönüştürüldü (`src/home.js`, `src/home.css`).
- **Taş Tablet Oyun Kartları:** 4 uygulama kartı taş tablet (`.stone-card`) ve renkli 3D `Oyna ▶` butonları ile yenilendi.
- **Alt Uygulamalara Tema Uyumu & Bilgisayar Ekranı Sığdırma İyileştirmeleri:**
  - Tüm 4 uygulamanın arka planına yumuşatılmış ada atmosferi, panellerine sıcak kumtaşı/parşömen gradyanı (`#FDF6E4` → `#F4E4C4`) ve üst barlarına 520px kesintisiz ahşap HUD dokusu uygulandı.
  - `sekil-dondurme` sol panelindeki döndürme & ayna butonları 2 sütunlu grid (`1fr 1fr`) yapılarak `Dikey Ayna` butonunun kesilmesi ve dikey scrollbar çıkması engellendi; `.rotate-arena` `50vh`ye büyütüldü.
  - `sekil-dondurme` ve `kagit-katlama` içinde `.insta-badge` `position: fixed` yerine `.side-panel` en altına akış içi (`margin-top: auto`) taşındı; `kagit-katlama` `.prev-canvas` `66px × 66px` yapılarak panel taşması giderildi.
  - `kup-acilimi` içinde `.top-bar` akışa alınarak `.stage-area` eklendi, böylece `.top-bar` 2 satıra sardığında `.face-card` ve `.trap-banner` ile çakışma ihtimali ortadan kaldırıldı ve `@media (max-width: 960px)` kuralı eklendi.

### F. Projeye Özel Antigravity Skilleri (`.agents/skills/`)
- `.agents/skills/tahta-oyunlari-tasarim/SKILL.md`: Akıllı tahta yerleşimi, `100vh` sığdırma, Toybox tema ve `@ciftci_selma_` iletişim kartı standartları tanımlandı.
- `.agents/skills/tahta-oyunlari-gelistirme/SKILL.md`: Proje mimarisi, PowerShell kuralları, Three.js dikkat noktaları ve test/build doğrulama akışı belgelendi.

---

## 2. Yapılan Hatalar ve Gelecek İçin Ders Notları

1. **Windows PowerShell'de `rg` (ripgrep) Kullanma Hatası:**
   - *Hata:* Arama yaparken `rg` komutu çalıştırıldı ancak ortamda `rg` kurulu olmadığı için komut hata verdi.
   - *Çözüm / Kural:* Windows PowerShell ortamında dosya içi arama için doğrudan `Select-String` kullan.
2. **Çok Satırlı `import` Bloğunu Tahmin Ederek `edit_file` Çağırma Hatası:**
   - *Hata:* `apps/kup-gorunumleri/src/projections.js` dosyasının en üstündeki `import` satırının tek satır olduğu varsayılarak `edit_file` çağrıldı ve `target content not found` hatası alındı.
   - *Çözüm / Kural:* Bir dosyanın üst kısmını veya düzenlenecek bloğu görmeden varsayım yapma; önce `read_file` ile tam metni oku, sonra `edit_file` uygula.
3. **Three.js `BoxGeometry` Yüz Sırası & `ghostMesh` Uyumu:**
   - *Dikkat Edilen Nokta:* Three.js'de `BoxGeometry` 6 materyal dizisini `[+x, -x, +y, -y, +z, -z]` sırasıyla bekler; `DICE_FACES` dizisi bu sıraya göre kuruldu ve `ghostMesh` tek materyal kullandığı için `'dice'` stringini `new THREE.Color('dice')` içine göndermemek adına fallback hex renk (`#f59e0b`) kullanıldı.
4. **Tek Ekrana Sığdırma (`100vh`) ve Mobil Uyum:**
   - *Dikkat Edilen Nokta:* Masaüstü ve akıllı tahtada `height: 100vh; overflow: hidden;` tüm bileşenleri tek ekrana sığdırır ancak dar/mobil ekranlarda taşmaya yol açabilir. Bu nedenle `@media (max-width: 960px)` kuralında `height: auto; min-height: 100vh; overflow-y: auto;` geri dönüşü eklendi.
5. **Aynı Değişken Adını (`footer`) İki Kez Tanımlama Hatası (`src/home.js`):**
   - *Hata:* `src/home.js` içinde satır 210'da zaten `const footer` tanımlıyken, dosya sonunda ikinci kez `const footer` eklendiği için `vite build` sırasında `Identifier "footer" has already been declared` hatası alındı.
   - *Çözüm / Kural:* Bir dosyaya yeni DOM elemanı eklemeden önce o isimde mevcut bir tanım olup olmadığını `Select-String` ile kontrol et; mevcut `footer` öğesini güncelle.

---

## 3. Doğrulama Sonuçları
- `npm test`: Tüm birim testleri (`test:projections`, `test:nets`, `test:rotation`, `test:paper`) başarıyla geçti.
- `npm run build`: `vite build` hatasız tamamlandı (`dist/` üretildi).
