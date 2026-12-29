// MatAtölye uygulama genel ayarları
// Asıl yetkilendirme database/firestore.rules dosyasındadır (Custom Claims `admin: true` + geçiş dönemi e-postası).
// Custom Claims atandıktan sonra VITE_ADMIN_EMAIL boş bırakılabilir.
const env = import.meta.env || {};

export const ADMIN_EMAIL = String(env.VITE_ADMIN_EMAIL ?? "necatihkn@gmail.com").trim();
export const SITE_NAME = String(env.VITE_SITE_NAME || "MatAtölye").trim();
