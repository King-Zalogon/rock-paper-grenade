// Sonido: música en bucle, efectos sintetizados y gritos generados a partir de cada especie.
import { sp } from "./data.js";
let ac = null, master, cur = null, want = null, opts = { mus: 0.5, sfx: 0.6 }; const el = {};
export const Audio2 = { opts, current: () => want };

export function unlock() {
  if (ac) { if (ac.state === "suspended") ac.resume().catch(() => {}); return; }
  const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return; ac = new C(); master = ac.createGain(); master.gain.value = opts.sfx * 0.35; master.connect(ac.destination); if (want) { const w = want; want = null; music(w); }
}
export function setVolume(m, s) { opts.mus = m; opts.sfx = s; if (master) master.gain.value = s * 0.35; if (cur) cur.volume = m * 0.6; }
const get = (n) => el[n] ||= Object.assign(new Audio(`assets/music/${n}.mp3`), { preload: "auto" });
export function music(n) { if (want === n) return; want = n; if (cur) { cur.pause(); cur = null; } if (!n || !ac || opts.mus <= 0) return; cur = get(n); cur.loop = true; cur.volume = opts.mus * 0.6; try { cur.currentTime = 0; } catch { /* aún sin datos */ } cur.play().catch(() => {}); }
export function resumeMusic() { const n = want; want = null; music(n); }
/** Música corta que tapa a la de fondo (medalla, nivel, objeto). */
export function jingle(n) { if (!ac || opts.mus <= 0) return; const a = get(n), back = cur; a.loop = false; a.volume = opts.mus * 0.7; a.currentTime = 0; if (back) back.volume = 0.04; a.onended = () => { if (cur) cur.volume = opts.mus * 0.6; }; a.play().catch(() => { if (cur) cur.volume = opts.mus * 0.6; }); }
addEventListener("visibilitychange", () => { if (document.hidden) { cur?.pause(); ac?.suspend?.(); } else if (ac) { ac.resume(); cur?.play().catch(() => {}); } });

function tone(f0, f1, d, type = "square", v = 0.5, at = 0) { if (!ac || opts.sfx <= 0) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d); }
let nb = null;
function noise(d, f = 1200, v = 0.6, at = 0, q = 0.7) { if (!ac || opts.sfx <= 0) return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(b).connect(g).connect(master); s.start(t, Math.random() * 0.5); s.stop(t + d); }
const FX = {
  mover: () => tone(700, 900, 0.04, "square", 0.25), ok: () => { tone(880, 880, 0.05); tone(1320, 1320, 0.08, "square", 0.4, 0.05); }, no: () => tone(200, 150, 0.14, "square", 0.4), tope: () => tone(130, 90, 0.09, "triangle", 0.8), puerta: () => { noise(0.12, 500, 0.7); tone(200, 400, 0.12, "triangle", 0.5); }, salto: () => tone(300, 700, 0.16, "square", 0.3), pasto: () => noise(0.07, 3000, 0.18),
  golpe: () => { noise(0.14, 900, 1); tone(220, 60, 0.12, "square", 0.6); }, super: () => { noise(0.22, 700, 1.2); tone(320, 40, 0.24, "sawtooth", 0.7); }, debil: () => { noise(0.08, 1500, 0.5); }, caida: () => { tone(500, 60, 0.5, "square", 0.5); }, sube: () => { for (let i = 0; i < 4; i++) tone(400 + i * 160, 500 + i * 160, 0.08, "square", 0.3, i * 0.06); }, baja: () => { for (let i = 0; i < 4; i++) tone(900 - i * 160, 800 - i * 160, 0.08, "square", 0.3, i * 0.06); },
  lanzar: () => tone(300, 1200, 0.25, "triangle", 0.5), abrir: () => { noise(0.2, 4000, 0.5); tone(1200, 300, 0.2, "square", 0.3); }, rebote: () => tone(260, 160, 0.09, "triangle", 0.9), clic: () => { tone(1500, 1500, 0.03, "square", 0.4); tone(1000, 1000, 0.05, "square", 0.4, 0.05); }, alerta: () => { tone(900, 900, 0.07, "square", 0.6); tone(1350, 1350, 0.18, "square", 0.6, 0.08); }, romper: () => { noise(0.3, 400, 1.2); noise(0.15, 2000, 0.6, 0.05); }, agua: () => noise(0.35, 900, 0.6), dinero: () => { tone(1500, 1500, 0.05); tone(2000, 2000, 0.1, "square", 0.4, 0.06); }, xp: () => tone(500, 1000, 0.3, "triangle", 0.25), guardar: () => { [660, 880, 1100, 1320].forEach((f, i) => tone(f, f, 0.1, "square", 0.3, i * 0.08)); }, pc: () => { tone(500, 500, 0.06); tone(750, 750, 0.06, "square", 0.4, 0.08); }, evo: () => tone(300, 900, 0.3, "sine", 0.4),
};
export const sfx = (n) => FX[n]?.();
export function cry(id, low) {
  if (!ac || opts.sfx <= 0) return; const s = sp(id); let h = s.no * 2654435761 >>> 0; const r = () => ((h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0) % 1000) / 1000; for (let i = 0; i < 3; i++) r();
  const b = (900 - Math.min(700, s.st.reduce((a, c) => a + c, 0) * 1.1 - 200)) * (0.7 + r() * 0.6) * (low ? 0.6 : 1), n = 2 + Math.floor(r() * 3); let t = 0;
  for (let i = 0; i < n; i++) { const d = 0.07 + r() * 0.16, a = b * (0.7 + r() * 0.9); tone(a, a * (0.5 + r()), d, r() < 0.5 ? "square" : "sawtooth", 0.45, t); if (r() < 0.6) noise(d, a * 3, 0.3, t, 2); t += d * 0.8; }
}
