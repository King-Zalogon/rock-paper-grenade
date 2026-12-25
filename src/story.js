// Guion: cada función corresponde a un `sc` de los mapas. Reciben el personaje (o null) y corren dentro de World.script.
import { D, itemInfo, sp } from "./data.js";
import { G, H, W, ctx, drop, flush, btn, push, tween, wait } from "./core.js";
import { backdrop, box, icon, mon, rect, shade, text, trainer, white } from "./gfx.js";
import { evolution, heal, makeMon, maxHp, name, newMove, pick } from "./mon.js";
import { cry, jingle, music, sfx } from "./audio.js";
import { evolveScene, forgetScreen, nameMon, partyScreen, pcScreen, shop, showMon } from "./menus.js";
import { GYMS, addMon, flag, give, has, healAll, save, setFlag } from "./state.js";
import { ask, menu, say, yes } from "./ui.js";


let w; // el mundo
export const useWorld = (x) => { w = x; };
const S = () => G.S;
const el = () => S().g === "chica" ? "a" : "o";

// ---------- Ayudas ----------
async function gift(id, n = 1, intro) { if (intro) await say(intro); give(id, n); jingle("objeto"); await say(`¡{J} recibió ${n > 1 ? n + " × " : ""}${itemInfo(id).n}!`); }
/** Regalo de una sola vez: si ya lo dio, dice `after`. */
async function once(f, intro, id, n, after) { if (flag(f)) return say(after); await gift(id, n, intro); setFlag(f); if (after) await say(after); }
async function go(e, path, n = 14) { for (const d of path) await w.walk(e, d, n); }
async function me(path, n = 14) { for (const d of path) await w.stepTo(d, n); }
/** Camina hasta quedar pegado a quien juega (primero en vertical o en horizontal). */
async function approach(e, vertical = true) { const t = S(); for (let k = 0; k < 24; k++) { const dx = t.x - e.x, dy = t.y - e.y; if (Math.abs(dx) + Math.abs(dy) <= 1) break; const v = dy > 0 ? "d" : "u", h = dx > 0 ? "r" : "l"; await w.walk(e, vertical ? (dy ? v : h) : (dx ? h : v), 10); } faceMe(e); }
function faceMe(e) { const t = S(), dx = t.x - e.x, dy = t.y - e.y; e.d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : dy > 0 ? "d" : "u"; w.dir = { u: "d", d: "u", l: "r", r: "l" }[e.d]; }
async function vanish(...ids) { await w.fadeTo(1); for (const i of ids) { const e = w.ent(i); if (e) e.gone = true; } await wait(6); await w.fadeTo(0); }
const push1 = async (d) => { await w.stepTo(d, 14); };
function starterLine() { const L = ["anoleaf", "agnite", "kroki"]; return L[(L.indexOf(S().starter) + 1) % 3]; }
/** Especie de una línea a cierto nivel. */
function grown(id, lv) { let e; while ((e = (sp(id).evo || []).find((x) => x.lv && x.lv <= lv))) id = e.to; return id; }
const team = (...L) => L.map(([id, lv, mv]) => [grown(id, lv), lv, mv]);


async function leader(n, k, o) {
  const f = "m" + k; if (flag(f)) return say(o.after);
  await say(o.intro); await w.duel({ c: "Líder", n: o.n, p: o.team, l: o.lose, pay: 100 }, n.n.s, { ai: 2, potions: k < 3 ? 1 : 2, music: "lider", boss: true, iv: 8 + k * 2 });
  setFlag(f); jingle("medalla"); await say(`¡{J} recibió la Medalla ${GYMS[k - 1]} de manos de ${o.n}!`); await say(o.badge); await gift("tm:" + o.tm, 1, "Llevate también este disco."); if (o.hint) await say(o.hint);
}
const tip = (k, a, b) => async () => say(flag("m" + k) ? b : a);

// ---------- Escenas ----------
export const Story = {
  // Pueblo Albor
  async alto_ruta() { await say("¡Eh, esperá! ¡No salgas!"); await say("Al pasto alto no se va sin un FreeMon.|La profesora Ceibo te estaba buscando. El laboratorio es el edificio blanco, al sur."); await push1("d"); },
  async mama() { if (!flag("starter")) return say("¡Buen día, {J}! La profesora Ceibo te espera en su laboratorio, abajo del camino.|¡Y peinate un poco antes de salir!"); if (!flag("mama_plata")) { setFlag("mama_plata"); S().money += 1000; await say("¡Ay, tu primer FreeMon! ¡Qué emoción!|Tomá, unos pesitos para el viaje. ¡No los gastes todos en figuritas!"); sfx("dinero"); await say("¡{J} recibió $1000!"); } await w.fadeTo(1); healAll(); jingle("curar"); await wait(70); await w.fadeTo(0); await say(flag("campeon") ? `¡Mi campe${S().g === "chica" ? "ona" : "ón"}! Descansá todo lo que quieras.` : "¡Listo! Tus FreeMon y vos ya están como nuevos. ¡Mandá una postal!"); },
  async profe() {
    if (!flag("starter")) return say("¡{J}! ¡Por fin! Te presento a tres amigos que buscan compañía.|Están en las cápsulas de la mesa. Acercate, miralos y elegí con el corazón.");
    if (flag("campeon")) { const n = Object.keys(S().dex.own).length; if (n >= 245 && !flag("dex_full")) { setFlag("dex_full"); await say("No lo puedo creer... ¡Completaste la FreeDex! ¡Las 245 especies!"); return gift("pepita", 5, "Este premio es poco para lo que lograste."); } return say(`Llevás ${n} especies atrapadas de 245.${flag("yiinaang_ok") ? "" : "|En una isla de la Ruta 7 hay una cueva que ahora está abierta. Algo muy antiguo te está esperando."}`); }
    const n = Object.keys(S().dex.own).length; for (const [k, id, c] of [[10, "supercapsula", 5], [30, "caramelo", 2], [60, "medallon", 1], [100, "capsula_maestra", 1]]) if (n >= k && !flag("premio" + k)) { setFlag("premio" + k); await gift(id, c, `¡Ya atrapaste ${k} especies! Esto es para vos.`); return; }
    await say(`Llevás ${n} especies atrapadas. ¡Seguí así!|${n < 100 ? `Cuando llegues a ${[10, 30, 60, 100].find((k) => n < k)} te doy un premio.` : "¡Sos una leyenda viviente!"}`);
  },
  async rival_lab() { await say("{R}: ¡{J}! ¡Llegaste último, como siempre!|Dale, elegí vos primero. Total, el mío va a ser mejor."); },
  async inicial(id) {
    const s = sp(id), T = { anoleaf: "de planta, tranquilo y fiel", agnite: "de fuego, inquieto y valiente", kroki: "de agua, travieso y duro" }[id];
    if (!await showMon(id, () => yes(`Es ${s.n}, ${T}. ¿Te quedás con ${s.n}?`))) return;
    S().starter = id; setFlag("starter"); setFlag("dex"); give("dex"); give("mapa"); const m = makeMon(id, 5, { sh: 0, iv: 24 }); jingle("captura"); await say(`¡{J} recibió a ${s.n}!`); await nameMon(m); addMon(m);
    const other = starterLine();
    await say(`{R}: ¡Entonces yo me quedo con ${sp(other).n}!`); jingle("objeto"); await say(`¡{R} recibió a ${sp(other).n}!`);
    await say("Profesora Ceibo: ¡Hermosa elección! Tomá también esto."); await gift("capsula", 5); await say("La FreeDex anota sola cada especie que ves y atrapás. Hay 245 en toda Liria.|Mi sueño es completarla... ¡y el de ustedes, llegar a la Liga! Para eso hacen falta ocho medallas.|La primera está en Ciudad Roble, al norte. ¡Buen viaje!");
  },
  inicial_anoleaf: () => Story.inicial("anoleaf"), inicial_agnite: () => Story.inicial("agnite"), inicial_kroki: () => Story.inicial("kroki"),
  async salir_lab() {
    const r = { n: { s: "rival" }, map: "lab", x: 6, y: 5, d: "d", px: 0, py: 0, f: 1 }; w.list("lab").push(r); sfx("alerta"); await say("{R}: ¡Pará, {J}! ¿A dónde vas tan rápido?"); await approach(r); await say("{R}: ¡Probemos a nuestros FreeMon! ¡Acá y ahora!");
    const b = await w.duel({ c: "Rival", n: S().rival, p: [[starterLine(), 5]], l: "¡¿Qué?! ¡Pero si el mío era más lindo!", pay: 40 }, "rival", { ai: 1, iv: 6, soft: true, music: "batalla" }); setFlag("rival1");
    await say(b.result === "win" ? "{R}: ¡Bah, suerte de principiante! Voy a entrenar y vas a ver.|¡Nos vemos en el camino!" : "{R}: ¡Ja! ¡Gané! Entrená un poco, {J}.|¡Nos vemos en el camino!"); healAll(); await go(r, S().x === 6 ? "rdd" : "ldd", 10).catch(() => {}); r.gone = true; await say("Profesora Ceibo: Qué energía tiene... Ya curé a tu FreeMon. ¡Suerte, {J}!");
  },
  // Rutas y pueblos
  muestra: () => once("muestra", "¡Hola! Trabajo en la tienda de Villa Sauce. ¡Muestra gratis!", "pocion", 2, "Con una poción se recuperan 20 PS. ¡Pasá por la tienda cuando quieras!"),
  regalo_repartir: () => once("repartir", "Mi marido inventó este aparatito para que todo el equipo aprenda junto. ¡Llevate uno!", "repartir", 1, "Con el Repartidor, los FreeMon que no pelean también ganan experiencia. Usalo desde la mochila si querés apagarlo."),
  async umbra_bosque() {
    const a = w.ent("ub1"), b = w.ent("ub2"); await w.emote(a); await say("Recluta: ¡Eh! ¿Vos qué mirás?|Umbra Energía necesita los apuntes de este viejito. ¡Circulá!"); await approach(a, false); await w.duel({ c: "Recluta Umbra", n: "", p: [["noctula", 8], ["pickoon", 8]], l: "¡Me ganó alguien que recién empieza!", pay: 30 }, "umbra");
    await say("Recluta: ¡Vámonos! ¡El jefe Nox se va a enterar de esto!"); setFlag("bosque_ok"); a.gone = b.gone = false; await vanish("ub1", "ub2"); await say("Científico: ¡Gracias! Estudio los eclipses, y esa gente quería mis notas.|¿Para qué querrá una empresa de energía saber cuándo se apaga el sol?"); await gift("supercapsula", 3, "Tomá, te las ganaste."); setFlag("cient");
  },
  async cient_bosque() { await say(flag("bosque_ok") ? "Hay leyendas sobre dos guardianes: Mingdyn, el del sol, y Lunight, la de la luna.|Y cuentan que cuando los dos se apagan, despierta un tercero." : "¡Ayuda! ¡Estos dos no me dejan en paz!"); },
  guardia_roble: () => say("El camino a la Ruta 3 está cortado hasta que haya alguien fuerte que lo recorra.|Ganale a Roco, el líder del gimnasio, y te dejamos pasar."),
  async machete() { if (!flag("m1")) return say("Soy hachero. Si le ganás a Roco vení a verme. Tengo una herramienta para gente con agallas."); await once("machete", "¡La Medalla Raíz! ¡Bien ahí! Tomá, a mí ya me sobra.", "machete", 1, "Hablale a un arbusto finito que tape el paso y el machete hace el resto."); },
  async rival2() {
    const r = w.ent("r2"); await w.emote(r); await approach(r, false); await say("{R}: ¡{J}! ¿Ya tenés la primera medalla? Yo la gané ayer. Con una mano.|¡Mostrame qué aprendiste!");
    await w.duel({ c: "Rival", n: S().rival, p: team(["elofly", 12], ["rockitten", 12], [starterLine(), 15]), l: "¡Grrr! ¡Estaba calentando!", pay: 45 }, "rival", { ai: 2 }); setFlag("rival2"); await say("{R}: Está bien, está bien. En Puerto Coral hay un capitán que usa agua.|Y ojo con los de violeta. Me quisieron robar a mi compañero. ¡A mí!"); await vanish("r2");
  },
  cana: () => once("cana", "Me voy a jubilar de la pesca. ¿Te interesa mi caña vieja?", "cana", 1, "Parate frente al agua y usá la caña desde la mochila. ¡Paciencia!"),
  guardia_coral: () => say("Hacia el norte está el Túnel Eco, y es peligroso. Volvé con la medalla del capitán Marino."),
  async trade(f, want, get, lv, who) {
    if (flag(f)) return say("¡Estamos felices los dos! ¿Vos también con el tuyo?"); if (!await yes(`¿Tenés un ${sp(want).n}? Te lo cambio por mi ${sp(get).n}.`)) return say("Bueno, si conseguís uno, avisame."); const i = await partyScreen({ mode: "elegir", title: "INTERCAMBIO" }); if (i < 0) return; const m = S().party[i]; if (m.s !== want) return say(`Eso no es un ${sp(want).n}...`);
    S().party[i] = makeMon(get, Math.max(m.lv, lv), { ot: who, iv: 22 }); S().dex.seen[get] = 2; S().dex.own[get] = 1; setFlag(f); jingle("captura"); await showMon(get, () => say(`¡{J} cambió a ${name(m)} por ${sp(get).n}!`)); await say("¡Cuidalo mucho!");
  },
  cambio1: () => Story.trade("cambio1", "scarlant", "cowpignon", 14, "Nélida"), cambio2: () => Story.trade("cambio2", "rosarin", "ruffalo", 26, "Milagros"), cambio3: () => Story.trade("cambio3", "corvix", "yamada", 32, "Teo"),
  async regalo_piedra() { if (flag("piedra")) return say("Vivipere y otras especies cambian con piedras. Las venden en las tiendas de las ciudades grandes."); const k = await ask("Colecciono piedras evolutivas. Me caíste bien: elegí una.", ["Fuego", "Agua", "Hoja", "Trueno"], { force: true }); await gift(["p_fuego", "p_agua", "p_hoja", "p_trueno"][k]); setFlag("piedra"); },
  // Umbra en el Túnel Eco
  async vera1() {
    const v = w.ent("vera1"); await w.emote(v); v.d = "l"; await say("Vera: Así que vos sos quien nos molesta en el bosque y en el túnel.|Soy Vera, mano derecha del jefe Nox. Buscábamos una reliquia antigua, pero acá solo hay piedras.|Ya que estás... ¡sacame el aburrimiento!"); await approach(v, false);
    await w.duel({ c: "Admin Umbra", n: "Vera", p: team(["vamporm", 20], ["uneye", 21]), l: "Interesante. Muy interesante.", pay: 70 }, "admin", { ai: 2, potions: 1, boss: true, music: "umbra", iv: 8 }); setFlag("tunel_ok"); await say("Vera: Guardá esas fuerzas, {J}. Cuando el cielo se apague las vas a necesitar.|¡Nos vamos!"); await vanish("vera1", "vu1", "vu2", "vu3");
  },
  guardia_volt: () => say(flag("usina_ok") ? "El camino al oeste se abre con la medalla del Dr. Voltio. ¡Ya hay luz, el gimnasio está abierto!" : "Sin luz no andan los semáforos y nadie sale de la ciudad. Alguien tendría que revisar la usina."),
  async tragamonedas() { // ¿Quién es ese FreeMon?
    if (!await yes("¡Bienvenido a «¿Quién es ese FreeMon?»! Cinco siluetas, un premio por acierto. ¿Jugamos?")) return say("¡Te lo perdés!"); let ok = 0;
    for (let i = 0; i < 5; i++) { const L = []; while (L.length < 3) { const s = pick(D.species); if (!L.includes(s)) L.push(s); } const t = pick(L); let dark = true; const l = push({ draw() { backdrop("#e05048", "#d04038"); ctx.fillStyle = "#fff8c0"; for (let k = 0; k < 12; k++) { ctx.beginPath(); ctx.moveTo(70, 66); ctx.arc(70, 66, 130, k * Math.PI / 6 + G.t / 200, k * Math.PI / 6 + G.t / 200 + 0.24); ctx.fill(); } mon(t.id, 38, 34, { dark }); } }); const k = await ask("¿Quién es ese FreeMon?", L.map((s) => s.n), { force: true }); dark = false; cry(t.id); const win = L[k] === t; if (win) ok++; sfx(win ? "ok" : "no"); await say(win ? `¡Correcto! ¡Es ${t.n}!` : `¡Uh! Era ${t.n}.`); drop(l); }
    if (ok) { S().money += ok * 150; sfx("dinero"); await say(`¡${ok} de 5! Ganaste $${ok * 150}.`); } if (ok === 5 && !flag("quiz")) { setFlag("quiz"); await gift("caramelo", 3, "¡Puntaje perfecto! ¡Premio especial!"); }
  },
  async recordador() {
    if (!await yes("Recuerdo todo lo que los FreeMon olvidan. ¿Querés que uno recupere un ataque?")) return say("Nada se pierde del todo."); const i = await partyScreen({ mode: "elegir", title: "RECORDAR" }); if (i < 0) return; const m = S().party[i], L = [...new Set(sp(m.s).ls.filter(([l, k]) => l <= m.lv && !m.mv.some((v) => v.id === k)).map(([, k]) => k))]; if (!L.length) return say(`${name(m)} no olvidó nada.`);
    const k = await menu([...L.map((x) => D.moves[x].n), "Nada"], { rows: 8 }); if (k < 0 || k >= L.length) return; if (m.mv.length < 4) m.mv.push(newMove(L[k])); else { const j = await forgetScreen(m, L[k]); if (j < 0) return; m.mv[j] = newMove(L[k]); } jingle("nivel"); await say(`¡${name(m)} recordó ${D.moves[L[k]].n}!`);
  },
  async vera2() {
    const v = w.ent("vera2"); await w.emote(v); await say("Vera: ¿Otra vez vos? Esta usina alimenta algo mucho más grande que una ciudad.|¡No voy a dejar que la apagues!"); await approach(v);
    await w.duel({ c: "Admin Umbra", n: "Vera", p: team(["vamporm", 24], ["babysnitch", 24], ["cackleen", 24], ["uneye", 26]), l: "¡Otra vez! ¿Cómo hacés?", pay: 70 }, "admin", { ai: 2, potions: 1, boss: true, music: "umbra", iv: 16 }); setFlag("usina_ok"); await say("Vera: Quedate con la usina. Ya juntamos la energía que necesitábamos.|Ahora falta lo importante: las reliquias. Chau, chau."); await vanish("vera2"); await say("¡La luz volvió a Ciudad Voltaje!");
  },
  async tabla() { if (!flag("m4")) return say("¡Surfeo desde los cinco! Si le ganás a Flora, te regalo una de mis tablas."); await once("tabla", "¡La Medalla Pétalo! Promesa es promesa.", "tabla", 1, "Hablale al agua y la tabla se usa sola. ¡Cuidado con las olas!"); },
  async guarderia() {
    const c = S().care; if (!c) { if (S().party.length < 2) return say("Cuido FreeMon ajenos. Si alguna vez tenés más de uno, pasá."); if (!await yes("¿Querés que te cuide un FreeMon? Va a crecer mientras caminás.")) return say("Cuando quieras, corazón."); const i = await partyScreen({ mode: "elegir", title: "GUARDERÍA" }); if (i < 0) return; const m = S().party[i]; if (!S().party.some((q) => q !== m && q.hp > 0)) return say("¡No te podés quedar sin nadie que te defienda!"); S().party.splice(i, 1); m.lv0 = m.lv; heal(m); S().care = m; return say(`¡Voy a cuidar muy bien a ${name(m)}!`); }
    const n = c.lv - c.lv0, p = 100 + n * 100; if (!await yes(`¡${name(c)} creció ${n} ${n === 1 ? "nivel" : "niveles"}! ¿Te lo llevás? Son $${p}.`)) return say("Acá está de maravillas."); if (S().party.length >= 6) return say("Ya tenés seis en el equipo. Hacé lugar primero."); if (S().money < p) return say("Uy, no te alcanza. No hay apuro."); S().money -= p; delete c.lv0; c.hp = maxHp(c); S().party.push(c); S().care = null; sfx("dinero"); await say(`¡${name(c)} volvió con vos!`); const to = evolution(c); if (to) await evolveScene(c, to);
  },
  guardia_jaca: () => say("La Ruta 6 está llena de hojas y de FreeMon fuertes. Con la medalla de Flora podés pasar."),
  async silbato() { if (!flag("torre_ok")) return say("...(señala la torre y se tapa los oídos)."); await once("silbato", "La torre descansa gracias a vos. Un ninja paga sus deudas.", "silbato", 1, "Soplalo desde la mochila y un ave te lleva volando a cualquier ciudad que hayas visitado."); },
  async rival3() {
    const r = w.ent("r3"); await w.emote(r); await say("{R}: ...¿{J}? Ah, sos vos. Pensé que eras un fantasma.|Vine a despedirme de un amigo que descansa acá. No le cuentes a nadie.|Y para que se me pase la tristeza... ¡un combate!"); await approach(r, false);
    await w.duel({ c: "Rival", n: S().rival, p: team(["elofly", 32], ["rockitten", 31], ["foxfire", 31], [starterLine(), 34]), l: "Gracias. Lo necesitaba.", pay: 60 }, "rival", { ai: 2, potions: 1, iv: 16 }); setFlag("rival3"); healAll(); jingle("curar"); await say("{R}: Curé a tus FreeMon. Hay gente de Umbra arriba, con Elvira. ¡Ganales por mí!"); await vanish("r3");
  },
  async torre() {
    const a = w.ent("tu1"), b = w.ent("tu2"), e = w.ent("tel"); a.d = b.d = "d"; await say("Elvira: ¡Jijiji! Llegaron visitas. Estos dos quieren llevarse la Reliquia de la Luna.|Yo tengo las manos ocupadas calmando espíritus. ¿Me das una mano, criatura?");
    await approach(a); await w.duel({ c: "Recluta Umbra", n: "", p: team(["vamporm", 33], ["babysnitch", 33]), l: "¡Los espíritus te ayudaron! ¡Trampa!", pay: 40 }, "umbra"); await approach(b); await w.duel({ c: "Recluta Umbra", n: "", p: team(["cairfrey", 33], ["trapsnap", 33], ["noctula", 34]), l: "¡Me agarró un escalofrío!", pay: 40 }, "umbra");
    await say("Recluta: ¡Ja! ¡Mientras peleabas, Vera ya se llevó la reliquia! ¡A Ciudad Forja!"); setFlag("torre_ok"); await vanish("tu1", "tu2"); e.gone = false; await say("Elvira: Ay, ay, ay. La tenían en la mochila todo el tiempo.|Los espíritus ya duermen. Te espero en mi gimnasio, criatura. ¡Jijiji!"); healAll(); jingle("curar"); await vanish("tel");
  },
  async guardia_origen() { await say("Esta es la Cueva del Origen. Adentro duerme algo que no conviene despertar.|Solo dejo pasar a quien haya ganado la Liga FreeMon."); },
  guardia_forja: () => say(flag("hq_ok") ? "El camino al norte es de alta montaña. Mostrame la medalla de Acerina y pasás." : "Con el lío de Umbra Energía no dejamos salir a nadie de la ciudad."),
  regalo_disco: () => once("disco", "¡El que se mueve, gana! Tomá mi disco favorito.", "tm:demolicion", 1, "Demolición parte metal, hielo y narices."),
  async nox1() {
    const n = w.ent("nox1"); await w.emote(n); await say("Nox: Llegaste lejos. Soy Nox, dueño de Umbra Energía.|Toda la vida me dijeron que el sol es gratis. ¡Gratis! ¿Sabés lo que se puede cobrar si el sol se apaga?|Con las dos reliquias voy a despertar un eclipse que no termine nunca."); await approach(n);
    await w.duel({ c: "Jefe Umbra", n: "Nox", p: team(["noctula", 37], ["trapsnap", 37], ["potturmeist", 38], ["hoarse", 38], ["cackleen", 40]), l: "¡Vera, la salida de emergencia!", pay: 120 }, "jefe", { ai: 2, potions: 2, boss: true, music: "lider", iv: 18 });
    setFlag("hq_ok"); setFlag("reliquias"); await say("Nox: Quedate con estas piedritas. Ya les saqué toda la energía que necesito.|El eclipse empieza en el Templo de Ciudad Cenit. ¡Mirá para arriba!"); await vanish("nox1", "nv"); await gift("reliquia_sol"); await gift("reliquia_luna"); await say("Las reliquias vibran apenas. Una señala el Monte Brasa y la otra, la Gruta Escarcha.");
    await say("Los FreeMon encerrados corren hacia la salida. ¡Los liberaste a todos!");
  },
  // Servicios
  async curar() {
    const s = S(); if ((await ask("¡Hola! Bienvenid" + el() + " al Centro FreeMon. ¿Curamos a tu equipo?", ["Sí, por favor", "No, gracias"])) !== 0) return say("¡Que tengas un lindo día!"); await say("Un momentito...", { auto: 10 }); const l = push({ draw() { box(20, 20, 52, 24); s.party.forEach((_, i) => { if (i < k) rect(27 + i * 7, 28, 5, 5, G.t % 16 < 8 && k >= s.party.length ? "#fff" : "#e84838"); }); } }); let k = 0; for (; k < s.party.length; k++) { sfx("clic"); await wait(14); } jingle("curar"); await wait(80); drop(l); healAll(); s.heal = s.door; await say("¡Listo! Tus FreeMon están en perfecto estado. ¡Volvé cuando quieras!");
  },
  async pc() { sfx("pc"); if (!S().party.length) return say("No tenés FreeMon guardados todavía."); await say("Se encendió la computadora.", { auto: 10 }); await pcScreen(); },
  tienda: () => shop(),
  // Legendarios
  async legend(id, lv, f, intro, need) {
    if (need && !has(need)) return say("Una presencia enorme duerme profundamente."); await say(intro); cry(id); await wait(20); const b = await w.battle({ foes: [makeMon(id, lv, { iv: 26 })], legend: true, music: "lider" }); if (b.result === "catch" || b.result === "win") { setFlag(f); if (b.result === "win") await say(`${sp(id).n} se fue volando... Quizás vuelva cuando ganes la Liga.`); }
  },
  mingdyn: () => Story.legend("mingdyn", 45, "mingdyn_ok", "La Reliquia del Sol arde en tus manos. ¡El guardián abre los ojos!", "reliquia_sol"), lunight: () => Story.legend("lunight", 48, "lunight_ok", "La Reliquia de la Luna brilla. ¡La guardiana de la noche te mira!", "reliquia_luna"),
  drokoro: () => Story.legend("drokoro", 53, "drokoro_ok", "¡Un rugido hace temblar la cueva entera!"),
  async yiinaang() { await Story.legend("yiinaang", 70, "yiinaang_ok", "Todo queda en silencio. La mitad del cielo y la mitad de la noche te observan a la vez."); if (flag("yiinaang_ok")) await say("La cueva quedó en calma. En algún lugar, la profesora Ceibo sonríe."); },
  guardia_nev: () => say("¡Brrr! Hacia el oeste hay tormenta. Con la medalla de Nieves te dejo pasar: es la prueba de que aguantás el frío."),
  async regalo_eskipup() { if (flag("eskipup")) return say("¿Cómo anda el cachorro? Acá los hermanitos preguntan por él."); if (!await showMon("eskipup", () => yes("Mi Houndice tuvo cachorros y no me alcanzan los sillones. ¿Adoptás un Eskipup?"))) return say("Bueno, pensalo."); setFlag("eskipup"); const m = makeMon("eskipup", 40, { iv: 26 }); jingle("captura"); await say("¡{J} recibió a Eskipup!"); await nameMon(m); const k = addMon(m); if (k > 0) await say(`Fue enviado a la caja ${k}.`); },
  async guardia_liga() { await say(flag("templo_ok") ? "Este camino lleva a la Liga. Faltan medallas: te esperamos con las ocho." : "¡El cielo se está oscureciendo! Nadie pasa hasta que se resuelva lo del templo."); },
  regalo_maestro: () => once("maestro", "Fui campeón hace cuarenta años. Esto me sobró de la última gran aventura.", "capsula_maestra", 1, "La Cápsula Maestra no falla nunca. Guardala para alguien muy, muy especial."),
  async fosil() {
    if (flag("fosil")) return say("El laboratorio de fósiles te agradece para siempre."); const L = ["metesaur", "coleorus", "uglip"]; const k = await ask("Revivimos criaturas de hace millones de años. Nos quedó una de más. ¿Cuál te llevás?", [...L.map((x) => sp(x).n), "Ninguna"]); if (k < 0 || k > 2) return say("Acá las guardamos."); setFlag("fosil"); const m = makeMon(L[k], 45, { iv: 28 }); jingle("captura"); await showMon(L[k], () => say(`¡{J} recibió a ${sp(L[k]).n}!`)); await nameMon(m); const c = addMon(m); if (c > 0) await say(`Fue enviado a la caja ${c}.`);
  },
  // Templo del Eclipse
  async vera3() {
    const v = w.ent("v3"); await w.emote(v); await say("Vera: No des un paso más. O sí... No sé.|Nox cambió. Ya no habla de dinero, habla solo con la oscuridad.|Ganame, {J}. Demostrame que vos sí podés pararlo."); await approach(v);
    await w.duel({ c: "Admin Umbra", n: "Vera", p: team(["vamporm", 46], ["uneye", 46], ["cairfrey", 46], ["babysnitch", 46], ["cackleen", 48]), l: "Eso era lo que necesitaba ver.", pay: 90 }, "admin", { ai: 2, potions: 2, boss: true, music: "umbra", iv: 14 }); setFlag("vera3"); healAll(); jingle("curar"); await say("Vera: Curé a tu equipo. Subí. El maestro Astor está con él.|Yo voy a sacar a los reclutas de acá. Se terminó Umbra."); await vanish("v3");
  },
  async nox2() {
    const n = w.ent("nox2"), a = w.ent("ast"); a.d = "r"; if (S().y > 5) await me("u".repeat(S().y - 5)); w.eclipse = 0; tween(120, (t) => { w.eclipse = t * 0.45; }); await say("El cielo se apaga. La luna tapa al sol y no se mueve."); await w.emote(n); n.d = "d"; await say("Nox: ¿Lo sentís? El silencio. Mingdyn y Lunight duermen, y sin ellos nada separa al día de la noche.|Astor: ¡{J}! ¡El eclipse se alimenta de su rencor! ¡Tenés que vencerlo!|Nox: ¡Que se apague todo!"); await approach(n);
    await w.duel({ c: "Jefe Umbra", n: "Nox", p: team(["noctula", 46], ["potturmeist", 46], ["hoarse", 46], ["trapsnap", 47], ["cackleen", 49]), l: "La luz... Me había olvidado de cómo era.", pay: 150 }, "jefe", { ai: 2, potions: 2, boss: true, music: "campeon", iv: 16 });
    setFlag("templo_ok"); await tween(90, (t) => { w.eclipse = 0.45 * (1 - t); }); w.eclipse = 0; music("final"); await say("¡El sol volvió a brillar sobre Liria!"); await say("Nox: Me voy a entregar. Alguien tiene que abrir las ventanas de ese edificio.|Astor: Nunca vi a nadie pelear así. Las estrellas hablaban de vos y yo no les creía.|Descansá y vení a mi gimnasio. Falta tu última medalla."); healAll(); await vanish("nox2", "ast"); music(w.m.mu);
  },
  async rival4() {
    const r = w.ent("r4"); await w.emote(r); await approach(r); await say("{R}: ¡{J}! ¡Lo de Nox salió en todos los diarios! Y yo en el dentista...|Tengo las ocho medallas, igual que vos. ¡Este es el último antes de la Liga!"); await w.duel({ c: "Rival", n: S().rival, p: team(["elofly", 50], ["rockitten", 50], ["foxfire", 50], ["jelillow", 50], [starterLine(), 52]), l: "¡Tremendo! ¡Así da gusto perder!", pay: 80 }, "rival", { ai: 2, potions: 2, iv: 20 }); setFlag("rival4"); healAll(); jingle("curar"); await say("{R}: Me adelanto. Te espero allá arriba, {J}. ¡No tardes!"); await vanish("r4");
  },
  // Gimnasios
  lider1: (n) => leader(n, 1, { n: "Roco", tm: "tumba_rocas", intro: "Roco: ¡Bienvenido al gimnasio más sólido de Liria!|Mis puños rompen piedras y mis FreeMon son las piedras. ¡Vamos!", team: [["grintot", 12], ["stonifly", 12], ["rockitten", 14]], lose: "¡Me hiciste polvo! ¡Literalmente!", badge: "Roco: Con la Medalla Raíz la guardia te deja ir al este. ¡Y pasá a ver al hachero!", hint: "Roco: En Puerto Coral está el capitán Marino. Llevá planta o algo eléctrico.", after: "Roco: ¿Seguís rompiendo rocas? ¡Así me gusta!" }),
  lider2: (n) => leader(n, 2, { n: "Capitán Marino", tm: "surf", intro: "Marino: ¡Ahoy! Treinta años en el mar y nunca me mareé.|¡Hoy tampoco! ¡Leven anclas!", team: [["nebufin", 17], ["axolightl", 18], ["sheye", 20]], lose: "¡Hombre al agua! ¡El hombre soy yo!", badge: "Marino: ¡La Medalla Marea es tuya! El norte está abierto.", after: "Marino: El mar siempre devuelve lo que uno le da." }),
  lider3: (n) => leader(n, 3, { n: "Dr. Voltio", tm: "rayo", intro: "Voltio: ¡Vos sos quien arregló la usina! ¡Te agradezco con un aplauso!|¡Y ahora con una descarga de cien mil voltios!", team: [["fancair", 24], ["pythwire", 24], ["incandesfin", 25], ["tetrchimp", 27]], lose: "¡Cortocircuito! ¡Cortocircuito!", badge: "Voltio: ¡La Medalla Chispa! Muestra que tenés energía propia.", hint: "Voltio: ¡Ah! Y este pico es para vos. Con él vas a romper rocas agrietadas.", after: "Voltio: La paciencia es una corriente continua." }).then(async () => { if (flag("m3") && !has("pico")) await gift("pico"); }),
  lider4: (n) => leader(n, 4, { n: "Flora", tm: "gigadrenado", intro: "Flora: Shh... mis plantas duermen la siesta.|Uy, se despertaron. Y están de mal humor.", team: [["toxiris", 29], ["narcileaf", 29], ["coppi", 30], ["sapsnap", 32]], lose: "Se marchitó mi suerte. ¡Pero qué lindo combate!", badge: "Flora: La Medalla Pétalo. Ponela en agua. No, mentira.", hint: "Flora: El surfista de la cabaña tiene un regalo para vos.", after: "Flora: Si les hablás a las plantas, te contestan. Tardan, eso sí." }),
  lider5: (n) => leader(n, 5, { n: "Elvira", tm: "bola_sombra", intro: "Elvira: ¡Jijiji! ¡Encontraste el camino, criatura!|Ahora te toca encontrar la salida... ¡de este combate!", team: [["dracune", 34], ["lendos", 35], ["possessun", 35], ["brumi", 37]], lose: "¡Jijiji! ¡Hacía años que no me divertía tanto!", badge: "Elvira: La Medalla Niebla te protege de los malos sueños.", hint: "Elvira: Cruzá el mar hacia el este. En Forja, Umbra prepara algo muy feo.", after: "Elvira: ¡Buuu! ¿No? Bueno, ya no asusto a nadie." }),
  lider6: (n) => leader(n, 6, { n: "Acerina", tm: "foco_resplandor", intro: "Acerina: Liberaste mi ciudad. Tenés mi respeto.|Pero en este gimnasio el respeto se forja a golpes.", team: [["puparmor", 39], ["exclawvate", 40], ["arthrobolt", 40], ["windeye", 41], ["tigrock", 42]], lose: "Me abollaste la armadura. Y el orgullo.", badge: "Acerina: La Medalla Yunque. Pesa, ¿no? Así pesan las cosas que valen.", hint: "Acerina: Al norte, el Monte Brasa y Villa Nevada. Del fuego al hielo en un día.", after: "Acerina: El acero que no se dobla, se rompe. Doblate cuando haga falta." }),
  lider7: (n) => leader(n, 7, { n: "Nieves", tm: "rayo_hielo", intro: "Nieves: Hola. Hace dieciocho grados bajo cero. Está lindo.|Intentá no tiritar mientras te gano.", team: [["houndice", 43], ["lettice", 43], ["angesnow", 44], ["snowrilla", 44], ["heronquak", 46]], lose: "Mmm. Hace calor de golpe.", badge: "Nieves: La Medalla Copo. No se derrite. Ya probé.", hint: "Nieves: Al oeste está Ciudad Cenit. El cielo por ahí se está poniendo raro.", after: "Nieves: ¿Un mate frío? ¿No? Más para mí." }),
  lider8: (n) => leader(n, 8, { n: "Astor", tm: "psiquico", intro: "Astor: Vi este combate en las estrellas. Dos veces.|En una ganabas vos. En la otra me tropezaba. ¡Veamos cuál es!", team: [["pyraminx", 48], ["bewhich", 49], ["firomenis", 49], ["bishosand", 49], ["eyesore", 51]], lose: "Era la primera. ¡Qué alegría equivocarse a medias!", badge: "Astor: La Medalla Estrella. Con ella tenés las ocho.", hint: "Astor: La Calle Victoria está al norte. Después, la Meseta. Después... eso no lo veo. Lo escribís vos.", after: "Astor: Las estrellas te mandan saludos." }).then(async () => { if (flag("m8") && !has("pase")) await gift("pase"); }),
  consejo_gim1: tip(1, "¡Hola! Soy el que da consejos en los gimnasios. Roco usa tierra: ¡agua y planta le hacen muchísimo daño!", "¡Qué paliza! ¡Digo, qué clase magistral!"), consejo_gim2: tip(2, "El capitán usa agua. Planta y eléctrico son tu mejor bote.", "¡Le hundiste la flota!"), consejo_gim3: tip(3, "¡Eléctrico! Los de tierra ni lo sienten. Los de agua, en cambio... ¡zzzap!", "¡Qué energía!"),
  consejo_gim4: tip(4, "Las plantas de Flora duermen y envenenan. Fuego, hielo, veneno o volador, m'hijito.", "¡Ni una flor en pie!"), consejo_gim5: tip(5, "Los cuadros con flecha te teletransportan. Si te perdés, seguí probando.|Elvira usa sombra: lo heroico y la propia sombra le duelen.", "Ya no me dan miedo los fantasmas. Me das miedo vos."), consejo_gim6: tip(6, "Metal: resiste casi todo. Fuego, heroico y tierra, lo único que lo dobla.", "¡Le sacaste brillo a esa armadura!"),
  consejo_gim7: tip(7, "En el hielo te deslizás hasta chocar con algo. Si te trabás, volvé a la entrada.|Fuego, heroico y metal derriten a Nieves.", "¡Qué bien patinás!"), consejo_gim8: tip(8, "El maestro usa cósmico. La sombra le tapa las estrellas. Lo heroico, ni lo intentes.", "¡Ocho medallas! ¡Me hacés llorar!"),
  // Liga
  async elite(n, k, o) {
    const f = `elite${k}_ok`, e = n || w.list(S().map).find((x) => x.n.sc === "elite" + k); if (flag(f)) return say(o.after); if (!n) { if (Math.abs(S().x - 6) > 0) await me((S().x < 6 ? "r" : "l").repeat(Math.abs(S().x - 6))); w.dir = "u"; } await say(o.intro);
    await w.duel({ c: o.c, n: o.n, p: team(...o.team), l: o.lose, pay: 120 }, e.n.s, { ai: 2, potions: 2, boss: true, music: "lider", iv: 16 }); setFlag(f); await say(o.end);
  },
  elite1: (n) => Story.elite(n, 1, { c: "Alto Mando", n: "Titán", intro: "Titán: ¡Bienvenido a la Liga! Soy Titán y levanto montañas para desayunar.|¡Mostrame de qué está hecho tu corazón!", team: [["squabbit", 52], ["lambert", 52], ["chillimp", 52], ["scarlant", 53], ["boxali", 53]], lose: "¡JA, JA! ¡Qué fuerza! ¡Un abrazo!", end: "Titán: Seguí adelante. ¡Y comé proteínas!", after: "Titán: ¡Adelante, adelante!" }),
  elite2: (n) => Story.elite(n, 2, { c: "Alto Mando", n: "Ponzoña", intro: "Ponzoña: No me oíste llegar. Nadie me oye nunca.|El veneno es paciente. Yo también.", team: [["fluttaflap", 53], ["ninjasmine", 53], ["galasces", 53], ["shelagu", 54], ["hoarseshoo", 54]], lose: "Tenías el antídoto. Bien jugado.", end: "Ponzoña: La puerta está abierta. Siempre estuvo abierta.", after: "Ponzoña: ..." }),
  elite3: (n) => Story.elite(n, 3, { c: "Alto Mando", n: "Céfiro", intro: "Céfiro: Desde el cielo todo se ve chiquito. Hasta los campeones.|¡Subite al viento!", team: [["gryfix", 54], ["cardinale", 54], ["parappi", 54], ["eaglace", 55], ["elostorm", 55]], lose: "Aterrizaje forzoso. ¡Impecable!", end: "Céfiro: Te queda una sala de fuego y un trono. ¡Volá alto!", after: "Céfiro: ¡Buen viento!" }),
  elite4: (n) => Story.elite(n, 4, { c: "Alto Mando", n: "Ígnea", intro: "Ígnea: Nadie llega a esta sala sin quemarse un poco.|Yo soy la última llama. ¡Apagame si podés!", team: [["criniotherme", 56], ["pythonova", 56], ["eruptibus", 56], ["coaldiak", 57], ["vulpyre", 58]], lose: "Me dejaste en brasas...", end: "Ígnea: Atrás de esa puerta te espera quien ganó la Liga hace una hora. Creo que se conocen.", after: "Ígnea: Todavía humeo." }),
  async puerta_liga(_, t) { await say(t.no === "campeon_ok" ? "La puerta del Salón de la Fama está cerrada." : "¡Primero tenés que vencer a quien custodia la sala!"); await push1("d"); },
  async campeon(n) {
    if (flag("campeon_ok")) return say("{R}: ¡Pasá al Salón de la Fama, dale!"); const e = n || w.list("liga5").find((x) => x.n.s === "rival"); if (!n && S().x !== 6) await me((S().x < 6 ? "r" : "l").repeat(Math.abs(S().x - 6))); w.dir = "u"; await wait(20);
    await say("{R}: ¡{J}! Te estaba esperando.|¿Te acordás del laboratorio? Tres cápsulas sobre una mesa y dos chicos peleándose por salir primero.|Gané la Liga, {J}. Soy campeón. Duró una hora y ya me aburrí, porque faltabas vos.|¡Sin excusas! ¡El último combate!");
    await w.duel({ c: "Campeón", n: S().rival, p: team(["elofly", 59], ["rockitten", 59], ["foxfire", 60], ["jelillow", 60], ["wrougon", 60], [starterLine(), 62]), l: "...Perdí.|¡Y fue el mejor combate de mi vida!", pay: 200 }, e.n.s, { ai: 2, potions: 3, boss: true, music: "campeon", iv: 20 });
    setFlag("campeon_ok"); music("final"); await say(`{R}: Felicitaciones, campe${S().g === "chica" ? "ona" : "ón"}. Te lo ganaste paso a paso.|¿Y sabés qué es lo mejor? Que mañana te puedo desafiar de nuevo.|Dale, andá. La profe Ceibo ya llegó. No para de llorar.`);
  },
  async fama() {
    const s = S(); music("final"); if (s.y > 5) await me("u".repeat(s.y - 5)); await say("Profesora Ceibo: ¡{J}! Cuando te di esa cápsula sabía que ibas a llegar lejos. ¡Pero mirá dónde estamos!|En esta máquina quedan grabados para siempre los equipos que hicieron historia. Hoy le toca al tuyo.");
    s.fama.push({ t: Math.floor(s.time), p: s.party.map((m) => [m.s, m.lv, name(m), m.sh]) }); await hallOfFame(s.party); const first = !flag("campeon"); setFlag("campeon"); for (const k of ["elite1", "elite2", "elite3", "elite4", "campeon"]) delete s.flags[k + "_ok"]; for (const k of ["mingdyn", "lunight", "drokoro"]) if (!s.dex.own[k]) delete s.flags[k + "_ok"];
    healAll(); Object.assign(s, { map: "cuarto", x: 4, y: 5, d: 0, door: ["albor", 6, 9, 0], surf: 0 }); save(); await credits(first); w.fade = 1; w.entered(); await wait(30); await w.fadeTo(0); if (first) await say("Unos días después, en casa...|Mamá: ¡{J}! ¡Llamó la profesora! Dice que se abrió la cueva de la isla, en la Ruta 7. ¡Y que sigas completando la FreeDex!");
  },
};

async function hallOfFame(P) {
  let i = 0, k = 0; const l = push({ draw() { rect(0, 0, W, H, "#101828"); for (let j = 0; j < 40; j++) { ctx.fillStyle = j % 3 ? "#405080" : "#a0b0e0"; ctx.fillRect((j * 67) % W, (j * 41 + G.t / 4) % H, 1, 1); } const m = P[i]; ctx.fillStyle = "#28406c"; ctx.beginPath(); ctx.ellipse(120, 112, 60, 14, 0, 0, 7); ctx.fill(); mon(m.s, 88 + (1 - k) * 120, 46, { sh: m.sh }); if (i === P.length) return; white("SALÓN DE LA FAMA", 120, 8, 1); white(`${name(m)}   Nv ${m.lv}`, 120, 130, 1); P.forEach((_, j) => rect(96 + j * 9, 146, 5, 5, j <= i ? "#f8d050" : "#405070")); } });
  for (i = 0; i < P.length; i++) { k = 0; if (i === 0) jingle("medalla"); await tween(24, (t) => { k = 1 - (1 - t) ** 3; }); cry(P[i].s); await wait(80); if (i === P.length - 1) break; }
  const f = push({ draw() { rect(0, 0, W, H, "#101828"); trainer(G.S.g, 88, 24); white("¡Felicitaciones, " + G.S.name + "!", 120, 100, 1); white("Entraste al Salón de la Fama", 120, 116, 1); P.forEach((m, j) => icon(m, 40 + j * 27, 132)); } }); await wait(60); flush(); await btn(); drop(f); drop(l);
}
const CREDITS = ["#FREEMON", "", "Una aventura en Liria", "", "#Idea y producción", "Zalo", "", "#Programación, guion y mapas", "Claude", "", "#Criaturas, personajes y escenarios", "Proyecto Tuxemon", "y toda su comunidad de artistas", "(CC BY-SA 4.0, CC BY y CC0)", "", "#Música", "Yubatake", "JRPG Collection 1 y 2", "(CC BY)", "", "#Mapas hechos con piezas de", "Buch, Hyptosis, Redshrike,", "PixTiles, Kelvin Shadewing", "y más colaboradores", "", "La lista completa está", "en CREDITS.md", "", "", "#¡Gracias por jugar!", "", "", "FIN"];
export async function credits(epilogue) {
  music("titulo"); let y = 0; const N = CREDITS.length * 16 + 110, l = push({ draw() { rect(0, 0, W, H, "#0c1424"); for (let j = 0; j < 60; j++) { ctx.fillStyle = "#6070a0"; ctx.fillRect((j * 83) % W, (((j * 47 - y * 0.3) % H) + H) % H, 1, 1); } const a = Math.floor(G.t / 150) % 9 * 27; mon(D.species[(a + 3) % 245].id, 172, 90); CREDITS.forEach((s, i) => { const Y = H + i * 16 - y; if (Y > -14 && Y < H) { if (s[0] === "#") text(s.slice(1), 86, Y, "#f8d870", "#403010", 1); else white(s, 86, Y, 1); } }); shade(Math.max(0, 1 - y / 30)); } });
  flush(); while (y < N) { y += 0.55; await wait(1); if (!epilogue && G.skip?.()) break; } await wait(30); flush(); await btn(); drop(l);
}
