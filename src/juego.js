// Lo propio de este juego que el motor necesita saber. Cada juego de la serie tiene su versión de este archivo (ver freemon2/).
export const JUEGO = {
  id: "freemon", clave: "freemon.partida", // nombre de la partida en el navegador: no se comparte entre juegos
  luces: "Medallas", carnet: "CARNET DE ENTRENADOR", region: "Región de Liria",
  inicio: { map: "cuarto", x: 4, y: 5, d: 0, door: ["albor", 6, 8] }, // dónde empieza una partida nueva
  casa: { map: "casa_j", x: 6, y: 4, dir: "r", door: ["albor", 6, 9, 0], t: "¡Ay, corazón! Descansá un ratito. Tus FreeMon ya están bien." }, // adónde se vuelve sin haber pasado por un Centro
  // Mapa de la región: ciudades, caminos, dónde se ve cada ruta y cómo es el terreno
  TOWNS: { albor: [52, 128], sauce: [52, 104], roble: [52, 76], coral: [104, 82], voltaje: [104, 50], jacaranda: [70, 50], bruma: [70, 24], forja: [150, 42], nevada: [152, 18], cenit: [196, 34], meseta: [210, 20] },
  ROADS: [["albor", "sauce"], ["sauce", "roble"], ["roble", "coral"], ["coral", "voltaje"], ["voltaje", "jacaranda"], ["jacaranda", "bruma"], ["bruma", "forja"], ["forja", "nevada"], ["nevada", "cenit"], ["cenit", "meseta"]],
  POS: { ruta1: [52, 116], ruta2: [52, 94], bosque: [52, 86], ruta3: [78, 80], ruta4: [104, 68], tunel: [104, 60], ruta5: [87, 50], ruta6: [70, 37], ruta7: [110, 33], ruta8: [151, 30], ruta9: [174, 24], ruta10: [203, 26] },
  terreno: {
    barco: "bruma", tierra: [[84, 104, 0.9], [30, 90, 0.8], [180, 44, 1], [168, 40, 1], [30, 60, 0.7]], volcan: [138, 28],
    bioma: (x, y) => { if (x > 132 && x < 184 && y < 23) return 3; if (x > 134 && x < 172 && y < 46) return 2; if (Math.hypot(x - 60, y - 88) < 13 || Math.hypot(x - 66, y - 26) < 18) return 1; if (x > 180) return 4; return 0; }, // 0 pasto, 1 bosque, 2 sierra, 3 nieve, 4 menta
  },
  objetos: {}, cambios: {}, tipos: {}, habilidades: {}, // tipos y habilidades que solo existen en este juego (ver FreeMon 2)
  // Ganchos que este juego no usa
  condicion: () => true, // si se cumple la condición `si` de una evolución
  nivel: (lv) => lv, // nivel con el que aparece un FreeMon rival o salvaje
  especie: (id) => id, // especie que aparece a cierto nivel
  clima: () => null, // cómo está un lugar según la historia
  dibujar: null, hablar: null, ve: null, marca: null, imagenes: [],
};
