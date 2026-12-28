// Copia de la partida en la nube. Solo existe cuando el juego corre como Artifact de Claude;
// en cualquier otro servidor estas funciones no hacen nada y alcanza con localStorage.
const LIMIT = 250000; // un documento admite 256 KiB
let doc = null, ready = null, pending = null, busy = false;

const pipe = async (data, T, kind) => new Response(new Blob([data]).stream().pipeThrough(new T("gzip")))[kind]();
async function pack(text) { const b = new Uint8Array(await pipe(text, CompressionStream, "arrayBuffer")); let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }
const unpack = (z) => pipe(Uint8Array.from(atob(z), (c) => c.charCodeAt(0)), DecompressionStream, "text");

async function connect() {
  const [db, user] = await Promise.all([globalThis.claude.use("db"), globalThis.claude.use("user")]); const id = await user?.id(); if (!db || !id) return null;
  const d = db.doc(`data/users/${id}/partida`), snap = await d.get(); if (snap.metadata?.fromCache) return null; // sin lectura confirmada no se pisa nada
  doc = d; push(); return snap.exists ? await unpack(snap.data().z) : null;
}
/** Texto de la partida guardada en la nube, o null si no hay, no responde a tiempo o no hay nube. */
export function fetchCloud(ms = 6000) {
  if (!globalThis.claude?.use) return Promise.resolve(null);
  ready ||= connect().catch((e) => { console.warn("nube:", e?.code || e); return null; });
  return Promise.race([ready, new Promise((r) => setTimeout(r, ms, null))]);
}
/** Sube la última versión; si hay una subida en curso, espera y manda solo la más nueva. */
export function pushCloud(text) { pending = text; push(); }
async function push() {
  if (!doc || busy) return; busy = true;
  try { while (pending) { const t = pending; pending = null; const z = await pack(t); if (z.length < LIMIT) await doc.set({ z, at: Date.now() }); } } catch (e) { console.warn("nube:", e?.code || e); } busy = false;
}
