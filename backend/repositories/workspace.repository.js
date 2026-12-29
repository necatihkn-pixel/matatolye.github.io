// Öğretmen çalışma alanı veri erişim katmanı: users/{uid}/(questions, qimg, tests, comps, results, folders)
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch
} from "firebase/firestore";
import { db } from "../core/firebase.client.js";
import { readDocData } from "../core/firestore.transport.js";

export const workspaceRepository = {
  createQuestionWithImage: async (uid, meta, img) => {
    const ref = doc(collection(db, "users", uid, "questions"));
    const batch = writeBatch(db);
    batch.set(ref, { ...meta, createdAt: serverTimestamp() });
    batch.set(doc(db, "users", uid, "qimg", ref.id), { img });
    await batch.commit();
    return ref.id;
  },

  listQuestions: async (uid) =>
    (await getDocs(query(collection(db, "users", uid, "questions"), orderBy("createdAt", "desc")))).docs.map((d) => ({
      id: d.id,
      ...d.data()
    })),

  findQuestionImage: async (uid, id) =>
    (await getDoc(doc(db, "users", uid, "qimg", id))).data()?.img || null,

  updateQuestion: (uid, id, data) => updateDoc(doc(db, "users", uid, "questions", id), data),

  deleteQuestionWithImage: async (uid, id) => {
    const batch = writeBatch(db);
    batch.delete(doc(db, "users", uid, "questions", id));
    batch.delete(doc(db, "users", uid, "qimg", id));
    await batch.commit();
  },

  listTests: async (uid) =>
    (await getDocs(query(collection(db, "users", uid, "tests"), orderBy("updatedAt", "desc")))).docs.map((d) => ({
      id: d.id,
      ...d.data()
    })),

  findTest: async (uid, id) => {
    const snap = await getDoc(doc(db, "users", uid, "tests", id));
    return snap.exists() ? snap.data() : null;
  },

  saveTest: async (uid, id, data) => {
    const ref = id ? doc(db, "users", uid, "tests", id) : doc(collection(db, "users", uid, "tests"));
    await setDoc(ref, { ...data, updatedAt: serverTimestamp() });
    return ref.id;
  },

  deleteTest: (uid, id) => deleteDoc(doc(db, "users", uid, "tests", id)),

  listComps: async (uid) =>
    (await getDocs(query(collection(db, "users", uid, "comps"), orderBy("updatedAt", "desc")))).docs.map((d) => ({
      id: d.id,
      ...d.data()
    })),

  findComp: async (uid, id) => {
    const snap = await getDoc(doc(db, "users", uid, "comps", id));
    return snap.exists() ? snap.data() : null;
  },

  saveComp: async (uid, id, data) => {
    const ref = id ? doc(db, "users", uid, "comps", id) : doc(collection(db, "users", uid, "comps"));
    await setDoc(ref, { ...data, updatedAt: serverTimestamp() });
    return ref.id;
  },

  deleteComp: (uid, id) => deleteDoc(doc(db, "users", uid, "comps", id)),

  saveResult: (uid, code, data) =>
    setDoc(doc(db, "users", uid, "results", code), { ...data, at: serverTimestamp() }),

  listResults: async (uid) =>
    (await getDocs(query(collection(db, "users", uid, "results"), orderBy("at", "desc")))).docs.map((d) => ({
      id: d.id,
      ...d.data()
    })),

  readFolder: (uid, folderId) => readDocData(["users", uid, "folders", folderId]),

  saveFolder: (uid, folderId, items) =>
    setDoc(doc(db, "users", uid, "folders", folderId), { items, updatedAt: serverTimestamp() })
};
