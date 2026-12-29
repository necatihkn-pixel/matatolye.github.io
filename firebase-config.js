// Firebase web yapılandırması — değerler ortam değişkenlerinden (.env.local / GitHub Actions vars) okunur.
const env = import.meta.env || {};

export const firebaseConfig = {
  apiKey: String(env.VITE_FIREBASE_API_KEY || "").trim(),
  authDomain: String(env.VITE_FIREBASE_AUTH_DOMAIN || "").trim(),
  projectId: String(env.VITE_FIREBASE_PROJECT_ID || "").trim(),
  storageBucket: String(env.VITE_FIREBASE_STORAGE_BUCKET || "").trim(),
  messagingSenderId: String(env.VITE_FIREBASE_MESSAGING_SENDER_ID || "").trim(),
  appId: String(env.VITE_FIREBASE_APP_ID || "").trim()
};

const REQUIRED_KEYS = ["apiKey", "authDomain", "projectId", "appId"];
export const missingFirebaseKeys = REQUIRED_KEYS.filter((k) => !firebaseConfig[k]);
export const isFirebaseConfigured = missingFirebaseKeys.length === 0;
