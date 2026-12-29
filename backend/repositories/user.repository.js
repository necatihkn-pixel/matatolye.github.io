// Kullanıcı (öğretmen & yönetici) koleksiyonu veri erişim katmanı: users/{uid}
import { collection, doc, getDocsFromServer, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../core/firebase.client.js";
import { readDocData } from "../core/firestore.transport.js";

export const userRepository = {
  findById: async (uid) => {
    const data = await readDocData(["users", uid]);
    return data ? { id: uid, ...data } : null;
  },

  createTeacherProfile: (uid, data) =>
    setDoc(doc(db, "users", uid), {
      ...data,
      status: "pending",
      role: "teacher",
      createdAt: serverTimestamp()
    }),

  updateProfile: (uid, data) => updateDoc(doc(db, "users", uid), data),

  findAllFromServer: async () =>
    (await getDocsFromServer(collection(db, "users"))).docs.map((d) => ({ id: d.id, ...d.data() })),

  updateStatus: (uid, status) =>
    updateDoc(doc(db, "users", uid), { status, decidedAt: serverTimestamp() })
};
