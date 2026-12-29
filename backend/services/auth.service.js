// Kimlik doğrulama, oturum takibi ve Custom Claims senkronizasyon servisi
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";
import { isFirebaseConfigured, missingFirebaseKeys } from "../config/firebase.config.js";
import { auth } from "../core/firebase.client.js";
import { getSession, hasAdminAccess, prepToken, refreshClaims } from "../core/session.store.js";

export const authService = {
  isConfigured: isFirebaseConfigured,
  missingConfigKeys: missingFirebaseKeys,

  onAuth: (cb) => (auth ? onAuthStateChanged(auth, cb) : (queueMicrotask(() => cb(null)), () => {})),

  user: () => auth?.currentUser || null,

  isAdmin: () => hasAdminAccess(),

  signUp: (email, pw) => createUserWithEmailAndPassword(auth, email, pw),

  signIn: (email, pw) => signInWithEmailAndPassword(auth, email, pw),

  signOut: () => (auth ? signOut(auth) : Promise.resolve()),

  anon: () => signInAnonymously(auth),

  sendVerify: () => sendEmailVerification(auth.currentUser),

  reloadUser: async () => {
    await reload(auth.currentUser);
    await auth.currentUser.getIdToken(true);
    await refreshClaims(true);
    return auth.currentUser;
  },

  // Doğrulama veya Custom Claims başka sekmede/cihazda güncellendiyse kimlik anahtarını tazele.
  syncToken: async () => {
    const u = auth?.currentUser;
    if (!u || !u.emailVerified) return;
    const r = await u.getIdTokenResult();
    if (!r.claims.email_verified) {
      await u.getIdToken(true);
      await refreshClaims(true);
      return;
    }
    const session = getSession();
    if (session.uid === u.uid) {
      session.isAdminClaim = r.claims?.admin === true || r.claims?.role === "admin";
      session.claimsLoaded = true;
    }
  },

  resetPw: (email) => sendPasswordResetEmail(auth, email),

  prepToken
};
