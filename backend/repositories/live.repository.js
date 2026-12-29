// Canlı yarışma veri erişim katmanı: live/{code} ve alt koleksiyonları (q, key, priv, p)
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch
} from "firebase/firestore";
import { db } from "../core/firebase.client.js";

export const liveRepository = {
  exists: async (code) => (await getDoc(doc(db, "live", code))).exists(),

  createRoot: (code, live) => setDoc(doc(db, "live", code), { ...live, createdAt: serverTimestamp() }),

  setAnswerKey: (code, key) => setDoc(doc(db, "live", code, "key", "ans"), key),

  setQuestionBatch: (code, chunk) => {
    const batch = writeBatch(db);
    chunk.forEach((q) => batch.set(doc(db, "live", code, "q", q.k), q));
    return batch.commit();
  },

  watchRoot: (code, cb, err) =>
    onSnapshot(
      doc(db, "live", code),
      (snap) => {
        if (!snap.exists()) return cb(null);
        const d = snap.data({ serverTimestamps: "estimate" });
        d.at = d.at?.toMillis?.() || null;
        cb(d);
      },
      err
    ),

  updateRoot: (code, patch, stamp) =>
    updateDoc(doc(db, "live", code), stamp ? { ...patch, at: serverTimestamp() } : patch),

  getQuestion: async (code, key) => (await getDoc(doc(db, "live", code, "q", key))).data(),

  listQuestions: async (code) => (await getDocs(collection(db, "live", code, "q"))).docs.map((d) => d.data()),

  getAnswerKey: async (code) => (await getDoc(doc(db, "live", code, "key", "ans"))).data() || {},

  getBoard: async (code) => (await getDoc(doc(db, "live", code, "key", "board"))).data() || null,

  saveBoard: (code, data) => setDoc(doc(db, "live", code, "key", "board"), data),

  watchPlayers: (code, cb, err) =>
    onSnapshot(
      collection(db, "live", code, "p"),
      (snap) =>
        cb(
          snap.docs.map((d) => ({
            id: d.id,
            ...d.data(),
            beat: typeof d.data().beat === "number" ? d.data().beat : d.data().beat?.toMillis?.() || 0
          })),
          snap.docChanges().map((c) => c.doc.id)
        ),
      err
    ),

  getPlayer: async (code, pid) => {
    const snap = await getDoc(doc(db, "live", code, "p", pid));
    if (!snap.exists()) return null;
    const d = snap.data();
    d.beat = typeof d.beat === "number" ? d.beat : d.beat?.toMillis?.() || 0;
    return d;
  },

  joinPlayer: (code, pid, data) =>
    setDoc(doc(db, "live", code, "p", pid), { ...data, a: {}, h: {}, spin: {}, beat: serverTimestamp() }),

  updatePlayer: (code, pid, patch) => updateDoc(doc(db, "live", code, "p", pid), patch),

  beatPlayer: (code, pid) => updateDoc(doc(db, "live", code, "p", pid), { beat: serverTimestamp() }),

  markPlayerAway: (code, pid) => updateDoc(doc(db, "live", code, "p", pid), { beat: -1 }),

  watchPriv: (code, pid, cb) =>
    onSnapshot(
      doc(db, "live", code, "priv", pid),
      (snap) => cb(snap.exists() ? snap.data() : {}),
      () => cb({})
    ),

  setPriv: (code, pid, data) => setDoc(doc(db, "live", code, "priv", pid), data, { merge: true }),

  deleteSubcollectionAll: async (code, sub) => {
    const docs = (await getDocs(collection(db, "live", code, sub))).docs;
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  },

  deleteRoot: (code) => deleteDoc(doc(db, "live", code))
};
