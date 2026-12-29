// QR ile dosya aktarımı iş mantığı servisi
import { transferRepository } from "../repositories/transfer.repository.js";

const TRANSFER_SUBCOLLECTIONS = ["chunks", "files"];

export const transferService = {
  createDosyaSession: (code, uid, ttlMs = 30 * 60 * 1000) =>
    transferRepository.createSession(code, uid, new Date(Date.now() + ttlMs)),

  getDosyaSession: (code) => transferRepository.findSession(code),

  watchDosyaSession: (code, cb, err) => transferRepository.watchSession(code, cb, err),

  watchDosyaFiles: (code, cb, err) => transferRepository.watchFiles(code, cb, err),

  sendDosyaFile: async (code, meta, chunks, senderUid, onProgress) => {
    const fid = "f_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    await transferRepository.writeFileAndChunksBatch(code, fid, meta, chunks, senderUid, onProgress);
    return fid;
  },

  getDosyaChunks: async (code, fid, count) => {
    const out = [];
    for (let i = 0; i < count; i++) {
      const snap = await transferRepository.getChunkFromServer(code, fid, i);
      if (!snap.exists()) throw new Error("Dosya parçası eksik.");
      out.push(snap.data().data);
    }
    return out;
  },

  deleteDosyaFile: (code, fid, count) => transferRepository.deleteFileAndChunks(code, fid, count),

  deleteDosyaSession: async (code) => {
    await transferRepository.closeSession(code);
    for (const sub of TRANSFER_SUBCOLLECTIONS) {
      await transferRepository.deleteSubcollectionFromServer(code, sub);
    }
    await transferRepository.deleteSession(code);
  }
};
