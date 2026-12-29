// FreeMon 2: lo que el motor necesita saber de este juego. Los ganchos que usan la partida se completan en ganchos.js.
export const JUEGO = {
  id: "freemon2", clave: "freemon2.partida", // aparte de la de FreeMon: los dos juegos pueden vivir en el mismo sitio
  luces: "Faros", carnet: "CREDENCIAL DE LA OFICINA", region: "Región de Austra",
  inicio: { map: "oficina", x: 1, y: 7, d: 2, door: ["cruce", 11, 14] },
  casa: { map: "oficina", x: 5, y: 5, dir: "u", door: ["cruce", 11, 14, 0], t: "Inés: Te trajo un vecino en carretilla. Ya curé a tu equipo. Sentate un minuto. Un minuto, dije." },
  TOWNS: { cruce: [118, 84], raigal: [72, 78], murmullo: [34, 64], candil: [164, 92], balanza: [206, 100], dinamo: [112, 114], fragua: [134, 132], siestal: [118, 54], ultima: [104, 20] },
  ROADS: [["cruce", "raigal"], ["raigal", "murmullo"], ["cruce", "candil"], ["candil", "balanza"], ["cruce", "dinamo"], ["dinamo", "fragua"], ["cruce", "siestal"], ["siestal", "ultima"]],
  POS: { monte: [96, 82], turbera: [53, 72], costa: [141, 88], mar: [186, 98], pampa: [115, 100], canadon: [122, 124], vega: [118, 70], helado: [111, 37], cero: [134, 72], origen2: [134, 72], crater: [130, 122] },
  terreno: {
    barco: "candil", tierra: [[90, 60, 0.9], [60, 92, 0.8], [140, 70, 0.9], [150, 118, 0.8], [90, 104, 0.8], [130, 34, 0.7], [90, 30, 0.7], [204, 102, 0.8]], volcan: [142, 108],
    bioma: (x, y) => { if (y < 38) return 3; if (x < 88 && y > 44) return 1; if (y > 104) return 2; if (Math.hypot(x - 118, y - 56) < 16) return 4; return 0; },
  },
  imagenes: ["cosas"],
  caras: { Bento: "bombero", Remo: "pescador", Ohm: "cientifica", Melisa: "florista", Silencio: "monje", "Juez Fiel": "mago", Fiscal: "empresario", Nahuel: "discipulo", Amparo: "modelo", Alma: "moza", Cruz: "soldado", Mecha: "umbra", "Fósforo": "umbra", Lola: "nena", Evaristo: "coleccionista", Inspector: "soldado", Eusebio: "capitan", Obrero: "minero", Mora: "nena", Dora: "abuela", "Simón": "nene", Chola: "abuela", Cata: "nena", Perla: "modelo", "Nélida": "abuela", Tuca: "nene", Lucho: "nene", Emi: "nena", Teo: "nene" },
  nivel: (lv) => lv, especie: (id) => id, clima: () => null, dibujar: null, hablar: null, ve: null, marca: null,
};
