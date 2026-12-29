# MatAtölye — Firebase Kurulum ve GitHub Pages Yayın Kılavuzu

## 1. Yerel Ortam (`.env.local`)

`.env.example` dosyasını `.env.local` olarak kopyalayın ve Firebase Console (**Project Settings → Your apps → Web app**) ekranından aldığınız değerleri girin:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_ADMIN_EMAIL=necatihkn@gmail.com
VITE_SITE_NAME=MatAtölye
```

> `.env.local` dosyası `.gitignore` içinde yer alır, GitHub'a gönderilmez.

## 2. Firebase Auth ve Firestore Kurulumu

1. **Authentication → Sign-in method** bölümünde:
   - **Email/Password** sağlayıcısını etkinleştirin.
   - **Anonymous** (anonim) girişi etkinleştirin (öğrencilerin hesapsız ödev/yarışma katılımı için gereklidir).
2. **Authentication → Settings → Authorized domains** listesine GitHub Pages alan adınızı (`necatihkn-pixel.github.io`) ekleyin.
3. **Firestore Database** oluşturun ve `firestore.rules` dosyasını yayınlayın.

## 3. Yönetici Yetkisi (Custom Claims Geçişi)

İlk kurulumda `necatihkn@gmail.com` adresi doğrulanmış e-posta ile geçici yönetici erişimi sağlar. Kalıcı ve e-postadan bağımsız yetkilendirme için Firebase Admin SDK ile hesabınıza `{ admin: true }` Custom Claim atayın:

```js
// Firebase Admin SDK (tek seferlik yönetim betiği)
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

initializeApp({ credential: applicationDefault() });
const user = await getAuth().getUserByEmail("necatihkn@gmail.com");
await getAuth().setCustomUserClaims(user.uid, { admin: true });
```

Custom Claim atandıktan sonra:
- Hesaptan çıkış yapıp yeniden giriş yapın (kimlik anahtarının yenilenmesi için),
- İsterseniz `.env.local` / GitHub Variables içinde `VITE_ADMIN_EMAIL=` değerini boşaltıp `firestore.rules` içindeki geçiş e-postası satırını kaldırabilirsiniz.

## 4. GitHub Pages Otomatik Yayınlama

1. GitHub deponuzda **Settings → Pages → Build and deployment → Source** seçeneğini **GitHub Actions** yapın.
2. **Settings → Secrets and variables → Actions → Variables** altında şu değişkenleri ekleyin:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_ADMIN_EMAIL` (isteğe bağlı)
3. `main` dalına her push işleminde `.github/workflows/deploy.yml` otomatik olarak `dist/` çıktısını derleyip GitHub Pages'e yayınlar.
