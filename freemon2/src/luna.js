// La luna de verdad: qué fase hay hoy. De eso depende en qué se convierte Selenewt.
import { G } from "./core.js";

const MES = 29.530588853, NUEVA = Date.UTC(2000, 0, 6, 18, 14) / 864e5; // días entre lunas nuevas y una luna nueva conocida
/** Punto del ciclo: 0 es luna nueva, 0.5 luna llena. `G.luna` lo fuerza al probar. */
export function fase(t = Date.now()) { if (G.luna !== undefined) return G.luna; const d = (t / 864e5 - NUEVA) / MES; return d - Math.floor(d); }
/** Parte iluminada, de 0 a 1. */
export const brillo = (f = fase()) => (1 - Math.cos(f * 2 * Math.PI)) / 2;
export const llena = () => brillo() >= 0.5;
export const condicion = (c) => c === "luna_llena" ? llena() : c === "luna_nueva" ? !llena() : true;
export function nombreFase(f = fase()) { const b = brillo(f); return b > 0.97 ? "luna llena" : b < 0.03 ? "luna nueva" : f < 0.5 ? (b < 0.5 ? "una luna finita que crece" : "una luna grande que crece") : b < 0.5 ? "una luna finita que se achica" : "una luna grande que se achica"; }
/** Días que faltan para que cambie de grande a chica, o al revés. */
export function cambia(f = fase()) { const p = [0.25, 0.75, 1.25].find((x) => x > f); return Math.max(1, Math.ceil((p - f) * MES)); }
