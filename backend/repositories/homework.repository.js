// Dijital ödev veri erişim katmanı: odev/{id} ve alt koleksiyonları
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from "firebase/firestore";
import { db } from "../core/firebase.client.js";

export const homeworkRepository = {
  createDraft: async (uid, meta, count) => {
    const ref = doc(collection(db, "odev"));
    await setDoc(ref, { ...meta, published: false, owner: uid, n: count, createdAt: serverTimestamp() });
    return ref;
  },

  setQuestion: (odevId, index, data) =>
    setDoc(doc(db, "odev", odevId, "sorular", String(index)), data),

  setAnswerKey: (odevId, index, data) =>
    setDoc(doc(db, "odev", odevId, "anahtar", String(index)), data),

  markPublished: (ref) => updateDoc(ref, { published: true }),

  getStartRef: (odevId, uid) => doc(db, "odev", odevId, "starts", uid),

  getDocFromServer: (ref) => getDocFromServer(ref),

  createStartStamp: (ref) => setDoc(ref, { at: serverTimestamp() }),

  setScore: (odevId, uid, score) => setDoc(doc(db, "odev", odevId, "puan", uid), { d: score }),

  getScore: async (odevId, uid) => (await getDocFromServer(doc(db, "odev", odevId, "puan", uid))).data()?.d,

  findById: async (id) => {
    const snap = await getDoc(doc(db, "odev", id));
    return snap.exists() ? { id, ...snap.data() } : null;
  },

  findByIdFromServer: (id) => getDocFromServer(doc(db, "odev", id)),

  listByOwnerFromServer: async (uid) =>
    (await getDocsFromServer(query(collection(db, "odev"), where("owner", "==", uid)))).docs,

  markDeleting: (id) => updateDoc(doc(db, "odev", id), { deleting: true }),

  markDeletedTombstone: (id, uid) => setDoc(doc(db, "odev", id), { owner: uid, deleting: true, deleted: true }),

  fetchSubcollectionPage: (id, bucket, pageSize = 20) =>
    getDocsFromServer(query(collection(db, "odev", id, bucket), limit(pageSize))),

  deleteDocRefsBatch: async (docs, batchSize = 8) => {
    for (let i = 0; i < docs.length; i += batchSize) {
      const batch = writeBatch(db);
      docs.slice(i, i + batchSize).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  },

  getQuestionFromServer: (id, index) => getDocFromServer(doc(db, "odev", id, "sorular", String(index))),

  getKeyFromServer: (id, index) => getDocFromServer(doc(db, "odev", id, "anahtar", String(index))),

  getSubmissionFromServer: async (id, uid) => {
    const snap = await getDocFromServer(doc(db, "odev", id, "teslim", uid));
    return snap.exists() ? snap.data() : null;
  },

  createSubmission: (id, uid, data) =>
    setDoc(doc(db, "odev", id, "teslim", uid), { ...data, at: serverTimestamp() }),

  listSubmissions: async (id) =>
    (await getDocs(collection(db, "odev", id, "teslim"))).docs.map((d) => ({ uid: d.id, ...d.data() }))
};
