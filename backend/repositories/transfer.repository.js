// QR ile dosya aktarımı veri erişim katmanı: dosya/{code} ve alt koleksiyonları (files, chunks)
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocsFromServer,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch
} from "firebase/firestore";
import { db } from "../core/firebase.client.js";
import { readDocData } from "../core/firestore.transport.js";

export const transferRepository = {
  createSession: (code, uid, expiresAt) =>
    setDoc(doc(db, "dosya", code), {
      owner: uid,
      open: true,
      createdAt: serverTimestamp(),
      expiresAt
    }),

  findSession: async (code) => {
    const data = await readDocData(["dosya", code]);
    return data ? { id: code, ...data } : null;
  },

  watchSession: (code, cb, err) =>
    onSnapshot(doc(db, "dosya", code), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null), err),

  watchFiles: (code, cb, err) =>
    onSnapshot(
      query(collection(db, "dosya", code, "files"), orderBy("createdAt", "desc")),
      (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
      err
    ),

  writeFileAndChunksBatch: async (code, fid, meta, chunks, senderUid, onProgress) => {
    const batch = writeBatch(db);
    for (let i = 0; i < chunks.length; i++) {
      batch.set(doc(db, "dosya", code, "chunks", `${fid}_${i}`), {
        sender: senderUid,
        fid,
        idx: i,
        data: chunks[i]
      });
      if (onProgress) onProgress(i + 1, chunks.length);
    }
    batch.set(doc(db, "dosya", code, "files", fid), {
      sender: senderUid,
      name: meta.name,
      type: meta.type || "application/octet-stream",
      size: meta.size,
      chunks: chunks.length,
      note: (meta.note || "").slice(0, 200),
      createdAt: serverTimestamp()
    });
    await batch.commit();
  },

  getChunkFromServer: (code, fid, index) =>
    getDocFromServer(doc(db, "dosya", code, "chunks", `${fid}_${index}`)),

  deleteFileAndChunks: async (code, fid, count) => {
    const batch = writeBatch(db);
    for (let i = 0; i < count; i++) batch.delete(doc(db, "dosya", code, "chunks", `${fid}_${i}`));
    batch.delete(doc(db, "dosya", code, "files", fid));
    await batch.commit();
  },

  closeSession: (code) => updateDoc(doc(db, "dosya", code), { open: false }),

  deleteSubcollectionFromServer: async (code, sub) => {
    const docs = (await getDocsFromServer(collection(db, "dosya", code, sub))).docs;
    for (let i = 0; i < docs.length; i += 200) {
      const batch = writeBatch(db);
      docs.slice(i, i + 200).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  },

  deleteSession: (code) => deleteDoc(doc(db, "dosya", code))
};
