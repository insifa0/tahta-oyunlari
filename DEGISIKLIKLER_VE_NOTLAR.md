# Yapılan Değişiklikler ve Hata/Ders Notları

Tarih: 8 Aralık 2026  
İstek Sahibi: Öğretmen (`@ciftci_selma`)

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
- **Kağıt Katlama:** Sahne üstündeki araç sekmeleri (`Tut & Katla`, `Makas`), `Kağıdı Aç` butonları ve `Önceki Adım Önizlemesi` ekranın **sol paneline** (`.left-panel`) alındı; tüm uygulama `100vh` tek ekrana sığdırıldı (`src/main.js`, `src/styles.css`).

### D. Instagram Rozeti (`@ciftci_selma`)
- Ana sayfa (`src/home.js`, `src/home.css`) üst menüsüne ve sağ alt köşesine, ayrıca tüm 4 alt uygulamanın sağ alt köşesine ekranı kapatmayan şık bir **`@ciftci_selma`** Instagram rozeti eklendi.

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

---

## 3. Doğrulama Sonuçları
- `npm test`: Tüm birim testleri (`test:projections`, `test:nets`, `test:rotation`, `test:paper`) başarıyla geçti.
- `npm run build`: `vite build` hatasız tamamlandı (`dist/` üretildi).
