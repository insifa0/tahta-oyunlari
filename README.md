# Tahta Oyunları

Akıllı tahta, tablet ve bilgisayarlar için etkileşimli 3B etkinlik ve eğitsel oyun portalı. `apps/` klasörüne eklenen her uygulama otomatik olarak ana sayfada listelenir ve derlemeye dahil edilir.

## Yerel Geliştirme

```bash
npm install
npm run dev
```

Üretim paketini oluşturup önizlemek için:

```bash
npm run build
npm run preview
```

Birim Küpler projeksiyon testleri ve tek dosyalık çevrimdışı HTML çıktısı için:

```bash
npm run test:projections
npm run build:standalone:kup
```

## Yeni Uygulama Ekleme

`apps/<uygulama-adi>/` klasörü altında iki temel dosya oluşturmanız yeterlidir:

1. `apps/<uygulama-adi>/index.html` (script yolları `./src/...` biçiminde göreceli olmalıdır)
2. `apps/<uygulama-adi>/app.json`

Örnek `app.json`:

```json
{
  "slug": "yeni-oyun",
  "title": "Yeni Oyun",
  "subtitle": "Kısa alt başlık",
  "description": "Uygulamanın kısa açıklaması.",
  "category": "Matematik",
  "grades": ["İlkokul", "4. Sınıf"],
  "tags": ["2B", "Etkileşimli"],
  "accent": "#38bdf8",
  "accentSecondary": "#2563eb",
  "icon": "math",
  "order": 2
}
```

Desteklenen ikonlar: `cube`, `grid`, `math`, `puzzle`, `spark`.

## Cloudflare ile GitHub Üzerinden Yayınlama

Bu proje `wrangler.jsonc` ve çok sayfalı Vite (`dist/`) yapısıyla Cloudflare Workers & Pages üzerinde doğrudan çalışacak şekilde hazırdır:

1. Projeyi GitHub deposuna gönderin (`git push`).
2. Cloudflare Dashboard → **Workers & Pages** → **+ Create application** → **Connect to Git** seçin.
3. Deponuzu bağlayın ve aşağıdaki ayarları kullanın:
   - **Build command:** `npm run build`
   - **Build output directory** (veya Workers Assets): `dist` (`wrangler.jsonc` zaten `./dist` dizinini kullanır)
   - **Deploy command** (Workers ise): `npx wrangler deploy`
4. Bundan sonra `apps/` altına yeni bir uygulama ekleyip GitHub'a push ettiğinizde Cloudflare siteyi otomatik olarak güncelleyecektir.
