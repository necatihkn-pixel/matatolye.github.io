// Öğretmen çalışma alanı iş mantığı: soru bankası, testler, yarışma tanımları, sınıflar ve hata defteri
import { ensureSession, getSession } from "../core/session.store.js";
import { workspaceRepository } from "../repositories/workspace.repository.js";

function sanitizeClasses(items) {
  return (Array.isArray(items) ? items : [])
    .slice(0, 60)
    .map((c) => ({
      id: String(c?.id || "").slice(0, 40),
      name: String(c?.name || "").slice(0, 40),
      students: (Array.isArray(c?.students) ? c.students : [])
        .map((s) => String(s).trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 60)
    }))
    .filter((c) => c.id && c.name && c.students.length);
}

function sanitizeMistakes(items) {
  return (Array.isArray(items) ? items : [])
    .slice(0, 200)
    .map((m) => {
      const out = {
        qid: String(m?.qid || "").slice(0, 80),
        kod: String(m?.kod || "").slice(0, 40),
        answer: String(m?.answer || "").slice(0, 80),
        game: String(m?.game || "").slice(0, 40),
        note: String(m?.note || "").slice(0, 200),
        count: Math.max(1, Math.min(999, Number(m?.count) || 1)),
        at: Number(m?.at) || Date.now()
      };
      if (m?.kaynak === "matatolye") {
        out.kaynak = "matatolye";
        const alt = String(m?.altBaslikKod || "").slice(0, 40);
        if (alt) out.altBaslikKod = alt;
        const url = String(m?.gorselUrl || "").trim().slice(0, 320);
        if (url && !/^(data:|javascript:|blob:)/i.test(url)) out.gorselUrl = url;
      }
      return out;
    })
    .filter((m) => m.qid);
}

export const workspaceService = {
  // ---------- Soru Bankası ----------
  addQuestion: async (uid, meta, img) => {
    const session = getSession();
    const id = await workspaceRepository.createQuestionWithImage(uid, meta, img);
    const active = getSession();
    if (active !== session || active.uid !== uid) return id;
    if (active.qs) active.qs.unshift({ id, ...meta, createdAt: { seconds: Math.floor(Date.now() / 1000) } });
    active.img.set(id, img);
    return id;
  },

  listQuestions: async (uid) => {
    const session = ensureSession(uid);
    if (!session.qs) {
      await session.fetching.read("qs", async () => {
        session.qs = await workspaceRepository.listQuestions(uid);
        return true;
      });
    }
    return [...session.qs];
  },

  getQuestionImg: async (uid, id) => {
    const session = getSession();
    const load = () => workspaceRepository.findQuestionImage(uid, id);
    return session.uid === uid ? session.img.read(id, load) : load();
  },

  updateQuestion: async (uid, id, data) => {
    await workspaceRepository.updateQuestion(uid, id, data);
    const session = getSession();
    const q = session.uid === uid && session.qs?.find((x) => x.id === id);
    if (q) Object.assign(q, data);
  },

  deleteQuestion: async (uid, id) => {
    await workspaceRepository.deleteQuestionWithImage(uid, id);
    const session = getSession();
    if (session.uid === uid) {
      if (session.qs) session.qs = session.qs.filter((x) => x.id !== id);
      session.img.delete(id);
    }
  },

  // ---------- Testler ----------
  listTests: async (uid) => {
    const session = ensureSession(uid);
    if (!session.tests) {
      await session.fetching.read("tests", async () => {
        session.tests = await workspaceRepository.listTests(uid);
        return true;
      });
    }
    return [...session.tests];
  },

  getTest: async (uid, id) => {
    const session = getSession();
    const cached = session.uid === uid && session.tests?.find((x) => x.id === id);
    if (cached) return { ...cached };
    return workspaceRepository.findTest(uid, id);
  },

  saveTest: async (uid, id, data) => {
    const savedId = await workspaceRepository.saveTest(uid, id, data);
    const session = getSession();
    if (session.uid === uid && session.tests) {
      session.tests = session.tests.filter((x) => x.id !== savedId);
      session.tests.unshift({ id: savedId, ...data, updatedAt: { seconds: Math.floor(Date.now() / 1000) } });
    }
    return savedId;
  },

  deleteTest: async (uid, id) => {
    await workspaceRepository.deleteTest(uid, id);
    const session = getSession();
    if (session.uid === uid && session.tests) session.tests = session.tests.filter((x) => x.id !== id);
  },

  // ---------- Yarışma Tanımları ve Sonuçları ----------
  listComps: async (uid) => {
    const session = ensureSession(uid);
    if (!session.comps) {
      await session.fetching.read("comps", async () => {
        session.comps = await workspaceRepository.listComps(uid);
        return true;
      });
    }
    return [...session.comps];
  },

  getComp: async (uid, id) => {
    const session = getSession();
    const cached = session.uid === uid && session.comps?.find((x) => x.id === id);
    if (cached) return structuredClone(cached);
    return workspaceRepository.findComp(uid, id);
  },

  saveComp: async (uid, id, data) => {
    const savedId = await workspaceRepository.saveComp(uid, id, data);
    const session = getSession();
    if (session.uid === uid && session.comps) {
      session.comps = session.comps.filter((x) => x.id !== savedId);
      session.comps.unshift({
        id: savedId,
        ...structuredClone(data),
        updatedAt: { seconds: Math.floor(Date.now() / 1000) }
      });
    }
    return savedId;
  },

  deleteComp: async (uid, id) => {
    await workspaceRepository.deleteComp(uid, id);
    const session = getSession();
    if (session.uid === uid && session.comps) session.comps = session.comps.filter((x) => x.id !== id);
  },

  saveResult: (uid, code, data) => workspaceRepository.saveResult(uid, code, data),

  listResults: (uid) => workspaceRepository.listResults(uid),

  // ---------- Sınıflar & Gruplar ve Hata Defteri ----------
  getClasses: async (uid, force = false) => {
    const session = ensureSession(uid);
    if (!force && session.classes !== null) return structuredClone(session.classes);
    const load = async () => {
      const data = await workspaceRepository.readFolder(uid, "siniflar");
      const items = Array.isArray(data?.items) ? data.items : null;
      if (getSession() === session && session.uid === uid) session.classes = items;
      return items ? structuredClone(items) : null;
    };
    return force ? load() : session.fetching.read("classes", load);
  },

  saveClasses: async (uid, items) => {
    const clean = sanitizeClasses(items);
    await workspaceRepository.saveFolder(uid, "siniflar", clean);
    const session = getSession();
    if (session.uid === uid) session.classes = structuredClone(clean);
    return clean;
  },

  getMistakes: async (uid, force = false) => {
    const session = ensureSession(uid);
    if (!force && session.mistakes !== null) return structuredClone(session.mistakes);
    const load = async () => {
      const data = await workspaceRepository.readFolder(uid, "hata_defteri");
      const items = Array.isArray(data?.items) ? data.items : null;
      if (getSession() === session && session.uid === uid) session.mistakes = items;
      return items ? structuredClone(items) : null;
    };
    return force ? load() : session.fetching.read("mistakes", load);
  },

  saveMistakes: async (uid, items) => {
    const clean = sanitizeMistakes(items);
    await workspaceRepository.saveFolder(uid, "hata_defteri", clean);
    const session = getSession();
    if (session.uid === uid) session.mistakes = structuredClone(clean);
    return clean;
  }
};
