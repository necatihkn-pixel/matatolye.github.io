// Öneri / istek / hata bildirimi iş mantığı servisi
import { auth } from "../core/firebase.client.js";
import { getSession, hasAdminAccess, refreshClaims } from "../core/session.store.js";
import { feedbackRepository } from "../repositories/feedback.repository.js";

export const feedbackService = {
  feedbackSend: async (uid, kind, message) => {
    const session = getSession();
    await feedbackRepository.create(uid, auth.currentUser.email, kind, message);
    session.feedback.invalidate();
  },

  feedbackList: async (uid, admin = false, force = false) => {
    const load = () => feedbackRepository.listFromServer(uid, admin);
    const session = getSession();
    if (admin && auth?.currentUser?.uid === uid && !session.claimsLoaded) {
      await refreshClaims(false).catch(() => {});
    }
    const authorized = () =>
      getSession() === session &&
      session.uid === uid &&
      auth?.currentUser?.uid === uid &&
      hasAdminAccess(auth.currentUser, session);
    // Öğretmenlerin kendi mesajları her zaman sunucudan; yönetici önbelleği sadece RAM ve aynı yetkili oturumda.
    if (!admin || !authorized()) return load();
    const rows = await session.feedback.read(load, force);
    if (!authorized()) throw new Error("Oturum değişti.");
    return rows.map((r) => ({ ...r }));
  },

  feedbackStatus: async (id, status) => {
    const session = getSession();
    await feedbackRepository.updateStatus(id, status);
    session.feedback.invalidate();
  },

  feedbackDelete: async (id) => {
    const session = getSession();
    await feedbackRepository.remove(id);
    session.feedback.invalidate();
  }
};
