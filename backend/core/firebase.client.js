// Firebase SDK istemci başlatma katmanı (App, Auth, Firestore)
import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserSessionPersistence
} from "firebase/auth";
import { getFirestore, initializeFirestore } from "firebase/firestore";
import { firebaseConfig, isFirebaseConfigured } from "../config/firebase.config.js";

export const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;

// E-posta/şifre ve anonim giriş için popup/redirect iframe'i gerekmiyor.
export const auth = app
  ? initializeAuth(app, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence]
    })
  : null;

if (auth) auth.languageCode = "tr";

// MEB/FATİH, vekil sunucu ve önizleme iframe'lerinde WebChannel/FetchStream takılmasını önlemek için XHR long-polling kullan.
let firestoreInstance = null;
if (app) {
  try {
    firestoreInstance = initializeFirestore(app, {
      experimentalForceLongPolling: true,
      useFetchStreams: false
    });
  } catch {
    firestoreInstance = getFirestore(app);
  }
}

export const db = firestoreInstance;
