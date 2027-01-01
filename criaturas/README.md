# Guía para crear las fichas de las criaturas

Este es un encargo para ChatGPT. FreeMon es un juego de rol de atrapar y entrenar criaturas, con vista desde arriba y combates por turnos, en el navegador del celular. Hay 162 criaturas y casi todas tienen un solo dibujo chico, de costado. Hace falta crear, para cada una, las imágenes que le permitan verse bien, moverse en el mapa y pelear.

Después otra persona (Claude) integra esas imágenes en el juego con programas que las recortan. Por eso importan tanto el diseño como los formatos de esta guía.

## Qué hay en cada carpeta

Cada criatura tiene su carpeta, `NNN-nombre/`:

| Archivo | Qué es |
|---|---|
| `concepto.md` | Qué es, personalidad, cómo se ve, rasgos fijos, cómo se mueve, cuánto se puede cambiar y **qué falta crear** |
| `actual.png` | El dibujo que usa hoy el juego |
| `linea.png` | Su familia de evoluciones, si tiene |
| `referencias/` | Fichas, caminatas o poses que ya existen y sirven de modelo (solo en algunas) |
| `nuevo/` | **Acá van las imágenes nuevas.** Se crea al entregar la primera |

El orden de trabajo está en [INDICE.md](INDICE.md).

## Cómo trabajar

1. Tomá una familia completa (por ejemplo, Agnite, Agnidon y Agnigon) y leé el `concepto.md` de cada una.
2. Abrí y mirá de verdad sus imágenes: `actual.png`, `linea.png` y todo lo de `referencias/`. No alcanza con leer el texto.
3. Creá primero la `ficha.png` (o usá la que ya existe). Esa ficha fija el diseño.
4. Creá el resto usando la ficha como imagen de referencia en cada pedido, para que sea siempre la misma criatura. Hacé una imagen por pedido.
5. Guardalas en `nuevo/` con los nombres exactos y revisalas con la lista del final.
6. Seguí con la próxima familia. No hace falta pedir permiso entre una y otra.

Si la carpeta tiene un `revision.md`, esa criatura ya se entregó y hay que corregirla: hacé solo lo que dice ahí, reemplazando las imágenes en `nuevo/`. Las imágenes que no nombra no se tocan. Las correcciones van antes que las criaturas nuevas.

Los modelos de diseño y estilo de esta etapa son las fichas de [Fosquín](001-fosquin/nuevo/ficha.png) y [Fogarrón](002-fogarron/nuevo/ficha.png).

Creá solo lo que figura en «Qué falta crear» del `concepto.md`. Lo que ya existe no se rehace.

## Las cinco imágenes

| Archivo | Medida | Fondo | Contenido |
|---|---|---|---|
| `ficha.png` | 1536 × 1024 | Claro y liso | Hoja de personaje completa |
| `retrato.png` | 1024 × 1024 | Transparente | La criatura sola, mirando a la izquierda |
| `espalda.png` | 1024 × 1024 | Transparente | La criatura de atrás, mirando a la derecha |
| `andar.png` | 1280 × 1024 | Transparente | 5 columnas × 4 filas, celdas de 256 × 256 |
| `combate.png` | 1024 × 1280 | Transparente | 4 columnas × 5 filas, celdas de 256 × 256 |

Todas en PNG, optimizadas para que pesen lo menos posible (menos de 700 KB cada una: una ficha más pesada llegó cortada). Después de subirlas, comprobá que se abran enteras. Si tu herramienta no puede generar una medida exacta, generá más grande y después reducí o recomponé la imagen a esa medida, sin deformar a la criatura.

### 1. `ficha.png`: hoja de personaje

Es para las personas y para fijar el diseño. Modelo: [ejemplos/ficha-de-ejemplo.jpg](ejemplos/ficha-de-ejemplo.jpg).

- Nombre de la criatura y dibujo principal grande, en tres cuartos, mirando a la izquierda.
- Cuatro vistas: frente, lado, espalda y tres cuartos.
- Cinco expresiones o poses que muestren su personalidad.
- Paleta de 5 o 6 colores y 3 o 4 detalles ampliados de sus rasgos.
- Silueta en negro.
- Textos cortos en español y bien escritos. Si un texto sale mal, mejor sacarlo.

### 2. `retrato.png`: para el combate y los menús

- Cuerpo entero en tres cuartos, **mirando a la izquierda**, en pose de reposo atenta.
- La criatura ocupa cerca del 85 % del cuadro y nada queda cortado.
- El juego la muestra a unos 130 píxeles, y también a 56. Tiene que reconocerse a ese tamaño.
- Las alas, colas, orejas y llamas van separadas del cuerpo en la silueta, porque el juego las mueve por código.

### 3. `espalda.png`: cuando pelea del lado del jugador

- La misma criatura vista desde atrás en tres cuartos, **mirando hacia arriba a la derecha**, como si enfrentara a un rival que está al fondo.
- Se ven el lomo, la nuca y la cola. La cara casi no se ve.
- Mismo tamaño y mismos colores que en `retrato.png`.
- Solo lo que se ve de atrás: ni el dibujo del pecho ni el lado de adentro de las orejas. Vale también para la fila «arriba» de `andar.png`.

### 4. `andar.png`: caminata en el mapa

Modelo explicado: [ejemplos/andar-explicado.png](ejemplos/andar-explicado.png).

Filas, de arriba hacia abajo:

1. Camina hacia **abajo**: se la ve de frente.
2. Camina hacia **arriba**: se la ve de espaldas, sin la cara.
3. Camina hacia la **izquierda**: perfil izquierdo.
4. Camina hacia la **derecha**: perfil derecho.

Columnas, de izquierda a derecha:

1. Quieta, apoyada.
2. Primer paso: adelanta una pata.
3. Paso intermedio: las patas se juntan y el cuerpo sube un poco.
4. Segundo paso: adelanta la pata contraria.
5. Paso intermedio del otro lado.

Los cuadros 2 a 5 se repiten en círculo, así que del 5 se tiene que pasar al 2 sin saltos.

- Vista desde arriba, apenas inclinada, como en los juegos de rol clásicos. No es isométrica: son cuatro direcciones rectas, sin diagonales.
- Mismo tamaño en los 20 cuadros, y los pies a la misma altura dentro de la fila, a unos 24 píxeles del borde de abajo de la celda.
- Tienen que moverse las patas de verdad, alternadas. No sirve repetir el mismo dibujo corrido.
- **El cuadro 4 no es otra versión del cuadro 2.** De frente y de espaldas, si en el 2 está adelantada la pata que se ve a la izquierda, en el 4 es la de la derecha. De perfil, si en el 2 se adelanta la pata delantera cercana, en el 4 es la lejana. Es el error más común: poné los dos cuadros uno al lado del otro y comparalos.
- Las que vuelan, flotan, nadan o reptan no dan pasos: los cuatro cuadros son su ciclo de aleteo, flotación u ondulación. `concepto.md` dice cómo se mueve cada una.
- Lo que está fijo al cuerpo no cambia de lado de un cuadro a otro: si una mecha, un cuerno o un mechón cae hacia un lado, cae hacia ese lado en toda la fila.
- Si la criatura es asimétrica, la fila 4 no es el espejo de la 3.
- Se va a ver a 64 píxeles: formas claras, sin detalles diminutos.

### 5. `combate.png`: poses de combate

Modelo explicado: [ejemplos/combate-explicado.png](ejemplos/combate-explicado.png). Todas **mirando a la izquierda**.

1. **Reposo:** respira, con la boca como la tiene siempre (sin rugir ni gritar); parpadea en el tercer cuadro y solo en ese.
2. **Ataque:** se prepara, avanza, golpea y vuelve. Usá el ataque descripto en `concepto.md`.
3. **Golpe:** recibe el impacto, se dobla, aguanta y se recupera.
4. **Desmayo:** se tambalea, cae, queda en el piso y se duerme. Sin sangre ni dramatismo.
5. **Festejo:** un gesto propio de su personalidad.

- Contá las partes: brotes, púas, colas o flores son la misma cantidad en `ficha.png`, `espalda.png`, `andar.png` y `combate.png`.
- La primera pose de cada fila se parece al reposo, para que las animaciones se unan bien.
- Apoyada siempre en la misma línea de piso, a 24 píxeles del borde de abajo de la celda, también cuando está acostada. Solo sube cuando salta o vuela.
- Los efectos (chispas, llamas, agua) son chicos, van pegados al cuerpo y no salen de la celda. El juego agrega los efectos grandes.

## Reglas para todas las hojas de cuadros

- **Celdas iguales y en orden.** La grilla ocupa toda la imagen, sin margen extra ni títulos.
- **Aire alrededor.** Cada pose entra completa en su celda, con al menos 20 píxeles libres por lado, incluidas colas, alas y llamas. Ninguna invade la celda de al lado.
- **Una sola escala por hoja.** Calculá cuánto reducir con la pose más grande y usá ese mismo número en todas. No amplíes cada pose hasta llenar su celda: la cabeza tiene que medir lo mismo parada, saltando o acostada, aunque en algunas celdas sobre lugar.
- **No centres cada pose por su alto.** Lo que se repite es la línea del piso.
- **Fondo transparente de verdad.** Ni blanco, ni a cuadritos dibujados, ni con color. Tampoco un velo casi invisible alrededor: lo que no es criatura tiene opacidad cero.
- **Nada dibujado además de la criatura:** ni líneas de grilla, ni números, ni textos, ni sombra en el piso, ni rayitas de movimiento o de sorpresa, ni letras «Z», ni marca de agua. Los recuadros y rótulos de los ejemplos son solo para explicar.
- **La misma criatura en todos los cuadros:** misma cantidad de patas, cuernos, alas y manchas, mismos colores y mismas proporciones.

**La caminata se dibuja igual que el resto.** Generá `andar.png` con la misma herramienta de imágenes, el mismo estilo y el mismo nivel de detalle que `retrato.png` y `combate.png`, usándolos como referencia. No la armes por código con círculos, óvalos y degradados: puesta al lado de `combate.png`, tiene que ser la misma criatura. «Mismo cuerpo en los cinco cuadros» quiere decir mismas proporciones y mismos rasgos, no una figura calcada: el cuerpo sube, baja y se inclina un poco con cada paso.

**Los cuadros se dibujan enteros.** Si uno sale mal, generá de nuevo la criatura completa en esa pose. No pegues ni espejes patas sueltas sobre otro cuadro, porque se notan los cortes, y cuidá que el cuadro nuevo tenga el mismo contorno, la misma altura y el mismo tamaño que sus vecinos. Si la criatura es simétrica, la fila 4 de `andar.png` puede ser la fila 3 espejada, cuadro por cuadro.

Si en una sola imagen no sale prolijo, generá cada fila por separado, siempre con la ficha como referencia, y después armá la hoja final con un programa. Suele dar mejor resultado.

## Estilo

Todas tienen que parecer del mismo juego. El modelo es la [ficha de Selenewt](ejemplos/ficha-de-ejemplo.jpg):

- Ilustración limpia, con contorno oscuro fino y parejo y sombreado suave en pocos tonos.
- Luz desde arriba a la izquierda.
- Formas grandes y silueta que se reconozca sola.
- Entre 5 y 6 colores principales, más un acento.
- Ojos expresivos. Las primeras etapas son tiernas; las finales, imponentes, pero nunca grotescas.
- Sin pixel art, sin aspecto 3D, sin fotorrealismo y sin texturas ruidosas. Rumblet, Coglet, Wispurr, Parrocket y Blastoucan ya tienen hojas con contorno más grueso: en sus imágenes nuevas conservá su diseño y sus colores.

Los personajes son originales. No copies ni imites criaturas, logos ni nombres de Pokémon o de otras marcas.

### Evoluciones

- En una familia se conservan los colores principales y al menos dos rasgos, que crecen de una etapa a la otra.
- Cada etapa cambia la silueta, no solo el tamaño.

### Cuánto rediseñar

Lo dice cada `concepto.md`, en «Cuánto se puede cambiar»:

- **Diseños de Zalo:** no se cambian; solo se muestran en más poses.
- **Cala Lumbre:** se conservan la idea, la silueta y los colores, con más detalle.
- **Tuxemon:** se rediseñan con libertad, si se siguen reconociendo.

En los tres casos mandan los «Rasgos que no se pueden perder». Si el texto y la imagen se contradicen, vale la imagen.

## Entrega

- Rutas exactas, por ejemplo `criaturas/110-agnite/nuevo/andar.png`. En minúsculas y sin versiones en el nombre: si rehacés una imagen, reemplazá la anterior.
- Rama nueva y un pull request a `main` por tanda. De 1 a 3 familias por tanda es un buen tamaño.
- No cambies nada fuera de las carpetas `nuevo/`.
- Si una imagen no salió como pide la guía, entregala igual y contalo en `nuevo/notas.md`, en una línea por problema.
- Si no podés subir imágenes al repositorio, entregá los archivos para descargar con la carpeta en el nombre, por ejemplo `110-agnite__andar.png`, y decilo con claridad. No subas archivos vacíos ni de relleno.

## Lista de control

Antes de dar por terminada una criatura, abrí cada imagen y comprobá:

- [ ] Se reconoce que es la criatura de `concepto.md`, con todos sus rasgos fijos.
- [ ] El número de patas, alas, cuernos y ojos es correcto en todos los cuadros.
- [ ] `retrato.png` y `combate.png` miran a la izquierda; `espalda.png`, a la derecha.
- [ ] `andar.png` tiene el mismo estilo y detalle que `combate.png`, sin figuras armadas por código.
- [ ] En `andar.png` el orden de las filas es abajo, arriba, izquierda, derecha.
- [ ] Los cuadros 2 y 4 de `andar.png` adelantan patas contrarias en las cuatro filas, y la fila de arriba no muestra la cara.
- [ ] En `combate.png` la cabeza mide lo mismo en todos los cuadros y la criatura acostada está sobre la misma línea que parada.
- [ ] Ampliando cada cuadro al doble no se ven cortes, manchas borrosas ni partes pegadas.
- [ ] Hay la cantidad justa de colas también en las poses acostadas.
- [ ] Ninguna pose está cortada ni toca el borde de su celda.
- [ ] El fondo es transparente y no hay textos ni líneas.
- [ ] Reducida a 64 píxeles, se sigue entendiendo.
- [ ] `python3 tools/revisar_fichas.py nombre` no muestra errores (necesita Pillow: `pip install pillow`).

El programa controla medidas, bordes y transparencia. Que el dibujo sea bueno y la criatura sea la misma en todos los cuadros hay que mirarlo.
