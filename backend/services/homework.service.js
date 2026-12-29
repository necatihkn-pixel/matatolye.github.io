// Dijital ödev iş mantığı servisi: yayınlama, zaman damgalı başlatma, puanlama ve iki aşamalı silme
import { mapLimit } from "../../frontend/js/perf.js";
import { getSession } from "../core/session.store.js";
import { homeworkRepository } from "../repositories/homework.repository.js";

const HOMEWORK_BUCKETS = ["starts", "sorular", "anahtar", "puan", "teslim"];

export const homeworkService = {
  odevYayinla: async (uid, meta, items) => {
    if (!items.length || items.length > 200) throw new Error("Ödev 1–200 soru içermeli.");
    const ref = await homeworkRepository.createDraft(uid, meta, items.length);
    await mapLimit(items, 6, async (it, i) => {
      await homeworkRepository.setQuestion(ref.id, i, { img: it.img, tur: it.tur });
      await homeworkRepository.setAnswerKey(ref.id, i, { cevap: it.cevap, tur: it.tur });
    });
    await homeworkRepository.markPublished(ref);
    return ref.id;
  },

  odevBaslat: async (id, uid) => {
    const ref = homeworkRepository.getStartRef(id, uid);
    let snap = await homeworkRepository.getDocFromServer(ref);
    let midpoint = null;
    if (!snap.exists()) {
      const sent = Date.now();
      try {
        await homeworkRepository.createStartStamp(ref);
        midpoint = (sent + Date.now()) / 2;
      } catch (error) {
        if (!(await homeworkRepository.getDocFromServer(ref)).exists()) throw error;
      }
      snap = await homeworkRepository.getDocFromServer(ref);
    }
    const at = snap.data().at.toMillis();
    return { at, offset: midpoint === null ? null : at - midpoint };
  },

  puanKaydet: (id, uid, d) =>
    getSession().scores.read(JSON.stringify([id, uid, d]), async () => {
      await homeworkRepository.setScore(id, uid, d);
      return true;
    }),

  puanOku: (id, uid) => homeworkRepository.getScore(id, uid),

  odevGet: (id) => homeworkRepository.findById(id),

  odevListe: async (uid) => {
    const docs = await homeworkRepository.listByOwnerFromServer(uid);
    return docs
      .filter((d) => !d.data().deleted && (d.data().published !== false || d.data().deleting))
      .map((d) => ({ id: d.id, ...d.data() }));
  },

  // İki aşamalı silme: önce erişimi kapat, sonra alt belgeleri sil; kesilirse kaldığı yerden devam edilebilir.
  odevSil: async (id, uid) => {
    const snap = await homeworkRepository.findByIdFromServer(id);
    if (!snap.exists() || snap.data().owner !== uid) throw new Error("Bu ödev sana ait değil.");
    if (snap.data().deleted) return;
    if (!snap.data().deleting) await homeworkRepository.markDeleting(id);
    for (const bucket of HOMEWORK_BUCKETS) {
      while (true) {
        const page = await homeworkRepository.fetchSubcollectionPage(id, bucket, 20);
        if (page.empty) break;
        // Kurallar belge başına iki erişim kullanabilir; güvenli küçük paketler.
        await homeworkRepository.deleteDocRefsBatch(page.docs, 8);
      }
    }
    // Eski ödev kimliği tekrar oluşturulamasın. İçerik ve teslim bilgisi tutulmaz.
    await homeworkRepository.markDeletedTombstone(id, uid);
  },

  odevSorular: async (id, n) => {
    const qs = (
      await Promise.all(Array.from({ length: n }, (_, i) => homeworkRepository.getQuestionFromServer(id, i)))
    ).map((s) => s.data());
    if (qs.some((q) => !q?.img)) throw new Error("Ödevde eksik soru var. Öğretmenine bildir.");
    return qs;
  },

  odevAnahtar: async (id, n) =>
    (await Promise.all(Array.from({ length: n }, (_, i) => homeworkRepository.getKeyFromServer(id, i)))).map(
      (s) => s.data() || {}
    ),

  odevTeslim: (id, uid) => homeworkRepository.getSubmissionFromServer(id, uid),

  odevTeslimGonder: (id, uid, data) => homeworkRepository.createSubmission(id, uid, data),

  odevTeslimler: (id) => homeworkRepository.listSubmissions(id)
};
