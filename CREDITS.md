# Créditos y licencias

FreeMon no usa nombres, gráficos ni música de Nintendo, Game Freak ni The Pokémon Company, y no tiene relación con esas empresas.

## Criaturas, personajes, mapas y objetos

De las 151 criaturas, 48 vienen de Cala Lumbre (`rocket-party-gorilla`), otro proyecto de Zalo. Son los archivos de `tools/arte/`, no forman parte de Tuxemon y su licencia la decide Zalo. Albaluna es una fusión de dos de ellas, armada con `tools/build_monsters.py`.

FreeMon 2 suma once criaturas diseñadas por Zalo para Mossvale, otro proyecto suyo: Rumblet, Coglet, Wispurr, Parrocket, Blastoucan, Nébulo, Nébulon, Cúmulo, Selenewt, Selenautilus y Selenutria. Las imágenes de Selenautilus y Selenutria las generó Zalo con ChatGPT. La caminata de Rumblet, Coglet y Wispurr también sale de Mossvale. Los recortes están en `freemon2/arte/`; tampoco forman parte de Tuxemon y su licencia la decide Zalo.

Los sprites de las otras 102 criaturas, y los de entrenadores, personajes, escenarios, objetos y animaciones vienen de [Tuxemon](https://github.com/Tuxemon/Tuxemon) (commit `30b0514c`), un juego libre hecho por su comunidad. Las criaturas conservan su nombre original; el juego deforma sus sprites por código para animarlas. Los datos de especies también parten de Tuxemon; las estadísticas, los movimientos, las descripciones, los mapas y la historia son propios.

- Licencias: la mayoría [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es); hay piezas CC BY 3.0, CC BY 4.0 y CC0.
- Autoría pieza por pieza: [licencias/tuxemon-ATTRIBUTIONS.md](licencias/tuxemon-ATTRIBUTIONS.md). Esa lista cubre todo Tuxemon; las piezas de LimeZu que menciona no se usan acá.
- Cambios: recortados, reunidos en atlas, recoloreados (variantes brillantes) y combinados en mapas nuevos con `tools/build_assets.py`, `tools/build_monsters.py` y `tools/build_maps.py`.
- Las partes de `assets/*.png` que vienen de Tuxemon se distribuyen bajo CC BY-SA 4.0, como pide la licencia original.

## Música

[Yubatake](https://opengameart.org/users/yubatake), publicada en OpenGameArt.org bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es):

- [JRPG Collection](https://opengameart.org/content/jrpg-collection)
- [JRPG Collection 2](https://opengameart.org/content/jrpg-collection-2)

Cambios: las partituras MIDI de esas colecciones se orquestaron de nuevo y se grabaron en estéreo con `tools/musica.py`. Esa versión se distribuye también bajo CC BY 4.0.

Once temas son originales, escritos por Claude para este juego: `albor`, `marcha`, `costa`, `bosque`, `jacaranda`, `forja`, `voltaje`, `salvaje`, `umbra_c`, `alba` y `encuentro`.

Los instrumentos son del banco FluidR3 GM, de Frank Wen, con licencia MIT ([licencias/fluidr3-MIT.txt](licencias/fluidr3-MIT.txt)). Los efectos de sonido y el ambiente se generan por código.

## Código, guion y mapas

Vale para los dos juegos del repositorio, FreeMon y FreeMon 2.

Escritos por Claude para este proyecto, por encargo de Zalo. Los paisajes de los combates, el agua, el pasto alto y el mapa de la región también se dibujan por código (`src/paisaje.js`).
