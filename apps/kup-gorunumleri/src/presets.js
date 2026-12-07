export const PRESETS = [
  {
    id: 'meb_ornek',
    name: 'MEB Örneği',
    cubes: [
      // Ön sol ve ön orta 2 katlı, ön sağ 1 katlı, arka sol ve arka orta 2 katlı
      { x: -1, y: 0, z: 1, color: '#00d4ff' },
      { x: -1, y: 1, z: 1, color: '#00d4ff' },
      { x: 0, y: 0, z: 1, color: '#00d4ff' },
      { x: 0, y: 1, z: 1, color: '#00d4ff' },
      { x: 1, y: 0, z: 1, color: '#00d4ff' },
      { x: -1, y: 0, z: 0, color: '#00d4ff' },
      { x: -1, y: 1, z: 0, color: '#00d4ff' },
      { x: 0, y: 0, z: 0, color: '#00d4ff' },
      { x: 0, y: 1, z: 0, color: '#00d4ff' },
      { x: -1, y: 0, z: -1, color: '#00d4ff' },
    ],
  },
  {
    id: 'kopru',
    name: 'Köprü',
    cubes: [
      // Sol ayak (farklı yükseklik ve çıkıntı ile Üst ve Alt farklı görünür)
      { x: -2, y: 0, z: 0, color: '#fb923c' },
      { x: -2, y: 1, z: 0, color: '#fb923c' },
      { x: -2, y: 2, z: 0, color: '#facc15' },
      // Sağ ayak
      { x: 2, y: 0, z: 0, color: '#fb923c' },
      { x: 2, y: 1, z: 0, color: '#fb923c' },
      { x: 2, y: 2, z: 0, color: '#facc15' },
      // Üst köprü kirişi (zemine değmez — alttan bakınca boşluk/farklı renk görünür)
      { x: -1, y: 2, z: 0, color: '#00d4ff' },
      { x: 0, y: 2, z: 0, color: '#00d4ff' },
      { x: 1, y: 2, z: 0, color: '#00d4ff' },
      // Üstte renkli süs çıkıntısı (üstten sarı/pembe, alttan turkuaz görünür)
      { x: 0, y: 3, z: 0, color: '#f472b6' },
      { x: 0, y: 2, z: 1, color: '#4ade80' },
    ],
  },
  {
    id: 'merdiven',
    name: 'Merdiven',
    cubes: [
      // 1. Basamak
      { x: -1, y: 0, z: 1, color: '#00d4ff' },
      { x: 0, y: 0, z: 1, color: '#00d4ff' },
      { x: 1, y: 0, z: 1, color: '#00d4ff' },
      // 2. Basamak
      { x: -1, y: 0, z: 0, color: '#4ade80' },
      { x: 0, y: 0, z: 0, color: '#4ade80' },
      { x: 1, y: 0, z: 0, color: '#4ade80' },
      { x: -1, y: 1, z: 0, color: '#4ade80' },
      { x: 0, y: 1, z: 0, color: '#4ade80' },
      { x: 1, y: 1, z: 0, color: '#4ade80' },
      // 3. Basamak
      { x: -1, y: 0, z: -1, color: '#facc15' },
      { x: 0, y: 0, z: -1, color: '#facc15' },
      { x: 1, y: 0, z: -1, color: '#facc15' },
      { x: -1, y: 1, z: -1, color: '#facc15' },
      { x: 0, y: 1, z: -1, color: '#facc15' },
      { x: 1, y: 1, z: -1, color: '#facc15' },
      { x: -1, y: 2, z: -1, color: '#ff5c6c' },
      { x: 0, y: 2, z: -1, color: '#ff5c6c' },
      { x: 1, y: 2, z: -1, color: '#ff5c6c' },
    ],
  },
  {
    id: 'l_kule',
    name: 'L Kulesi',
    cubes: [
      { x: -1, y: 0, z: 1, color: '#a78bfa' },
      { x: -1, y: 1, z: 1, color: '#a78bfa' },
      { x: -1, y: 2, z: 1, color: '#f472b6' },
      { x: -1, y: 3, z: 1, color: '#facc15' },
      { x: 0, y: 0, z: 1, color: '#00d4ff' },
      { x: 1, y: 0, z: 1, color: '#00d4ff' },
      { x: 1, y: 0, z: 0, color: '#4ade80' },
      { x: 1, y: 1, z: 0, color: '#4ade80' },
    ],
  },
  {
    id: 'koltuk',
    name: 'Koltuk',
    cubes: [
      // Sırtlık
      { x: -1, y: 0, z: -1, color: '#ff5c6c' },
      { x: 0, y: 0, z: -1, color: '#ff5c6c' },
      { x: 1, y: 0, z: -1, color: '#ff5c6c' },
      { x: -1, y: 1, z: -1, color: '#ff5c6c' },
      { x: 0, y: 1, z: -1, color: '#ff5c6c' },
      { x: 1, y: 1, z: -1, color: '#ff5c6c' },
      { x: -1, y: 2, z: -1, color: '#facc15' },
      { x: 0, y: 2, z: -1, color: '#facc15' },
      { x: 1, y: 2, z: -1, color: '#facc15' },
      // Oturma kısmı
      { x: -1, y: 0, z: 0, color: '#00d4ff' },
      { x: 0, y: 0, z: 0, color: '#00d4ff' },
      { x: 1, y: 0, z: 0, color: '#00d4ff' },
      { x: -1, y: 0, z: 1, color: '#00d4ff' },
      { x: 0, y: 0, z: 1, color: '#00d4ff' },
      { x: 1, y: 0, z: 1, color: '#00d4ff' },
      // Kolçaklar
      { x: -1, y: 1, z: 0, color: '#4ade80' },
      { x: 1, y: 1, z: 0, color: '#4ade80' },
    ],
  },
  {
    id: 'bos',
    name: 'Boş Yüzey',
    cubes: [],
  },
];
