// Sonido: música en bucle sin cortes, ambiente del lugar, efectos sintetizados y gritos generados a partir de cada especie.
import { D, sp } from "./data.js";
let ac = null, master, mus, duck, seco, eco, cur = null, want = null, opts = { mus: 0.5, sfx: 0.6 };
export const Audio2 = { opts, current: () => want };
const V = globalThis.document?.documentElement.dataset.v, ver = V ? "?v=" + V : "";

export function unlock() {
  if (ac) { if (ac.state === "suspended") ac.resume().catch(() => {}); return; }
  const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return; ac = new C(); const g = (v, to) => { const x = ac.createGain(); x.gain.value = v; x.connect(to); return x; };
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 6; lim.connect(ac.destination); master = g(opts.sfx * 0.35, lim); duck = g(1, ac.destination); mus = g(opts.mus, duck); amb = g(opts.sfx * 0.5, ac.destination);
  // Eco: un resto de ruido que se apaga. En las cuevas y los templos se oye más.
  const n = ac.sampleRate * 1.6 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const a = b.getChannelData(c); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; } const cv = ac.createConvolver(); cv.buffer = b; cv.connect(master); seco = g(1, master); eco = g(0.06, cv);
  if (want) { const w = want; want = null; music(w); } if (wantAmb) ambient(wantAmb);
}
export function setVolume(m, s) { const was = opts.mus; opts.mus = m; opts.sfx = s; if (!ac) return; master.gain.value = s * 0.35; amb.gain.value = s * 0.5; mus.gain.value = m; if (was <= 0 && m > 0) resumeMusic(); else if (m <= 0) stop(0.1); }

// ---------- Música ----------
const buf = new Map(), short = new Set("victoria medalla nivel objeto captura curar dormir derrota gloria final encuentro".split(" ")), left = {};
/** Baja y decodifica un tema. Guarda los cortos y los dos largos más recientes, para no llenar la memoria del celular. */
function load(n) {
  if (buf.has(n)) { const p = buf.get(n); buf.delete(n); buf.set(n, p); return p; }
  const p = fetch(`assets/music/${n}.mp3${ver}`).then((r) => { if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.arrayBuffer(); }).then((a) => { const O = globalThis.OfflineAudioContext, c = O ? new O(2, 1, 32000) : ac; return new Promise((ok, no) => c.decodeAudioData(a, ok, no)); });
  p.catch(() => buf.delete(n)); buf.set(n, p); const long = [...buf.keys()].filter((k) => !short.has(k)); while (long.length > 2) buf.delete(long.shift()); return p;
}
function stop(fade = 0.35) { if (!cur) return; const { s, g, n, t0, off } = cur, t = ac.currentTime, l = D.musica[n]; cur = null; if (l) { let p = t - t0 + off; if (p > l[1]) p = l[0] + (p - l[0]) % (l[1] - l[0]); left[n] = [p, t]; } g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); s.stop(t + fade + 0.05); }
const FIGHT = new Set(["batalla", "salvaje", "umbra_c", "lider", "campeon", "encuentro"]);
/** Cambia la música de fondo. Los lugares siguen desde donde habían quedado si se vuelve pronto. */
export function music(n) {
  if (want === n) return; want = n; if (!ac) return; stop(FIGHT.has(n) ? 0.12 : 0.45); if (!n || opts.mus <= 0) return;
  load(n).then((b) => {
    if (want !== n || cur) return; const s = ac.createBufferSource(), g = ac.createGain(), l = D.musica[n], back = l && !FIGHT.has(n) && left[n] && ac.currentTime - left[n][1] < 240, off = back ? left[n][0] : 0, t = ac.currentTime + 0.02; s.buffer = b; if (l) { s.loop = true; s.loopStart = l[0]; s.loopEnd = l[1]; }
    g.gain.setValueAtTime(back ? 0 : 1, t); if (back) g.gain.linearRampToValueAtTime(1, t + 0.8); s.connect(g).connect(mus); s.start(t, off); cur = { s, g, n, t0: t, off };
  }).catch(() => {});
}
/** Deja un tema listo antes de que haga falta, para que un combate no empiece en silencio. */
export function preload(n) { if (ac && opts.mus > 0) load(n).catch(() => {}); }
export function resumeMusic() { const n = want; want = null; music(n); }
/** Música corta que tapa a la de fondo (medalla, nivel, objeto). */
export function jingle(n) {
  if (!ac || opts.mus <= 0) return; load(n).then((b) => { const t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = opts.mus * 0.85; s.buffer = b; s.connect(g).connect(ac.destination); duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(0.06, t, 0.05); duck.gain.setTargetAtTime(1, t + Math.max(0.6, b.duration - 1.3), 0.4); s.start(t); }).catch(() => {});
}
globalThis.addEventListener?.("visibilitychange", () => { if (document.hidden) ac?.suspend?.(); else ac?.resume?.().catch(() => {}); });

// ---------- Ambiente ----------
let amb = {}, wantAmb = null, timer = 0; const beds = {}, level = {};
/** Ruido continuo filtrado que sube y baja solo: mar, viento, lluvia o fuego. */
function bed(k) {
  const [type, f, q, lfo, deep, vol] = { mar: ["lowpass", 620, 0.4, 0.11, 0.55, 1.1], viento: ["bandpass", 420, 0.9, 0.07, 0.6, 0.9], lluvia: ["highpass", 1500, 0.3, 0.05, 0.12, 0.13], lava: ["lowpass", 190, 1.2, 0.5, 0.4, 1.6], maquinas: ["lowpass", 130, 3, 2.1, 0.35, 1.5] }[k];
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), m = ac.createGain(), g = ac.createGain(), o = ac.createOscillator(), d = ac.createGain(); s.buffer = white(); s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; m.gain.value = 1 - deep; o.frequency.value = lfo; d.gain.value = deep; o.connect(d).connect(m.gain); g.gain.value = 0; s.connect(b).connect(m).connect(g).connect(amb); s.start(0, Math.random()); o.start(); return beds[k] = { g, vol };
}
const chirp = (f0, f1, d, v, at, pan) => tone(f0, f1, d, "sine", v, at, amb, pan), rnd = Math.random;
const CALLS = {
  pajaros: [0.24, () => { const f = 2300 + rnd() * 1900, p = rnd() * 1.6 - 0.8, n = 2 + rnd() * 4 | 0, up = rnd() < 0.5; for (let i = 0; i < n; i++) chirp(f, f * (up ? 1.3 : 0.76), 0.06 + rnd() * 0.05, 0.1, i * 0.11, p); }],
  gaviotas: [0.1, () => { const p = rnd() * 1.6 - 0.8; for (let i = 0; i < 3; i++) chirp(1500 - i * 60, 980, 0.24, 0.07, i * 0.3, p); }],
  grillos: [0.75, () => { const p = rnd() < 0.5 ? -0.6 : 0.6; for (let i = 0; i < 4; i++) chirp(4300, 4250, 0.03, 0.05, i * 0.055, p); }],
  goteo: [0.2, () => { const f = 900 + rnd() * 900; chirp(f, f * 1.5, 0.09, 0.22, 0, rnd() * 1.4 - 0.7); chirp(f, f * 1.5, 0.09, 0.07, 0.22, rnd() * 1.4 - 0.7); }],
  buhos: [0.05, () => { const p = rnd() * 1.6 - 0.8; chirp(430, 400, 0.22, 0.14, 0, p); chirp(430, 390, 0.4, 0.14, 0.36, p); }],
};
/** Lo que se oye en el lugar: { mar: 0.6, pajaros: 1 }. Cada valor va de 0 a 1. */
export function ambient(o) {
  wantAmb = o; if (!ac) return; for (const k of new Set([...Object.keys(beds), ...Object.keys(o)])) { level[k] = o[k] || 0; if (CALLS[k]) continue; const b = beds[k] || (o[k] ? bed(k) : null); b?.g.gain.setTargetAtTime((o[k] || 0) * b.vol, ac.currentTime, 0.7); } for (const k in level) if (!(k in o)) level[k] = 0;
  timer ||= setInterval(() => { if (ac.state !== "running" || opts.sfx <= 0) return; for (const k in CALLS) if (level[k] && rnd() < CALLS[k][0] * level[k]) CALLS[k][1](); }, 700);
}
/** Cuánto eco tiene el lugar: afuera casi nada, en una cueva mucho. */
export function space(k) { eco?.gain.setTargetAtTime(k, ac.currentTime, 0.3); }

// ---------- Efectos ----------
let lado = 0;
/** De qué lado de la pantalla suena lo que sigue: -1 izquierda, 1 derecha. */
export function side(p) { lado = p; }
function out(g, pan, to) { if (to) { if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan || 0; g.connect(p).connect(to); } else g.connect(to); return; } let x = g; const q = pan ?? lado; if (q && ac.createStereoPanner) { x = ac.createStereoPanner(); x.pan.value = q; g.connect(x); } x.connect(seco); x.connect(eco); }
function tone(f0, f1, d, type = "square", v = 0.5, at = 0, to, pan) { if (!ac || opts.sfx <= 0) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); out(g, pan, to); o.start(t); o.stop(t + d + 0.01); }
let nb = null;
function white() { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } return nb; }
/** Ruido filtrado. Con f1 el filtro se desliza, y suena a soplido. */
function noise(d, f = 1200, v = 0.6, at = 0, q = 0.7, f1 = 0) { if (!ac || opts.sfx <= 0) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = white(); b.type = "bandpass"; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + d); b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (f1 ? d * 0.3 : 0.003)); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(b).connect(g); out(g); s.start(t, Math.random()); s.stop(t + d + 0.01); }
const many = (n, gap, f) => { for (let i = 0; i < n; i++) f(i, i * gap + rnd() * gap * 0.5); };
const FX = {
  mover: () => tone(700, 900, 0.04, "square", 0.25), ok: () => { tone(880, 880, 0.05); tone(1320, 1320, 0.08, "square", 0.4, 0.05); }, no: () => tone(200, 150, 0.14, "square", 0.4), tope: () => tone(130, 90, 0.09, "triangle", 0.8), puerta: () => { noise(0.12, 500, 0.7); tone(200, 400, 0.12, "triangle", 0.5); }, salto: () => tone(300, 700, 0.16, "square", 0.3), pasto: () => { noise(0.09, 3000, 0.2, 0, 0.7, 4600); noise(0.06, 2200, 0.12, 0.05); }, nieve: () => { noise(0.05, 2600, 0.16, 0, 1.5); noise(0.05, 1700, 0.12, 0.04, 1.5); }, piedra: () => { tone(170, 90, 0.035, "triangle", 0.22); noise(0.03, 1300, 0.08); },
  golpe: () => { noise(0.14, 900, 1); tone(220, 50, 0.16, "sine", 1.1); tone(220, 60, 0.1, "square", 0.35); }, super: () => { noise(0.3, 700, 1.3); tone(320, 34, 0.34, "sine", 1.3); tone(320, 40, 0.2, "sawtooth", 0.5); noise(0.12, 3200, 0.6, 0.02); }, debil: () => { noise(0.08, 1500, 0.5); }, caida: () => { tone(500, 60, 0.5, "square", 0.5); }, sube: () => { for (let i = 0; i < 4; i++) tone(400 + i * 160, 500 + i * 160, 0.08, "square", 0.3, i * 0.06); }, baja: () => { for (let i = 0; i < 4; i++) tone(900 - i * 160, 800 - i * 160, 0.08, "square", 0.3, i * 0.06); },
  lanzar: () => { tone(300, 1200, 0.25, "triangle", 0.4); noise(0.22, 900, 0.4, 0, 1, 3000); }, abrir: () => { noise(0.2, 4000, 0.5); tone(1200, 300, 0.2, "square", 0.3); }, rebote: () => tone(260, 160, 0.09, "triangle", 0.9), clic: () => { tone(1500, 1500, 0.03, "square", 0.4); tone(1000, 1000, 0.05, "square", 0.4, 0.05); }, alerta: () => { tone(900, 900, 0.07, "square", 0.6); tone(1350, 1350, 0.18, "square", 0.6, 0.08); }, romper: () => { noise(0.3, 400, 1.2); noise(0.15, 2000, 0.6, 0.05); }, agua: () => noise(0.35, 900, 0.6), dinero: () => { tone(1500, 1500, 0.05); tone(2000, 2000, 0.1, "square", 0.4, 0.06); }, xp: () => tone(500, 1000, 0.3, "triangle", 0.25), guardar: () => { [660, 880, 1100, 1320].forEach((f, i) => tone(f, f, 0.1, "square", 0.3, i * 0.08)); }, pc: () => { tone(500, 500, 0.06); tone(750, 750, 0.06, "square", 0.4, 0.08); }, evo: () => tone(300, 900, 0.3, "sine", 0.4), trueno: () => { noise(0.12, 2400, 0.7); noise(1.8, 160, 1.6, 0.05, 0.5, 60); }, latido: () => { tone(880, 880, 0.07, "square", 0.16); tone(660, 660, 0.09, "square", 0.14, 0.12); },
  // Un sonido propio para los ataques de cada tipo
  t_normal: () => { noise(0.16, 700, 0.7, 0, 1, 1800); tone(240, 110, 0.16, "triangle", 0.7); }, t_fuego: () => { noise(0.65, 300, 1.2, 0, 0.6, 1300); many(8, 0.06, (i, t) => noise(0.03, 2600 + rnd() * 1800, 0.5, t, 3)); }, t_agua: () => { noise(0.6, 500, 0.9, 0, 0.8, 1500); many(7, 0.07, (i, t) => { const f = 400 + rnd() * 500; tone(f, f * 1.8, 0.07, "sine", 0.45, t); }); },
  t_planta: () => many(5, 0.08, (i, t) => { noise(0.1, 2400 + i * 300, 0.45, t, 1.2, 4600); tone(500 + i * 90, 700 + i * 90, 0.06, "triangle", 0.2, t); }), t_electrico: () => many(9, 0.045, (i, t) => { const f = 700 + rnd() * 1900; tone(f, f * (rnd() < 0.5 ? 0.4 : 1.7), 0.045, "sawtooth", 0.34, t); }), t_hielo: () => many(6, 0.07, (i, t) => { const f = [2093, 2637, 3136, 3951, 3136, 4186][i]; tone(f, f, 0.3, "sine", 0.28, t); noise(0.04, 6000, 0.25, t, 2); }),
  t_heroico: () => { noise(0.08, 1800, 0.8); tone(180, 45, 0.22, "sine", 1.2, 0.02); noise(0.1, 500, 0.9, 0.12); tone(150, 40, 0.2, "sine", 1, 0.13); }, t_veneno: () => many(8, 0.07, (i, t) => { const f = 160 + rnd() * 160; tone(f, f * 2.1, 0.08, "sine", 0.55, t); noise(0.05, 700, 0.2, t, 3); }), t_tierra: () => { noise(0.75, 130, 1.8, 0, 0.6, 70); tone(70, 34, 0.6, "sine", 1.1); many(5, 0.09, (i, t) => noise(0.07, 500, 0.6, t)); },
  t_volador: () => { noise(0.4, 600, 0.9, 0, 1.6, 3400); noise(0.34, 3000, 0.6, 0.2, 1.6, 700); }, t_cosmico: () => { [523, 784, 1046, 1568].forEach((f, i) => { tone(f, f * 1.02, 0.5, "sine", 0.3, i * 0.06); tone(f * 1.007, f, 0.5, "sine", 0.22, i * 0.06); }); }, t_sombra: () => { tone(210, 55, 0.7, "sawtooth", 0.34); tone(217, 52, 0.7, "sawtooth", 0.3); noise(0.6, 900, 0.35, 0, 4, 200); }, t_metal: () => { for (const [f, v] of [[830, 0.4], [1377, 0.3], [2210, 0.24], [3170, 0.16]]) tone(f, f * 0.995, 0.55, "sine", v); noise(0.05, 4200, 0.6); },
};
export const sfx = (n) => FX[n]?.();
/** Grito de una especie: dos o tres sílabas con timbre, temblor y altura propios. */
export function cry(id, low) {
  if (!ac || opts.sfx <= 0) return; const s = sp(id); let h = s.no * 2654435761 >>> 0; const r = () => ((h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0) % 1000) / 1000; for (let i = 0; i < 3; i++) r();
  const b = (900 - Math.min(700, s.st.reduce((a, c) => a + c, 0) * 1.1 - 200)) * (0.7 + r() * 0.6) * (low ? 0.6 : 1), n = 2 + Math.floor(r() * 3), w = ["sawtooth", "square", "triangle"][r() * 3 | 0], mul = [1.5, 2, 1.01, 0.5][r() * 4 | 0], shake = 14 + r() * 40, rough = r(); let t = ac.currentTime + 0.01;
  const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = "lowpass"; f.Q.value = 3 + r() * 5; g.gain.value = 0; f.connect(g); out(g);
  for (let i = 0; i < n; i++) {
    const d = (0.09 + r() * 0.2) * (i === n - 1 ? 1.5 : 1) * (low ? 1.4 : 1), a = b * (0.75 + r() * 0.8), z = a * (low ? 0.45 : 0.55 + r() * 0.9), l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = shake; lg.gain.value = a * 0.05 * (0.4 + rough); l.connect(lg); l.start(t); l.stop(t + d);
    for (const [q, ty, v] of [[1, w, 1], [mul, "square", 0.35]]) { const o = ac.createOscillator(), og = ac.createGain(); o.type = ty; og.gain.value = v; lg.connect(o.frequency); o.frequency.setValueAtTime(a * q, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, a * q * 1.18), t + d * 0.25); o.frequency.exponentialRampToValueAtTime(Math.max(30, z * q), t + d); o.connect(og).connect(f); o.start(t); o.stop(t + d); }
    f.frequency.setValueAtTime(a * 2, t); f.frequency.linearRampToValueAtTime(a * 6, t + d * 0.3); f.frequency.linearRampToValueAtTime(a * 1.6, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42, t + 0.015); g.gain.setValueAtTime(0.42, t + d * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + d); if (rough > 0.55) noise(d, a * 3, 0.22, t - ac.currentTime, 2); t += d * 1.02;
  }
}
