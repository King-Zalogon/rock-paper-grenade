# FreeMon: La señal del Alba

Un RPG completo de atrapar y entrenar criaturas, al estilo de los juegos de Game Boy Advance. Corre en el navegador del celular o de la computadora, en castellano, sin instalar nada, sin cuentas y sin claves.

- 151 criaturas con evoluciones, 137 ataques, 13 tipos, naturalezas, habilidades y estados
- Una historia con decisiones y dos finales: la desaparición de Inés, el barco Alba y el equipo Umbra
- Combate por turnos con guardia, Impulso, daño previsto y golpes que el rival anuncia
- Encuentros al azar en el pasto alto y criaturas visibles en el mapa, que tienen un 5 % más en todas sus características
- Una compañera que te sigue, 13 encargos y un Diario que recuerda qué hacer
- 80 mapas: 9 pueblos, 10 rutas, cuevas, torres y guaridas
- 8 gimnasios, cada uno con su acertijo: piedras para empujar, corrientes, barreras de colores, flores, teletransportes, flechas y hielo
- Un rival, el equipo Umbra, el Alto Mando y la Liga
- Después de la Liga: revanchas, criaturas legendarias y la FreeDex por completar

## Controles

| | Celular | Teclado |
|---|---|---|
| Caminar en cuatro direcciones | Tocar el lugar, la palanca o arrastrar el dedo sobre el mapa; poco movimiento es despacio y a fondo es corriendo | Flechas o WASD; con dos a la vez, vale la última |
| Hablar, aceptar | Tocar, o A | Z o Espacio |
| Cancelar, correr | B | X o Escape |
| Menú | MENÚ | Enter |
| Pantalla completa | El primer toque la activa; para volver, el botón del cuadrado al lado de «Ir» | El mismo botón, con el mouse |

El botón «Ir» del objetivo te lleva caminando hasta el próximo paso de la historia. El cartel con el objetivo aparece una vez por objetivo, tras 5 segundos sin moverse. La guía se puede apagar en Opciones.

En combate:

- **Guardia** reduce el daño. Contra un golpe anunciado reduce mucho más, y el rival pierde el turno siguiente.
- **Impulso** se junta al pelear y potencia un ataque cuando lo gastás.
- **Analizar** muestra debilidades y la probabilidad de captura.

La partida se guarda desde el menú, y también sola al salir de la página. En Opciones se puede copiar como código para llevarla a otro dispositivo.

## Correrlo

No hay nada que compilar. Alcanza con servir la carpeta:

```sh
python3 -m http.server 8000
```

Para publicarlo sirve cualquier hosting estático (GitHub Pages desde la raíz, o Vercel sin configurar nada).

## Pruebas

```sh
npm test                               # reglas de combate
python3 tools/version.py               # antes de publicar: marca los archivos para que el navegador no mezcle versiones
python3 tools/check_maps.py            # mapas: todo alcanzable, acertijos con solución, todas las especies obtenibles
MAX=45 node tests/partida.mjs rizal 3  # un jugador automático termina el juego entero (inicial: fosquin, brotopo o rizal; semilla)
```

## FreeMon 2: Las ocho voces

Es otro juego, con historia, mapas y encargos propios, que usa el mismo motor, las 151 criaturas comunes y la misma música, y suma once criaturas y tres tipos (bestia, máquina y espíritu). La carpeta `freemon2/` tiene solo lo que cambia; lo demás sale de este mismo repositorio.

- No hay gimnasios: hay ocho pueblos con un faro apagado y alguien acusado de algo. Se escucha, se buscan pistas y se decide. Los pueblos se recorren en cualquier orden y el nivel se acomoda.
- Lo que se elige cambia los mapas, lo que dice la gente, la votación final y el epílogo.
- Su partida se guarda aparte (`freemon2.partida`), así los dos juegos pueden vivir en el mismo sitio.

```bash
python3 tools/juntar.py freemon2                              # arma el juego completo en salida/freemon2
python3 -m http.server 8000 -d salida/freemon2                # y se juega en http://localhost:8000
python3 tools/check_maps.py freemon2                          # revisa sus mapas
RAIZ=salida/freemon2 ORDEN=3,1,7,4,2,5,6,8 DEC=alterna node tests/partida.mjs rumblet 2   # lo juega entero: orden de los pueblos y decisiones (1, 2 o alterna)
python3 tools/build_maps.py ../tux --juego freemon2           # regenera sus mapas desde freemon2/mundo.py
python3 freemon2/especies.py && python3 freemon2/criaturas.py # sus criaturas, ataques y dibujos propios (necesita numpy)
```

Las criaturas propias se definen en `freemon2/especies.py` y sus dibujos salen de `freemon2/arte/`. Los tres iniciales caminan por el mapa en cuatro direcciones, con cuatro cuadros de paso: los dibujos de `freemon2/arte/andar/` son los que Zalo ya tenía en Mossvale y `JUEGO.andar` dice quiénes los usan. Los iniciales no evolucionan: sus características crecen con el nivel (`crece`). Selenewt tiene dos evoluciones desde el nivel 26: Selenautilus con una Caracola de Marea y Selenutria por vínculo (`jugar` en `ganchos.js`: hablarle cuando camina al lado; de noche vale el doble). `cambios` en `juego.js` convierte las especies renombradas de partidas viejas.

Qué hay en `freemon2/src`: `juego.js` (configuración), `ganchos.js` (condiciones, niveles, clima y dibujos), `casos.js` (casos, pistas y decisiones), `guia.js` (objetivos), `story.js` (guion), `encargos.js` y `apertura.js`. Lo mismo, para FreeMon 1, está en `src/`.

## Fichas de criaturas

`criaturas/` tiene una carpeta por criatura, con sus imágenes actuales y su concepto, para encargarle a ChatGPT el arte nuevo. La guía de qué crear está en [criaturas/README.md](criaturas/README.md) y el orden de trabajo, en [criaturas/INDICE.md](criaturas/INDICE.md). El juego todavía no usa nada de esa carpeta.

```sh
python3 tools/fichas.py            # rehace los conceptos desde tools/criaturas.txt, tools/criaturas-extra/ y los datos del juego; no toca referencias/ ni nuevo/
python3 tools/revisar_fichas.py    # qué falta y qué imágenes nuevas no cumplen el formato
```

## Estructura

- `src/`: motor y juego en JavaScript, sin dependencias. `battle.js` son las reglas, `scene.js` la pantalla de combate, `world.js` el mundo y `story.js` la historia. `ruta.js` busca caminos, `vida.js` maneja las criaturas del mapa, `guia.js` el objetivo y el Diario, y `encargos.js` las misiones secundarias. `piezas.js` dibuja las piezas de los acertijos. `rig.js` anima a cada criatura y `fx.js` hace las partículas, los ambientes y la luz. `paisaje.js` dibuja el agua, el pasto alto, la lluvia, los fondos de los combates y el mapa de la región. `audio.js` maneja la música, el ambiente y los efectos.
- `tools/rigs.txt`: qué partes se mueven en cada criatura (alas, cola, llamas, ojos) y cómo descansa y ataca. Se edita a mano.
- `criaturas/`: fichas y dibujos nuevos de cada criatura (ver `criaturas/README.md`). `tools/build_vivos.py` lleva al juego las aprobadas: caminata en cuatro direcciones, vista de espaldas y poses de combate. Las hojas se bajan de a una, la primera vez que aparece cada criatura (`src/hojas.js`); hasta entonces se ve su miniatura. Las que figuran en `VIVOS` ya lo usan en los dos juegos; las demás siguen con un solo dibujo deformado por código.
- `tools/arte/`: dibujos propios de las criaturas de Cala Lumbre.
- `data/` y `assets/`: generados por las herramientas; no se editan a mano.
- `tools/`: scripts en Python. `species.txt` y `moves.txt` son las tablas de balance y `world.py` define todos los mapas, `mapkit.py` los dibuja y `acertijos.py` arma y resuelve los acertijos.

Para regenerar los datos hace falta una copia de [Tuxemon](https://github.com/Tuxemon/Tuxemon):

```sh
python3 tools/build_species.py ../tuxemon
python3 tools/build_assets.py ../tuxemon
python3 tools/build_monsters.py ../tuxemon
python3 tools/build_maps.py ../tuxemon
python3 tools/build_rigs.py
python3 tools/build_vivos.py            # criaturas con dibujos propios; no necesita Tuxemon
python3 tools/musica.py ../tuxemon     # graba la música; pide fluidsynth, el banco FluidR3_GM.sf2, ffmpeg y mido
```

## Créditos

Los gráficos son de la comunidad de Tuxemon (CC BY-SA 4.0) y de Cala Lumbre, otro proyecto de Zalo, y la música es de Yubatake (CC BY 4.0), con arreglos nuevos y once temas propios. El detalle está en [CREDITS.md](CREDITS.md).
