// Canlı ders, tahta yansıtma, WebRTC sinyalleşme ve sohbet veri erişim katmanı: rooms/{code}
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from "firebase/firestore";
import { db } from "../core/firebase.client.js";
import { readDocData } from "../core/firestore.transport.js";

export const roomRepository = {
  createRoom: (code, payload) =>
    setDoc(doc(db, "rooms", code), {
      ...payload,
      createdAt: serverTimestamp()
    }),

  findRoom: async (code) => {
    const data = await readDocData(["rooms", code]);
    return data ? { id: code, ...data } : null;
  },

  watchRoom: (code, cb, err) =>
    onSnapshot(
      doc(db, "rooms", code),
      (snap) => {
        if (!snap.exists()) return cb(null);
        cb({ id: snap.id, ...snap.data({ serverTimestamps: "estimate" }) });
      },
      err
    ),

  updateRoom: (code, patch) => updateDoc(doc(db, "rooms", code), patch),

  deleteSubcollectionFromServer: async (code, sub) => {
    const docs = (await getDocsFromServer(collection(db, "rooms", code, sub))).docs;
    for (let i = 0; i < docs.length; i += 200) {
      const batch = writeBatch(db);
      docs.slice(i, i + 200).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  },

  deleteRoom: (code) => deleteDoc(doc(db, "rooms", code)),

  listPeersFromServer: async (code) =>
    (await getDocsFromServer(collection(db, "rooms", code, "peers"))).docs.map((d) => {
      const data = d.data();
      return { id: d.id, ...data, beatMs: data.beat?.toMillis?.() || data.joinedAt || 0 };
    }),

  watchPeers: (code, cb, err) =>
    onSnapshot(
      collection(db, "rooms", code, "peers"),
      (snap) =>
        cb(
          snap.docs.map((d) => {
            const data = d.data({ serverTimestamps: "estimate" });
            return { id: d.id, ...data, beatMs: data.beat?.toMillis?.() || data.joinedAt || 0 };
          })
        ),
      err
    ),

  getPeerFromServer: (code, pid) => getDocFromServer(doc(db, "rooms", code, "peers", pid)),

  createPeer: (code, pid, data) =>
    setDoc(doc(db, "rooms", code, "peers", pid), { ...data, beat: serverTimestamp() }),

  updatePeer: (code, pid, patch) => updateDoc(doc(db, "rooms", code, "peers", pid), patch),

  beatPeer: (code, pid) =>
    updateDoc(doc(db, "rooms", code, "peers", pid), { online: true, beat: serverTimestamp() }),

  deletePeer: (code, pid) => deleteDoc(doc(db, "rooms", code, "peers", pid)),

  sendSignal: (code, toUid, fromUid, kind, payloadJson) =>
    setDoc(doc(collection(db, "rooms", code, "signals")), {
      to: toUid,
      from: fromUid,
      kind,
      payload: payloadJson,
      at: serverTimestamp()
    }),

  watchSignalsForPeer: (code, myUid, onDocAdded, err) =>
    onSnapshot(
      query(collection(db, "rooms", code, "signals"), where("to", "==", myUid), limit(50)),
      (snap) => {
        snap.docChanges().forEach((ch) => {
          if (ch.type !== "added") return;
          const d = ch.doc;
          const data = d.data();
          deleteDoc(d.ref).catch(() => {});
          onDocAdded(d.id, data);
        });
      },
      err
    ),

  setStroke: (code, strokeId, data) =>
    setDoc(doc(db, "rooms", code, "strokes", strokeId), { ...data, createdAt: Date.now() }),

  deleteStroke: (code, strokeId) => deleteDoc(doc(db, "rooms", code, "strokes", strokeId)),

  watchStrokes: (code, pageKey, cb, err) =>
    onSnapshot(
      query(collection(db, "rooms", code, "strokes"), where("pageKey", "==", pageKey), limit(400)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        cb(list);
      },
      err
    ),

  clearStrokesByPage: async (code, pageKey) => {
    const docs = (
      await getDocsFromServer(query(collection(db, "rooms", code, "strokes"), where("pageKey", "==", pageKey), limit(400)))
    ).docs;
    for (let i = 0; i < docs.length; i += 200) {
      const batch = writeBatch(db);
      docs.slice(i, i + 200).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  },

  addChatMessage: (code, payload) =>
    setDoc(doc(collection(db, "rooms", code, "chat")), { ...payload, at: serverTimestamp() }),

  watchChat: (code, cb, err) =>
    onSnapshot(
      query(collection(db, "rooms", code, "chat"), orderBy("ts", "desc"), limit(60)),
      (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })).reverse()),
      err
    )
};
