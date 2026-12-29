// Canlı yarışma iş mantığı servisi
import { mapLimit } from "../../frontend/js/perf.js";
import { patchFieldBeacon } from "../core/firestore.transport.js";
import { getSession } from "../core/session.store.js";
import { liveRepository } from "../repositories/live.repository.js";

const LIVE_SUBCOLLECTIONS = ["q", "p", "priv", "key"];

export const liveService = {
  liveExists: (code) => liveRepository.exists(code),

  createLive: async (code, live, qs, key) => {
    await liveRepository.createRoot(code, live);
    const jobs = [() => liveRepository.setAnswerKey(code, key)];
    for (let i = 0; i < qs.length; i += 6) {
      const chunk = qs.slice(i, i + 6);
      jobs.push(() => liveRepository.setQuestionBatch(code, chunk));
    }
    await mapLimit(jobs, 3, (job) => job());
  },

  watchLive: (code, cb, err) => liveRepository.watchRoot(code, cb, err),

  updateLive: (code, patch, stamp) => liveRepository.updateRoot(code, patch, stamp),

  liveQuestions: (code, keys) => Promise.all(keys.map((k) => liveRepository.getQuestion(code, k))),

  getLiveQs: (code) => liveRepository.listQuestions(code),

  getKey: (code) => liveRepository.getAnswerKey(code),

  getBoard: (code) => liveRepository.getBoard(code),

  saveBoard: (code, data) => liveRepository.saveBoard(code, data),

  watchPlayers: (code, cb, err) => liveRepository.watchPlayers(code, cb, err),

  getPlayer: (code, pid) => liveRepository.getPlayer(code, pid),

  joinLive: (code, pid, data) => liveRepository.joinPlayer(code, pid, data),

  updatePlayer: (code, pid, patch) => {
    const move = Object.keys(patch).find((k) => /^(a|h|spin)\./.test(k));
    return liveRepository.updatePlayer(code, pid, move ? { ...patch, last: move.split(".")[1] } : patch);
  },

  beat: (code, pid) => liveRepository.beatPlayer(code, pid),

  away: (code, pid) => liveRepository.markPlayerAway(code, pid),

  // Sayfa arka plana geçerken keepalive REST PATCH ile çıkış işareti bırakır.
  awayBeacon: (code, pid) => {
    const tok = getSession().tok;
    patchFieldBeacon(tok, `live/${code}/p/${pid}`, "beat", { integerValue: "-1" });
  },

  watchPriv: (code, pid, cb) => liveRepository.watchPriv(code, pid, cb),

  setPriv: (code, pid, data) => liveRepository.setPriv(code, pid, data),

  deleteLive: async (code) => {
    for (const sub of LIVE_SUBCOLLECTIONS) {
      await liveRepository.deleteSubcollectionAll(code, sub);
    }
    await liveRepository.deleteRoot(code);
  }
};
