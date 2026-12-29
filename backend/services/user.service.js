// Kullanıcı profili ve yönetici onay iş kuralları servisi
import { auth } from "../core/firebase.client.js";
import { getSession, hasAdminAccess, refreshClaims } from "../core/session.store.js";
import { userRepository } from "../repositories/user.repository.js";

export const userService = {
  getProfile: async (uid) => {
    const session = getSession();
    const load = () => userRepository.findById(uid);
    // Aynı oturumdaki eşzamanlı profil kontrolleri birleşir; onay durumu kalıcı önbellekten okunmaz.
    return session.uid === uid ? session.fetching.read("profile", load) : load();
  },

  createProfile: (uid, data) => userRepository.createTeacherProfile(uid, data),

  updateProfile: (uid, data) => userRepository.updateProfile(uid, data),

  listUsers: async (force = false) => {
    const session = getSession();
    const uid = auth?.currentUser?.uid;
    if (uid && !session.claimsLoaded) await refreshClaims(false).catch(() => {});
    const authorized = () =>
      !!uid &&
      getSession() === session &&
      session.uid === uid &&
      auth?.currentUser?.uid === uid &&
      hasAdminAccess(auth.currentUser, session);
    if (!authorized()) throw new Error("Yönetici oturumu gerekli.");
    const rows = await session.users.read(() => userRepository.findAllFromServer(), force);
    if (!authorized()) throw new Error("Oturum değişti.");
    return rows.map((r) => ({ ...r }));
  },

  setStatus: async (uid, status) => {
    const session = getSession();
    await userRepository.updateStatus(uid, status);
    session.users.invalidate();
  }
};
