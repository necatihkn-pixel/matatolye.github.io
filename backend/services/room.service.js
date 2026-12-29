// Canlı ders, tahta yansıtma, WebRTC sinyalleşme, ortak tahta ve sohbet iş mantığı servisi
import { patchFieldBeacon } from "../core/firestore.transport.js";
import { getSession } from "../core/session.store.js";
import { roomRepository } from "../repositories/room.repository.js";

const ROOM_SUBCOLLECTIONS = ["signals", "peers", "strokes", "chat"];

export const roomService = {
  roomCreate: (code, uid, data, ttlMs = 3 * 60 * 60 * 1000) =>
    roomRepository.createRoom(code, {
      owner: uid,
      hostName: String(data.hostName || "Öğretmen").slice(0, 40),
      kind: data.kind === "class" ? "class" : "cast",
      title: String(data.title || "Canlı Ders").slice(0, 80),
      open: true,
      locked: false,
      allowStudentDraw: !!data.allowStudentDraw,
      boardActive: !!data.boardActive,
      castMode: data.castMode || "idle",
      maxPeers: Math.min(4, Math.max(2, Number(data.maxPeers) || 4)),
      boardBg: "white",
      pageKey: "default",
      pageImg: null,
      aspect: 16 / 10,
      pageNum: 1,
      pageTotal: 1,
      docName: "",
      laser: null,
      reaction: null,
      expiresAt: new Date(Date.now() + ttlMs)
    }),

  roomGet: (code) => roomRepository.findRoom(code),

  roomWatch: (code, cb, err) => roomRepository.watchRoom(code, cb, err),

  roomUpdate: (code, patch) => roomRepository.updateRoom(code, patch),

  roomEnd: async (code) => {
    try {
      await roomRepository.updateRoom(code, { open: false });
    } catch {}
    for (const sub of ROOM_SUBCOLLECTIONS) {
      try {
        await roomRepository.deleteSubcollectionFromServer(code, sub);
      } catch {}
    }
    try {
      await roomRepository.deleteRoom(code);
    } catch {}
  },

  roomPeersList: (code) => roomRepository.listPeersFromServer(code),

  roomPeersWatch: (code, cb, err) => roomRepository.watchPeers(code, cb, err),

  roomPeerJoin: async (code, pid, data) => {
    const base = {
      name: String(data.name || "Katılımcı").slice(0, 40),
      device: String(data.device || "desktop").slice(0, 20),
      audio: !!data.audio,
      video: !!data.video,
      sharing: !!data.sharing,
      shareKind: data.shareKind || null,
      screenStreamId: null,
      handRaised: false,
      online: true,
      joinedAt: Date.now()
    };
    const existing = await roomRepository.getPeerFromServer(code, pid).catch(() => null);
    if (existing && existing.exists()) {
      const prev = existing.data();
      if (prev.kicked && data.role !== "host") throw new Error("Öğretmen bu cihazı odadan çıkardı.");
      return roomRepository.updatePeer(code, pid, base);
    }
    return roomRepository.createPeer(code, pid, {
      uid: pid,
      role: data.role === "host" ? "host" : "guest",
      canDraw: !!data.canDraw,
      canShare: !!data.canShare,
      forceMuteSeq: 0,
      kicked: false,
      ...base
    });
  },

  roomPeerUpdate: (code, pid, patch) => roomRepository.updatePeer(code, pid, patch),

  roomPeerBeat: (code, pid) => roomRepository.beatPeer(code, pid),

  roomPeerLeave: (code, pid) =>
    roomRepository
      .deletePeer(code, pid)
      .catch(() => roomRepository.updatePeer(code, pid, { online: false }).catch(() => {})),

  roomPeerLeaveBeacon: (code, pid) => {
    const tok = getSession().tok;
    if (!code || !pid) return;
    patchFieldBeacon(tok, `rooms/${encodeURIComponent(code)}/peers/${encodeURIComponent(pid)}`, "online", {
      booleanValue: false
    });
  },

  roomSignalSend: (code, toUid, fromUid, kind, payloadObj) =>
    roomRepository.sendSignal(code, toUid, fromUid, kind, JSON.stringify(payloadObj)),

  roomSignalsWatch: (code, myUid, onSignal, err) =>
    roomRepository.watchSignalsForPeer(
      code,
      myUid,
      (id, data) => {
        try {
          onSignal({ id, from: data.from, kind: data.kind, payload: JSON.parse(data.payload || "{}") });
        } catch {}
      },
      err
    ),

  roomStrokeAdd: (code, strokeId, data) => roomRepository.setStroke(code, strokeId, data),

  roomStrokeDelete: (code, strokeId) => roomRepository.deleteStroke(code, strokeId),

  roomStrokesWatch: (code, pageKey, cb, err) => roomRepository.watchStrokes(code, pageKey, cb, err),

  roomStrokesClear: (code, pageKey) => roomRepository.clearStrokesByPage(code, pageKey),

  roomChatSend: (code, senderUid, name, role, text) =>
    roomRepository.addChatMessage(code, {
      sender: senderUid,
      name: String(name || "Katılımcı").slice(0, 40),
      role: role === "host" ? "host" : "guest",
      text: String(text || "").slice(0, 600),
      ts: Date.now()
    }),

  roomChatWatch: (code, cb, err) => roomRepository.watchChat(code, cb, err)
};
