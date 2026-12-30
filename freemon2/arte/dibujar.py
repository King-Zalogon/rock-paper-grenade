"""Dibujos de Selenautilus y Selenutria: escribe dos SVG en la carpeta actual, que usan selenewt.png como parte del dibujo.

Para rehacer los PNG: copiar selenewt.png al lado, abrir cada SVG dentro de una página web y capturarlo con fondo transparente, recortado."""
import math
L="#1d2130"; W="#f5f0ea"; S1="#d9d1d2"; G="#b5b0b1"; G2="#8f8b8f"; K="#3b3943"; K2="#2b2a35"; C="#a8e4f4"
def crater(x,y,rx,ry,a=0,dark=False):
    f,s,h=(("#77747e","#5f5c68","#918e98") if dark else ("#bdb7b7","#a39d9f","#d6d0ce"))
    return f'<g transform="translate({x} {y}) rotate({a})"><ellipse rx="{rx}" ry="{ry}" fill="{f}"/><path d="M{-rx} 0A{rx} {ry} 0 0 1 {rx*.5} {-ry*.87}A{rx*1.15} {ry*1.15} 0 0 0 {-rx} 0" fill="{s}"/><path d="M{rx} 0A{rx} {ry} 0 0 1 {-rx*.4} {ry*.92}A{rx*1.2} {ry*1.2} 0 0 0 {rx} 0" fill="{h}"/></g>'
# ---------- Selenautilus
cx,cy,R,g=548,418,268,2.9
def P(t,k=1.0):
    r=R*g**(-t/(2*math.pi))*k; return cx-r*math.cos(t), cy-r*math.sin(t)
def path(a,b,n=160,k=1.0): return " ".join(f"{x:.1f},{y:.1f}" for x,y in (P(a+(b-a)*i/n,k) for i in range(n+1)))
t0=-.42; t1=t0+2*math.pi
ax,ay=P(t0); bx,by=P(t1)
shell=f"M{path(t0,t1)} C{bx-40:.0f},{by+75:.0f} {ax+90:.0f},{ay+52:.0f} {ax:.1f},{ay:.1f}Z"
septa=""
for i in range(1,17):
    t=t0+i*.36; o=P(t); n=P(t+2*math.pi) ; mx,my=P(t+.42,.66)
    septa+=f'<path d="M{o[0]:.1f},{o[1]:.1f} Q{mx:.1f},{my:.1f} {n[0]:.1f},{n[1]:.1f}"/>'
manto=f'<path d="M470 560C520 640 640 672 740 640C800 620 822 570 806 536C802 526 790 528 790 540C790 580 740 602 690 592C620 580 590 540 560 500Z" fill="{K}" stroke="{L}" stroke-width="6" stroke-linejoin="round"/><path d="M560 640C640 668 720 654 770 622C796 604 808 580 806 556" fill="none" stroke="{C}" stroke-width="7" stroke-linecap="round" filter="url(#b3)"/>'+crater(600,606,17,11,12,True)+crater(668,622,11,8,0,True)
naut=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="860" height="720" viewBox="0 0 860 720">
<defs><clipPath id="s"><path d="{shell}"/></clipPath>
<mask id="cuerpo"><path fill="#fff" transform="translate(20 222)" d="M0 60H330V130L400 250L470 330L490 380L520 420V480H0Z"/><path fill="#000" transform="translate(20 222)" d="M0 366H36V350H18L0 330Z"/></mask>
<radialGradient id="nac" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#fffdf8"/><stop offset=".55" stop-color="#f3eeea"/><stop offset="1" stop-color="#cfcad8"/></radialGradient>
<mask id="fase"><rect width="860" height="720" fill="#fff"/><ellipse cx="392" cy="262" rx="212" ry="222" fill="#000" transform="rotate(-20 392 262)"/></mask>
<filter id="b"><feGaussianBlur stdDeviation="9"/></filter><filter id="b3"><feGaussianBlur stdDeviation="3"/></filter></defs>
{manto}<image href="selenewt.png" x="20" y="222" width="774" height="470" mask="url(#cuerpo)" style="transform:none"/>
<path d="M146 488C160 462 214 448 242 482L246 500C214 484 178 486 148 512Z" fill="#e9e2e0"/><path d="M146 514C176 484 214 482 246 502" fill="none" stroke="{L}" stroke-width="6" stroke-linecap="round"/><g><path d="{shell}" fill="url(#nac)"/>
<g clip-path="url(#s)">
<g stroke="#c9c1c8" stroke-width="5" fill="none" opacity=".75">{septa}</g>
<g transform="translate(38 93)"><g mask="url(#fase)" transform="translate(-0 0)"><rect width="860" height="720" fill="{K}"/><g transform="translate(-38 -93)" stroke="#565360" stroke-width="5" fill="none">{septa}</g></g>
{crater(430,130,44,30,-14)}{crater(545,118,24,17,10)}{crater(352,212,27,34,18)}{crater(330,300,14,17,10)}{crater(486,186,14,10)}{crater(615,196,34,40,-22)}{crater(712,300,26,40,4,True)}{crater(668,418,34,26,-40,True)}{crater(560,486,30,18,-8,True)}{crater(732,226,11,15,0,True)}{crater(622,498,12,8,-20,True)}</g>
<polyline points="{path(t1-.12,t1+4.9*math.pi)}" fill="none" stroke="#8d8798" stroke-width="22" opacity=".35" filter="url(#b)"/>
<polyline points="{path(2.3,5.2,k=.985)}" fill="none" stroke="{C}" stroke-width="16" filter="url(#b3)" opacity=".95"/>
<polyline points="{path(.35,1.5,k=.95)}" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" filter="url(#b3)"/>
</g>
<polyline points="{path(t1,t1+4.2*math.pi,300)}" fill="none" stroke="{L}" stroke-width="6" stroke-linecap="round"/>
<path d="{shell}" fill="none" stroke="{L}" stroke-width="7" stroke-linejoin="round"/></g>
</svg>'''
open('selenautilus.svg','w').write(naut)
# ---------- Selenutria
body="M300 250C392 262 470 300 548 350C632 404 656 476 628 546C606 580 560 576 520 566C460 552 400 556 340 566C270 566 226 530 216 470C210 400 220 320 300 250Z"
head="M94 262C84 226 104 186 148 166C200 142 282 144 322 184C352 216 350 276 312 306C270 334 190 338 142 322C112 312 98 288 94 262Z"
st=f'stroke="{L}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"'
foot=lambda x,y,f: f'<path d="M{x} {y}C{x-26} {y-4} {x-40} {y+12} {x-32} {y+26}C{x-24} {y+34} {x+20} {y+34} {x+52} {y+30}L{x+58} {y-40}L{x+4} {y-44}Z" fill="{f}" {st}/><path d="M{x-14} {y+30}C{x-14} {y+18} {x-8} {y+14} {x-3} {y+12}M{x+10} {y+31}C{x+10} {y+20} {x+16} {y+16} {x+21} {y+14}" fill="none" {st.replace("\"6\"","\"4.5\"")}/>'
ut=f'''<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720" viewBox="0 0 960 720">
<defs><clipPath id="c"><path d="{body}"/></clipPath><clipPath id="h"><path d="{head}"/></clipPath>
<mask id="cola"><path fill="#fff" d="M440 0H774V432H640L560 424L498 414L470 372L452 330L520 300Z"/></mask><mask id="ojo"><ellipse cx="177" cy="288" rx="45" ry="42" fill="#fff"/></mask>
<filter id="b3"><feGaussianBlur stdDeviation="3"/></filter></defs>
<g transform="translate(150 118)"><g mask="url(#cola)"><image href="selenewt.png" width="774" height="470"/></g></g>
{foot(300,594,K)}{foot(480,592,K)}
<path d="M250 420C206 424 170 414 148 396C124 380 100 388 96 408C86 418 94 432 104 432C104 446 118 452 130 446C140 458 154 458 162 450C200 480 250 492 290 480Z" fill="{K}" {st}/>
<path d="{body}" fill="{W}" {st}/>
<g clip-path="url(#c)">
<path d="M196 480C240 440 330 470 372 520C400 556 470 560 520 556L520 610H190Z" fill="#fffaf0"/>
<path d="M210 520C280 590 480 580 640 500V620H200Z" fill="{S1}" opacity=".6"/>
<path d="M392 230C420 312 486 302 506 356C524 392 590 372 606 430C616 470 600 520 650 540L700 400L520 220Z" fill="{K}"/>
<path d="M200 330C250 366 330 340 352 280L340 200H180Z" fill="{S1}"/>
{crater(420,372,34,25,18)}{crater(330,412,17,14)}{crater(480,428,14,11)}{crater(486,326,15,10,30,True)}{crater(568,364,15,12,40,True)}{crater(390,452,9,7)}
<path d="M480 304C560 344 626 400 636 460" stroke="{C}" stroke-width="10" fill="none" filter="url(#b3)"/></g>
<path d="{body}" fill="none" {st}/>
<path d="M614 474C604 420 540 404 498 440C466 470 470 520 502 552C500 570 500 584 500 598C476 598 458 612 464 630C472 642 540 640 580 636C590 606 628 560 614 474Z" fill="{W}" {st}/>
<path d="M484 634C484 624 490 618 496 616M508 636C508 626 514 620 520 618" fill="none" {st.replace("\"6\"","\"4.5\"")}/>
{crater(552,476,27,20,-20)}{crater(578,524,10,8)}<path d="M604 520C590 570 570 600 566 630L540 632C540 590 570 570 570 540Z" fill="{S1}"/>
<path d="M262 470C264 520 262 560 252 592C226 592 206 606 212 626C220 640 280 636 326 632C336 590 346 550 344 490" fill="{W}" {st}/><path d="M264 474C290 456 330 466 341 494L300 520Z" fill="{W}"/>
<path d="M232 630C232 620 238 614 244 612M256 632C256 622 262 616 268 614" fill="none" {st.replace("\"6\"","\"4.5\"")}/><path d="M340 500C336 560 326 600 322 628L298 630C312 590 318 550 316 500Z" fill="{S1}"/>
<g transform="translate(330 330) scale(1.2) translate(-318 -322)"><path d="M136 176C122 150 138 132 158 138C178 142 184 160 178 172Z" fill="{W}" {st}/>
<path d="{head}" fill="{W}" {st}/>
<g clip-path="url(#h)"><path d="M250 130C214 176 262 190 262 232C262 280 250 300 222 350H380V120Z" fill="{K}"/>
<path d="M90 280C140 330 230 330 330 270V350H90Z" fill="{S1}" opacity=".45"/>
{crater(196,176,20,11,-10)}{crater(232,196,8,6)}{crater(300,268,14,16,10,True)}
<path d="M296 164C336 190 346 240 326 288" stroke="{C}" stroke-width="8" fill="none" filter="url(#b3)"/></g>
<path d="{head}" fill="none" {st}/>
<path d="M296 178C296 154 318 146 332 158C346 172 340 192 326 202" fill="{K}" {st}/><path d="M308 178C310 166 320 164 326 172C328 180 326 186 320 190Z" fill="#6d6a76"/>
<g transform="translate(36 -51)"><g mask="url(#ojo)"><image href="selenewt.png" width="774" height="470"/></g></g>
<ellipse cx="110" cy="228" rx="12" ry="25" fill="#20263a" stroke="{L}" stroke-width="4" transform="rotate(10 110 228)"/><ellipse cx="108" cy="218" rx="4" ry="7" fill="#fff"/>
<path d="M88 272C82 252 98 246 118 248C146 246 164 258 168 276C170 298 146 308 128 306C106 304 92 292 88 272Z" fill="#fffaf2"/>
<path d="M92 268C86 256 96 248 104 248" fill="none" {st}/>
<path d="M98 252C108 242 134 242 140 254C138 268 124 276 116 274C106 270 98 262 98 252Z" fill="{L}"/><path d="M108 251C114 248 122 248 126 250" stroke="#8fa0b8" stroke-width="4" stroke-linecap="round"/>
<path d="M117 274C118 292 106 298 98 293M117 274C122 296 146 300 162 284" fill="none" stroke="{L}" stroke-width="5" stroke-linecap="round"/>
<path d="M170 288L226 284M168 298L222 304M160 306L206 322" stroke="#6d6a76" stroke-width="3" stroke-linecap="round"/></g></svg>'''
open('selenutria.svg','w').write(ut)
