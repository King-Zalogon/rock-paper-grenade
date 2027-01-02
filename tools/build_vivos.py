#!/usr/bin/env python3
"""Lleva al juego las criaturas de criaturas/NNN-id/nuevo/ que ya están aprobadas: assets/criaturas/ID.png, assets/minivivas.png y src/vivos.js.

Uso: python3 tools/build_vivos.py      (después, python3 tools/version.py)
Para sumar una criatura hay que agregarla a VIVOS. Quien no está ahí sigue con su dibujo de siempre, deformado por código."""
import json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
CELDA, MINI, PASO, PISO = 176, 56, 64, 232  # PISO: línea del suelo en las celdas de 256
# Escalas: combate, espalda, miniatura y caminata; mantienen el tamaño que la criatura ya tenía en el juego.
# frente y espalda: partes que se mueven, como en tools/rigs.txt (F llama, O oreja, C cola, T cinta, P planta, A ala, H cabeza: raíz, punta y
# radio), en puntos de la primera celda de combate.png y de espalda.png. flota: no apoya los pies en el mapa.
# cerca: cuadro del ataque (desde 0) para los golpes cuerpo a cuerpo, si el tercero muestra algo que sale disparado.
# cuerpo: cómo respira de frente (ver tools/rigs.txt), si ahí está posada y de espaldas vuela. alza: a cuánto del suelo se la ve de espaldas.
# reposo: orden de los cuadros quietos, si no es el de la guía (el tercero es el pestañeo; los otros se repiten todo el tiempo).
VIVOS = dict(
    fosquin=dict(combate=.49, espalda=.112, mini=.24, andar=.2,
        frente=["F 160 165 200 85 26", "O 85 105 95 55 16", "O 112 100 145 58 18"], atras=["F 400 640 270 260 170", "O 530 330 470 90 80", "O 790 330 745 55 90"]),
    fogarron=dict(combate=.64, espalda=.122, mini=.3, andar=.25,
        frente=["F 122 135 162 66 18", "F 145 145 205 97 18", "F 155 155 203 182 16", "O 62 105 77 66 9", "O 92 102 113 68 9"], atras=["F 480 430 350 60 110", "F 480 440 90 260 100", "F 480 450 150 640 90", "O 730 200 640 70 45", "O 830 190 840 50 45"]),
    brotopo=dict(combate=.53, espalda=.105, mini=.26, andar=.21, frente=["P 133 116 136 70 42"], atras=["P 575 345 560 90 240"]),
    montejon=dict(combate=.62, espalda=.14, mini=.27, andar=.25, frente=["P 150 126 144 55 72"], atras=["P 480 440 530 90 330"]),
    rizal=dict(combate=.5, espalda=.108, mini=.24, andar=.2, cerca=1,
        frente=["O 108 130 152 88 26", "C 178 188 205 112 22"], atras=["O 560 260 425 230 100", "O 700 330 890 160 110", "C 280 640 120 250 130"]),
    ondaluz=dict(combate=.75, espalda=.135, mini=.32, andar=.25, flota=1,
        frente=["T 135 132 195 108 13", "T 125 160 205 150 22", "C 150 218 66 212 14"], atras=["T 650 370 200 240 90", "T 560 440 100 520 120", "C 500 780 800 790 140"]),
    elofly=dict(combate=.38, espalda=.092, mini=.19, andar=.19, frente=["O 108 72 112 34 22"], atras=["O 620 260 640 120 100"]),
    elowind=dict(combate=.58, espalda=.135, mini=.28, andar=.26, flota=1, cuerpo="resp", alza=12, frente=[], atras=["A 470 545 85 430 140", "A 615 530 940 275 140"]),
    elostorm=dict(combate=.7, espalda=.142, mini=.32, andar=.27, frente=[], atras=["H 715 390 715 130 190"]),
    guijin=dict(combate=.49, espalda=.108, mini=.24, andar=.22, reposo=(0, 1, 3, 2), frente=[], atras=[]),
    monolito=dict(combate=.62, espalda=.142, mini=.26, andar=.26, reposo=(3, 2, 3, 3), frente=[], atras=[]),
    zumil=dict(combate=.47, espalda=.105, mini=.24, andar=.21, flota=1, alza=6,
        frente=["A 143 132 217 75 24", "A 154 150 217 161 14", "O 90 100 50 75 12", "O 105 98 110 54 12"], atras=["A 530 569 162 248 130", "A 514 600 178 630 70", "O 637 294 536 165 60", "O 796 294 758 125 60"]),
    voltala=dict(combate=.66, espalda=.135, mini=.29, andar=.27, flota=1, alza=8,
        frente=["A 108 127 206 83 26", "A 116 136 212 136 14"], atras=["A 538 416 80 233 110", "A 523 446 111 523 60", "A 675 401 942 294 90", "A 691 446 881 554 60"]),
    noctula=dict(combate=.5, espalda=.108, mini=.25, andar=.21, flota=1, cuerpo="resp", alza=8,
        frente=["O 120 138 160 86 34", "O 91 104 79 71 18"], atras=["A 450 604 92 543 140", "A 604 584 932 338 130"]),
    noctalo=dict(combate=.6, espalda=.135, mini=.25, andar=.25, flota=1, alza=8,
        frente=["A 131 132 218 86 40", "A 85 127 33 104 34"], atras=["A 423 469 92 351 120", "A 621 469 942 516 130"]),
    flacono=dict(combate=.49, espalda=.108, mini=.24, andar=.21, frente=[], atras=[]),
    corvix=dict(combate=.6, espalda=.135, mini=.26, andar=.25, flota=1, alza=8,
        frente=["A 148 132 223 86 34", "A 108 132 33 86 34"], atras=["A 410 512 92 358 130", "A 604 512 947 307 130"]),
    gryfix=dict(combate=.68, espalda=.13, mini=.31, andar=.27, frente=[], atras=[]),
    mechin=dict(combate=.47, espalda=.1, mini=.24, andar=.21, flota=1, alza=6,
        frente=["F 165 72 170 42 16", "C 183 167 210 170 22"], atras=["F 760 260 790 90 90", "C 281 611 130 640 130"]),
    minabismo=dict(combate=.69, espalda=.138, mini=.29, andar=.29, flota=1, alza=8,
        frente=["F 164 78 170 46 16", "C 195 167 214 173 20"], atras=["F 780 240 815 85 90", "C 320 650 110 720 140"]),
    coralin=dict(combate=.5, espalda=.105, mini=.25, andar=.21, frente=["C 143 161 183 155 28"], atras=["C 423 516 234 563 130"]),
    cervarrecife=dict(combate=.68, espalda=.138, mini=.29, andar=.28, frente=["C 148 144 200 138 34"], atras=["C 423 516 139 540 170"]),
    pual=dict(combate=.45, espalda=.1, mini=.23, andar=.21, frente=["O 97 138 116 106 14", "C 200 202 215 190 8"], atras=["C 271 776 140 799 70"]),
    cardon=dict(combate=.6, espalda=.135, mini=.27, andar=.26, reposo=(0, 3, 2, 0), frente=["P 143 121 148 78 34"], atras=["P 470 327 460 129 150"]),
    nimbel=dict(combate=.48, espalda=.105, mini=.24, andar=.21, frente=[], atras=[]),
    tronero=dict(combate=.65, espalda=.137, mini=.28, andar=.27, frente=["T 160 109 218 81 14", "T 189 167 220 202 14"], atras=["T 281 563 139 728 90"]),
    fordin=dict(combate=.42, espalda=.1, mini=.2, andar=.2, frente=["C 206 105 188 52 22"], atras=["C 285 540 226 189 90"]),
    stegofor=dict(combate=.6, espalda=.14, mini=.26, andar=.26, frente=["C 217 161 206 210 18"], atras=["C 189 708 212 850 100"]),
    brachifor=dict(combate=.68, espalda=.145, mini=.29, andar=.28, reposo=(0, 0, 2, 0), frente=["H 91 138 74 69 40"], atras=["H 660 520 826 118 130"]),
    grillin=dict(combate=.5, espalda=.1, mini=.25, andar=.21, frente=["O 82 122 135 75 26"], atras=["O 650 330 800 130 150"]),
    saltavolt=dict(combate=.62, espalda=.135, mini=.28, andar=.27, frente=["O 68 121 102 58 20", "A 114 144 206 75 28"], atras=["O 802 283 710 120 90", "A 637 448 165 189 120"]),
    vamporm=dict(combate=.43, espalda=.09, mini=.22, andar=.22, frente=["O 110 83 137 54 12", "O 139 86 175 67 12", "C 143 213 185 176 16"], atras=["O 602 210 715 91 40", "O 715 219 881 129 40", "C 422 900 162 662 80"]),
    dracune=dict(combate=.54, espalda=.108, mini=.27, andar=.27, flota=1, alza=6, frente=[], atras=[]),
    fluttaflap=dict(combate=.62, espalda=.135, mini=.25, andar=.27, flota=1, alza=6,
        frente=["A 135 132 218 81 30", "A 79 124 33 69 25", "O 91 106 108 52 10", "O 116 106 148 52 10"], atras=["A 375 564 115 257 110", "A 587 635 919 257 110", "O 493 351 555 162 45", "O 587 351 696 162 45"]),
    rockitten=dict(combate=.45, espalda=.1, mini=.23, andar=.18, frente=[], atras=[]),
    rockat=dict(combate=.6, espalda=.125, mini=.28, andar=.27, frente=["C 189 144 166 75 26"], atras=["C 236 496 358 139 110"]),
    jemuar=dict(combate=.7, espalda=.142, mini=.31, andar=.27, reposo=(0, 3, 2, 3), frente=["A 114 155 171 98 26", "C 183 184 189 150 14"], atras=["A 588 390 254 137 90", "A 683 437 921 216 70", "C 286 675 159 437 90"]),
    grintot=dict(combate=.46, espalda=.1, mini=.24, andar=.21, frente=[], atras=[]),
    grinflare=dict(combate=.66, espalda=.145, mini=.27, andar=.28, frente=["F 206 109 223 71 18", "F 85 109 79 78 12", "F 181 150 195 124 10"], atras=["F 365 280 269 162 70", "F 702 399 750 318 45"]),
    grintrock=dict(combate=.62, espalda=.142, mini=.265, andar=.27, frente=[], atras=[]),
    copin=dict(combate=.47, espalda=.098, mini=.24, andar=.22, frente=["O 62 124 54 86 14", "O 91 121 99 81 14"], atras=["O 681 327 633 136 60", "O 800 327 885 146 60"]),
    catedralga=dict(combate=.66, espalda=.142, mini=.29, andar=.27, reposo=(0, 3, 2, 3), frente=["O 60 144 47 112 12", "O 77 141 81 108 12"], atras=["O 774 352 750 223 45", "O 856 352 909 218 45"]),
    axolightl=dict(combate=.6, espalda=.118, mini=.3, andar=.25, frente=["C 166 132 192 207 20", "O 68 138 56 106 10"], atras=["C 467 375 181 755 90", "O 776 209 881 114 35", "O 610 209 515 128 35"]),
    ampystoma=dict(combate=.65, espalda=.138, mini=.29, andar=.28, reposo=(1, 3, 2, 3), frente=["C 174 207 206 173 14"], atras=["C 392 709 138 567 80"]),
    bambu=dict(combate=.46, espalda=.103, mini=.23, andar=.22, reposo=(0, 0, 2, 0), frente=["P 143 132 206 98 26"], atras=["P 422 329 231 400 90"]),
    bosquen=dict(combate=.66, espalda=.14, mini=.29, andar=.28, reposo=(0, 0, 2, 0), frente=[], atras=[]),
    eco=dict(combate=.46, espalda=.105, mini=.23, andar=.22, flota=1, alza=6,
        frente=["A 79 161 37 190 14", "A 166 155 218 179 18", "O 91 106 79 69 16", "O 137 109 169 58 18"], atras=["A 493 517 138 257 90", "A 659 612 919 602 45", "O 564 399 526 210 60", "O 729 399 848 257 60"]),
    cavernal=dict(combate=.62, espalda=.145, mini=.265, andar=.28, flota=1, alza=6,
        frente=["A 85 132 39 86 30", "A 143 132 212 92 36", "C 131 190 146 225 10"], atras=["A 517 382 138 216 110", "A 682 476 895 406 45", "C 422 690 209 879 60"]),
    squink=dict(combate=.52, espalda=.116, mini=.245, andar=.21, cuerpo="resp", frente=[], atras=["C 384 690 180 490 90", "C 614 690 870 590 90"]),
    hectapod=dict(combate=.66, espalda=.142, mini=.28, andar=.27, cuerpo="resp", frente=[], atras=["C 358 550 154 486 60", "C 563 525 870 230 60"]),
    garbita=dict(combate=.46, espalda=.105, mini=.23, andar=.22, frente=["F 150 60 182 38 12"], atras=["F 563 230 768 90 80"]),
    candilza=dict(combate=.7, espalda=.142, mini=.29, andar=.27, cuerpo="resp",
        frente=["F 108 64 148 66 10", "F 154 173 200 213 18", "A 108 127 200 86 30"], atras=["F 691 230 512 141 30", "F 512 640 102 845 90", "A 563 486 102 410 110"]),
    chispana=dict(combate=.46, espalda=.108, mini=.23, andar=.21, frente=["O 115 95 152 62 12"], atras=["O 486 294 640 150 60"]),
    tronarca=dict(combate=.68, espalda=.155, mini=.28, andar=.28, frente=[], atras=[]),
    orqui=dict(combate=.47, espalda=.11, mini=.235, andar=.22, frente=["A 135 150 200 98 26"], atras=["A 563 537 256 358 100"]),
    floraculo=dict(combate=.66, espalda=.142, mini=.28, andar=.27, frente=["A 128 132 215 81 26"], atras=["A 614 410 307 179 100"]),
    brumol=dict(combate=.47, espalda=.099, mini=.235, andar=.22, flota=1, alza=6, frente=[], atras=["C 452 492 190 907 90"]),
    abisal=dict(combate=.68, espalda=.145, mini=.28, andar=.28, flota=1, alza=6, frente=[], atras=["C 400 553 92 738 90"]),
    dollfin=dict(combate=.47, espalda=.102, mini=.24, andar=.22, flota=1, alza=6, frente=["P 112 144 112 104 34", "C 166 152 210 128 20"], atras=["C 513 563 206 716 130"]),
    bigfin=dict(combate=.68, espalda=.143, mini=.285, andar=.28, flota=1, alza=6, frente=["P 108 124 108 83 36"], atras=["C 400 655 123 747 120"]),
    sharpfin=dict(combate=.68, espalda=.143, mini=.28, andar=.28, flota=1, alza=6, frente=[], atras=["C 513 575 237 928 90"]),
    delfeco=dict(combate=.66, espalda=.148, mini=.26, andar=.27, flota=1, alza=8, frente=["P 108 127 105 86 26"], atras=["C 184 636 277 882 130"]),
    kroki=dict(combate=.49, espalda=.105, mini=.235, andar=.22, cuerpo="resp", frente=["C 177 196 200 167 18"], atras=["C 512 758 225 880 120"]),
    krokivip=dict(combate=.58, espalda=.12, mini=.26, andar=.25, frente=["C 160 213 189 184 18"], atras=["C 410 860 266 758 80"]),
    leviadile=dict(combate=.72, espalda=.14, mini=.26, andar=.28, frente=["C 200 150 212 213 22"], atras=["C 205 778 348 635 80"]),
    pizcar=dict(combate=.48, espalda=.1, mini=.235, andar=.22, frente=[], atras=[]),
    granitojo=dict(combate=.7, espalda=.15, mini=.26, andar=.28, frente=[], atras=[]),
    ajito=dict(combate=.5, espalda=.108, mini=.235, andar=.22, cuerpo="resp", frente=["C 189 167 154 75 26"], atras=["C 307 573 328 184 120"]),
    picanteon=dict(combate=.72, espalda=.15, mini=.27, andar=.28, cuerpo="resp", frente=["F 131 144 137 92 30"], atras=["F 532 512 369 348 120", "C 307 737 123 819 80"]),
    memnomnom=dict(combate=.5, espalda=.106, mini=.24, andar=.22, cuerpo="resp", frente=["C 166 159 150 69 24"], atras=["C 369 615 451 172 110"]),
    miaownolith=dict(combate=.69, espalda=.13, mini=.28, andar=.28, frente=["C 143 155 204 115 30"], atras=["C 369 533 123 369 110"]),
    pyraminx=dict(combate=.69, espalda=.135, mini=.28, andar=.28, cuerpo="resp", frente=["C 189 115 212 196 16"], atras=["C 389 471 205 778 90"]),
    mauai=dict(combate=.66, espalda=.138, mini=.28, andar=.27, cuerpo="resp", frente=[], atras=[]),
    cardiling=dict(combate=.47, espalda=.1, mini=.235, andar=.22, frente=["A 131 144 200 98 22"], atras=["A 594 533 820 390 80"]),
    cardiwing=dict(combate=.56, espalda=.112, mini=.255, andar=.24, cuerpo="resp", frente=["O 143 81 183 83 12"], atras=["O 594 184 800 123 60"]),
    cardinale=dict(combate=.66, espalda=.145, mini=.27, andar=.28, flota=1, alza=6, frente=["A 131 138 206 58 34"], atras=["A 676 451 943 205 110", "A 430 430 102 369 110"]),
    fluoresfin=dict(combate=.5, espalda=.105, mini=.235, andar=.22, flota=1, alza=6, frente=["O 123 136 56 109 24", "C 185 150 209 150 16"], atras=["O 573 410 880 246 90", "C 307 717 143 717 90"]),
    incandesfin=dict(combate=.64, espalda=.135, mini=.26, andar=.25, flota=1, alza=6, frente=["O 108 138 47 121 22", "C 195 136 214 144 16"], atras=["O 573 389 880 225 80", "C 266 676 184 758 80"]),
    lightmare=dict(combate=.68, espalda=.148, mini=.265, andar=.29, flota=1, alza=6, frente=["O 131 94 54 78 22", "C 183 104 209 98 22"], atras=["O 664 287 893 184 70", "C 348 697 205 820 80"]),
    fosilin=dict(combate=.49, espalda=.105, mini=.235, andar=.22, cuerpo="resp", frente=[], atras=[]),
    templuga=dict(combate=.7, espalda=.14, mini=.28, andar=.28, frente=[], atras=[]),
    selket=dict(combate=.48, espalda=.103, mini=.235, andar=.22, frente=["C 195 144 137 75 30"], atras=["C 430 471 697 143 90"]),
    selmatek=dict(combate=.67, espalda=.135, mini=.28, andar=.28, frente=["C 195 109 131 86 24"], atras=["C 389 307 717 184 70"]),
    hissiorite=dict(combate=.5, espalda=.103, mini=.235, andar=.22, frente=["C 166 213 206 132 16"], atras=["C 328 840 184 389 90"]),
    cobarett=dict(combate=.58, espalda=.12, mini=.255, andar=.25, frente=["C 154 190 204 104 16"], atras=["C 410 635 254 287 80"]),
    pythonova=dict(combate=.7, espalda=.14, mini=.27, andar=.29, frente=["F 102 115 200 71 18"], atras=["F 553 246 266 115 90"]),
    tadcool=dict(combate=.5, espalda=.11, mini=.24, andar=.22, frente=["C 148 167 217 161 24"], atras=["C 573 614 102 696 110"]),
    fribbit=dict(combate=.68, espalda=.145, mini=.265, andar=.28, frente=[], atras=[]),
    poinchin=dict(combate=.46, espalda=.1, mini=.235, andar=.21, frente=[], atras=[]),
    saurchin=dict(combate=.74, espalda=.15, mini=.265, andar=.29, cuerpo="resp", frente=["C 154 115 223 115 16"], atras=["C 369 614 102 450 100"]),
    nebufin=dict(combate=.47, espalda=.1, mini=.235, andar=.21, flota=1, alza=6, frente=["C 120 173 200 184 22"], atras=["C 573 655 164 758 110"]),
    galasces=dict(combate=.6, espalda=.12, mini=.255, andar=.25, flota=1, alza=6, frente=["A 148 127 197 132 14", "C 131 155 131 225 40"], atras=["A 553 348 901 266 50", "A 471 360 123 450 50", "C 491 573 532 921 200"]),
    novaquarius=dict(combate=.63, espalda=.138, mini=.27, andar=.27, flota=1, alza=6, frente=["C 128 167 128 228 45"], atras=["C 512 635 512 942 230"]),
    velin=dict(combate=.56, espalda=.1, mini=.235, andar=.22, flota=1, alza=6, frente=["C 166 201 200 196 18"], atras=["C 328 758 143 819 90"]),
    tajamar=dict(combate=.68, espalda=.138, mini=.27, andar=.29, flota=1, alza=6, frente=[], atras=["C 369 799 348 921 90"]),
    banling=dict(combate=.48, espalda=.1, mini=.235, andar=.22, frente=["P 120 121 120 58 40"], atras=["P 491 389 491 123 210"]),
    bansaken=dict(combate=.57, espalda=.118, mini=.255, andar=.25, frente=["A 91 127 45 150 14"], atras=["A 655 410 901 450 70"]),
    banvengeance=dict(combate=.74, espalda=.155, mini=.26, andar=.295, frente=["A 85 173 50 155 18"], atras=["A 737 491 922 389 80"]),
    boltnu=dict(combate=.5, espalda=.105, mini=.24, andar=.22, frente=[], atras=[]),
    exclawvate=dict(combate=.72, espalda=.148, mini=.255, andar=.29, frente=["A 114 104 62 71 16", "A 200 138 166 75 16", "C 183 190 218 182 14"], atras=["A 758 307 922 102 70", "A 266 471 184 287 70", "C 266 778 102 655 70"]),
    carboncho=dict(combate=.5, espalda=.108, mini=.24, andar=.23, cuerpo="resp", frente=["C 198 136 212 115 14"], atras=["C 205 524 135 410 60"]),
    volcazan=dict(combate=.74, espalda=.15, mini=.26, andar=.3, cuerpo="resp", frente=["F 120 115 154 75 45", "C 200 161 221 182 12"], atras=["F 410 410 287 164 180"]),
    pantherafira=dict(combate=.54, espalda=.112, mini=.245, andar=.235, cuerpo="resp", frente=["F 91 92 108 63 16", "C 148 161 195 86 18"], atras=["C 369 512 246 246 90", "F 676 246 676 102 70"]),
    criniotherme=dict(combate=.74, espalda=.15, mini=.265, andar=.3, cuerpo="resp", frente=["C 172 156 206 127 22"], atras=["C 307 573 193 369 90"]),
    chloragon=dict(combate=.48, espalda=.102, mini=.24, andar=.215, frente=["C 143 184 183 144 16"], atras=["C 410 737 279 532 80"]),
    sapragon=dict(combate=.6, espalda=.125, mini=.255, andar=.245, cuerpo="resp", frente=["C 135 190 195 132 22"], atras=["C 532 696 205 471 110"]),
    dragarbor=dict(combate=.74, espalda=.152, mini=.265, andar=.3, cuerpo="resp", frente=["P 168 140 166 86 45"], atras=["P 328 573 328 299 220"]),
    grimachin=dict(combate=.52, espalda=.105, mini=.25, andar=.23, frente=["C 183 150 204 106 16"], atras=["C 328 553 164 348 75"]),
    tigrock=dict(combate=.76, espalda=.15, mini=.27, andar=.29, cuerpo="resp", frente=["C 183 127 218 170 12"], atras=["C 410 450 123 573 60"]),
    agnite=dict(combate=.5, espalda=.104, mini=.24, andar=.22, frente=["F 137 109 177 58 26", "C 148 190 189 173 14"], atras=["F 532 369 389 123 130", "C 492 696 205 635 80"]),
    agnidon=dict(combate=.64, espalda=.128, mini=.255, andar=.26, cuerpo="resp", frente=["F 120 121 166 90 24", "C 195 173 215 121 14"], atras=["F 696 369 532 164 150", "C 225 573 164 246 70"]),
    agnigon=dict(combate=.82, espalda=.152, mini=.31, andar=.29, cuerpo="resp", frente=["F 108 121 143 98 24", "A 131 173 177 132 20"], atras=["F 614 328 512 123 130", "C 328 696 123 778 60"]),
)


def achicar(im, z):
    """Reduce sin que el fondo transparente ensucie los bordes."""
    a = np.array(im.convert("RGBA")).astype(float); a[..., 3][a[..., 3] <= 8] = 0; a[..., :3] *= a[..., 3:] / 255
    b = np.array(Image.fromarray(a.round().astype(np.uint8)).resize((max(1, round(im.width * z)), max(1, round(im.height * z))), Image.LANCZOS)).astype(float)
    b[..., :3] = np.minimum(255, b[..., :3] * 255 / np.maximum(b[..., 3:], 1)); return ImageEnhance.Sharpness(Image.fromarray(b.round().astype(np.uint8))).enhance(1.3)


def poner(hoja, im, z, x, y, celda, cx, pie, base, dura=False):
    """Pone im en la celda (x, y) de la hoja: su columna cx va al medio y su fila pie apoya en la fila base. dura: sin bordes a media tinta."""
    t = achicar(im, z); dx, dy = round(celda / 2 - cx * z), round(base - pie * z); c = Image.new("RGBA", (celda, celda)); c.paste(t, (dx, dy))
    fuera = [v + d for v, d in zip(t.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox(), (dx, dy, dx, dy))]; assert min(fuera) >= 0 and max(fuera) <= celda, f"no entra en la celda: {fuera}"
    if dura: c.putalpha(c.getchannel("A").point(lambda v: 0 if v < 100 else 255 if v > 200 else v))
    hoja.paste(c, (x, y))


def partes(L, z, cx, pie):
    """De puntos del dibujo a la grilla de 64x64 de src/rig.js."""
    out = []
    for p in L:
        k, *v = p.split(); ax, ay, bx, by, r = map(float, v); X, Y = (lambda x: round(((x - cx) * z + 64) / 2, 1)), (lambda y: round(((y - pie) * z + 127) / 2, 1)); out.append([k, X(ax), Y(ay), X(bx), Y(by), round(r * z / 2, 1)])
    return out


def armar(id, f):
    d = next((ROOT / "criaturas").glob(f"[0-9][0-9][0-9]-{id}")); abrir = lambda n: Image.open(d / f"nuevo/{n}.png").convert("RGBA")
    if (d / "revision.md").exists(): sys.exit(f"{d.name} tiene correcciones pendientes: ver revision.md")
    hoja = Image.new("RGBA", (4 * CELDA, 6 * CELDA + 4 * PASO)); com, esp, an = abrir("combate"), abrir("espalda"), abrir("andar"); celda = lambda im, x, y: im.crop((x * 256, y * 256, x * 256 + 256, y * 256 + 256)); quieta = f.get("reposo", (0, 1, 2, 3))
    for k in range(20): x, y = k % 4, k // 4; poner(hoja, celda(com, x if y else quieta[x], y), f["combate"], x * CELDA, y * CELDA, CELDA, 128, PISO, 24 + 127, True)
    b = esp.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox(); cx = (b[0] + b[2]) / 2
    poner(hoja, esp, f["espalda"], 0, 5 * CELDA, CELDA, cx, b[3], 24 + 127 - f.get("alza", 0), True); poner(hoja, celda(com, quieta[0], 0), f["mini"], CELDA, 5 * CELDA, MINI, 128, PISO, MINI - 1)
    for k in range(20): x, y = k % 5, k // 5; poner(hoja, celda(an, x, y), f["andar"], x * PASO, 6 * CELDA + y * PASO, PASO, 128, PISO, PASO - 1)
    (ROOT / "assets/criaturas").mkdir(exist_ok=True); hoja.quantize(256, method=Image.Quantize.FASTOCTREE, dither=0).save(ROOT / f"assets/criaturas/{id}.png", optimize=True)  # 256 colores: pesa la cuarta parte y no se nota
    alto = lambda im, z, pie: round(127 - (pie - im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()[1]) * z)
    mini = hoja.crop((CELDA, 5 * CELDA, CELDA + MINI, 5 * CELDA + MINI))
    return mini, dict({k: f[k] for k in ("cerca", "flota", "cuerpo") if k in f}, frente=partes(f["frente"], f["combate"], 128, PISO), atras=partes(f["atras"], f["espalda"], cx, b[3] + f.get("alza", 0) / f["espalda"]), z=round(f["combate"] / f["mini"], 3), y0=[alto(celda(com, quieta[0], 0), f["combate"], PISO), alto(esp, f["espalda"], b[3])])


def main():
    with ProcessPoolExecutor() as ex: todo = dict(zip(VIVOS, ex.map(armar, VIVOS, VIVOS.values())))
    datos = {id: d for id, (_, d) in todo.items()}; minis = Image.new("RGBA", (16 * MINI, -(-len(todo) // 16) * MINI))
    for i, (m, _) in enumerate(todo.values()): minis.paste(m, (i % 16 * MINI, i // 16 * MINI))
    minis.save(ROOT / "assets/minivivas.png", optimize=True)  # se carga al empezar; las hojas, recién cuando aparece cada criatura (src/hojas.js)
    filas = ",\n".join(f"  {id}: {json.dumps(v, separators=(',', ':'))}" for id, v in datos.items())
    (ROOT / "src/vivos.js").write_text(f"// Generado por tools/build_vivos.py: no se edita a mano. Criaturas con dibujos propios para cada pose, de espaldas y caminando.\n// Las partes que se mueven van como en data/rigs.json; z es cuánto más grande que su miniatura se la ve en combate; y0 es la fila donde empieza la criatura, de frente y de espaldas.\nexport const VIVOS = {{\n{filas},\n}};\n")
    for id in datos: print(id, (ROOT / f"assets/criaturas/{id}.png").stat().st_size // 1024, "KB")


if __name__ == "__main__": main()
