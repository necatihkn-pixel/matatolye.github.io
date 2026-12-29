# MatAtölye

Matematik öğretmenleri için ücretsiz çalışma alanı: PDF'ten soru kesme, kişisel soru bankası, A4 test oluşturucu (A/B kitapçık, cevap anahtarı, PDF), dijital ödevler ve sınıf içi oyunlar.

## Klasör Yapısı

```text
├── frontend/              # Arayüz katmanı (HTML, CSS, istemci modülleri, görseller)
│   ├── index.html         # Ana giriş sayfası (Vite root)
│   ├── styles/            # Tüm CSS stil dosyaları
│   ├── js/                # Sayfa, araç, oyun ve PDF/KaTeX istemci modülleri
│   ├── assets/            # Logolar, ikonlar ve yerel fontlar
│   └── gorseller/         # Arayüz görselleri
├── backend/               # Bulut servis & yapılandırma katmanı
│   ├── fb.js              # Firebase Auth & Firestore erişim katmanı
│   ├── firebase-config.js # Ortam değişkeni (.env) tabanlı Firebase yapılandırması
│   ├── config.js          # Uygulama ve yönetici ayarları
│   └── rtc-config.js      # WebRTC STUN/TURN ve canlı oda ayarları
├── database/              # Veritabanı kuralları, indeksler ve merkezi soru deposu
│   ├── firestore.rules    # Cloud Firestore güvenlik kuralları
│   ├── firestore.indexes.json
│   └── soru-deposu/       # Statik merkezi soru paketleri (katalog.json + WebP/çözümler)
├── docs/                  # Kurulum ve geliştirme dokümanları
├── scripts/               # Sözdizimi kontrolü ve soru paketi araçları
└── tests/                 # Güvenlik ve regresyon testleri
```

## Geliştirme

```bash
npm install
cp .env.example .env.local   # Firebase proje bilgilerinizi girin
npm run dev                  # Yerel geliştirme sunucusu
npm run check                # Tüm JS/MJS dosyalarında sözdizimi kontrolü
npm run build                # GitHub Pages için statik dist/ derlemesi
```

Kurulum ve GitHub Pages dağıtım adımları için [docs/firebase-kurulum.md](docs/firebase-kurulum.md) dosyasına bakın.
