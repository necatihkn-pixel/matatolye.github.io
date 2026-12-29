// Geri bildirim (öneri / istek / hata) veri erişim katmanı: feedback/{id}
import {
  collection,
  deleteDoc,
  doc,
  getDocsFromServer,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from "firebase/firestore";
import { db } from "../core/firebase.client.js";

export const feedbackRepository = {
  create: (uid, email, kind, message) =>
    setDoc(doc(collection(db, "feedback")), {
      uid,
      kind,
      message,
      email,
      status: "new",
      createdAt: serverTimestamp()
    }),

  listFromServer: async (uid, all = false) => {
    const ref = collection(db, "feedback");
    const q = all ? ref : query(ref, where("uid", "==", uid));
    return (await getDocsFromServer(q)).docs.map((d) => ({ id: d.id, ...d.data() }));
  },

  updateStatus: (id, status) => updateDoc(doc(db, "feedback", id), { status }),

  remove: (id) => deleteDoc(doc(db, "feedback", id))
};
