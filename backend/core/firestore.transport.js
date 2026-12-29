// Firestore ağ/taşıma yardımcıları: yeniden deneme, REST yedek okuma ve keepalive beacon
import { doc, getDocFromServer } from "firebase/firestore";
import { firebaseConfig } from "../config/firebase.config.js";
import { auth, db } from "./firebase.client.js";

export const isOfflineErr = (e) =>
  e?.code === "unavailable" || /client is offline|could not reach cloud firestore/i.test(String(e?.message || ""));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function readDocFromServer(ref, retries = 2) {
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try {
      return await getDocFromServer(ref);
    } catch (e) {
      lastErr = e;
      if (!isOfflineErr(e) || i === retries) throw e;
      await sleep(500 * (i + 1));
    }
  }
  throw lastErr;
}

function fromRestVal(v) {
  if (!v || typeof v !== "object") return null;
  if ("nullValue" in v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("booleanValue" in v) return !!v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("timestampValue" in v) {
    const ms = Date.parse(v.timestampValue);
    return Number.isFinite(ms)
      ? { seconds: Math.floor(ms / 1000), toMillis: () => ms, toDate: () => new Date(ms) }
      : v.timestampValue;
  }
  if ("arrayValue" in v) return (v.arrayValue?.values || []).map(fromRestVal);
  if ("mapValue" in v) {
    const out = {};
    for (const [k, fv] of Object.entries(v.mapValue?.fields || {})) out[k] = fromRestVal(fv);
    return out;
  }
  return null;
}

export async function restGetDoc(segments) {
  const tok = await auth?.currentUser?.getIdToken().catch(() => null);
  const pathStr = segments.map(encodeURIComponent).join("/");
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/${pathStr}`;
  const res = await fetch(url, {
    method: "GET",
    headers: tok ? { Authorization: "Bearer " + tok } : {}
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Firestore REST hatası (${res.status})`);
  const json = await res.json();
  const out = {};
  for (const [k, fv] of Object.entries(json?.fields || {})) out[k] = fromRestVal(fv);
  return out;
}

export async function readDocData(segments) {
  try {
    const s = await readDocFromServer(doc(db, ...segments));
    return s.exists() ? s.data() : null;
  } catch (e) {
    if (!isOfflineErr(e)) throw e;
    // WebChannel/long-polling vekil sunucuda takılırsa canlı REST isteğiyle doğrudan doğrula.
    return await restGetDoc(segments);
  }
}

export function patchFieldBeacon(token, docPath, fieldPath, fieldPayload) {
  if (!token || !docPath) return;
  try {
    fetch(
      `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/${docPath}?updateMask.fieldPaths=${encodeURIComponent(fieldPath)}&currentDocument.exists=true`,
      {
        method: "PATCH",
        keepalive: true,
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ fields: { [fieldPath]: fieldPayload } })
      }
    ).catch(() => {});
  } catch {}
}
