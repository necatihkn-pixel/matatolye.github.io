// Oturum bazlı RAM önbelleği ve Custom Claims + geçiş e-postası yönetici yetki durumu
import { onAuthStateChanged } from "firebase/auth";
import { memo, shortCache } from "../../frontend/js/perf.js";
import { ADMIN_EMAIL } from "../config/app.config.js";
import { auth } from "./firebase.client.js";

function createSessionCache(uid) {
  return {
    uid,
    isAdminClaim: false,
    claimsLoaded: false,
    qs: null,
    tests: null,
    comps: null,
    classes: null,
    mistakes: null,
    fetching: memo({ maxEntries: 0 }),
    img: memo({ maxEntries: 80, maxWeight: 16000000, weight: (s) => s.length }),
    scores: memo({ maxEntries: 1000 }),
    feedback: shortCache(),
    users: shortCache(),
    tok: null
  };
}

let currentSession = createSessionCache(null);

export const getSession = () => currentSession;

export function resetSession(uid) {
  currentSession = createSessionCache(uid);
  return currentSession;
}

export function ensureSession(uid) {
  if (currentSession.uid !== uid) resetSession(uid);
  return currentSession;
}

export const isFallbackAdminEmail = (u) =>
  !!ADMIN_EMAIL && !!u?.email && u.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();

export const hasAdminAccess = (u = auth?.currentUser, session = currentSession) =>
  !!u && u.emailVerified && session.uid === u.uid && (session.isAdminClaim || isFallbackAdminEmail(u));

export async function refreshClaims(force = false) {
  const u = auth?.currentUser;
  if (!u || u.isAnonymous) return false;
  const session = currentSession;
  const res = await u.getIdTokenResult(force);
  if (currentSession !== session || session.uid !== u.uid) return false;
  session.isAdminClaim = res.claims?.admin === true || res.claims?.role === "admin";
  session.claimsLoaded = true;
  return session.isAdminClaim;
}

export async function prepToken() {
  const session = currentSession;
  try {
    session.tok = await auth?.currentUser?.getIdToken();
  } catch {}
}

if (auth) {
  onAuthStateChanged(auth, (u) => {
    if ((u?.uid || null) !== currentSession.uid) resetSession(u?.uid || null);
    if (u && !u.isAnonymous) refreshClaims(false).catch(() => {});
  });
}
