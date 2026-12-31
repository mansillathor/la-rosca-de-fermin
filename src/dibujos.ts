import type Phaser from 'phaser';
import { lienzoAlto } from './alta';
import { CENTRO, FUENTE, PEROL } from './config';
import { e, g, l, p, r, TINTA } from './svg';

// Dibujos vectoriales con el estilo de "Moja el churro v2": planos, claros y sin contorno
const ROJO = '#e8432e', PIEL = '#f0b48c', LOZA = '#fbf7ff', SOMBRA = '#dcd6e6', CHOCO = '#6b3416', CROMO = '#c3cede', CROMO2 = '#93a2b8';

// Fermín Porras: cuerpo y mano con la espumadera
const cuerpo = p('M-30 92 L-34 124 L-6 124 L-4 92Z M30 92 L34 124 L6 124 L4 92Z', '#3b3560') + p('M-46 18 Q-72 32 -66 66 Q-62 80 -46 74 L-40 40Z', '#e9e2f2')
  + p('M-46 14 Q0 -4 46 14 Q58 60 46 104 L-46 104 Q-58 60 -46 14Z', '#ffffff') + p('M-26 12 L26 12 L30 44 Q42 80 36 106 L-36 106 Q-42 80 -30 44Z', ROJO)
  + p('M-22 8 Q0 24 22 8 L14 24 L0 18 L-14 24Z', '#ffd24a') + e(-40, -26, 8, 11, '#e09c74') + e(40, -26, 8, 11, '#e09c74') + p('M-39 -48 Q-44 12 0 14 Q44 12 39 -48Z', PIEL)
  + e(-25, -10, 7, 7, '#ff7a6a', .45) + e(25, -10, 7, 7, '#ff7a6a', .45) + e(-14, -26, 8, 9, '#fff') + e(14, -26, 8, 9, '#fff') + e(-12, -27, 4.6, 4.6, TINTA) + e(16, -27, 4.6, 4.6, TINTA) + e(-10.5, -29, 1.6, 1.6, '#fff') + e(17.5, -29, 1.6, 1.6, '#fff')
  + l('M-25 -40 Q-15 -46 -5 -39', TINTA, 6) + l('M25 -42 Q15 -48 6 -41', TINTA, 6) + p('M0 -8 Q-10 -14 -20 -6 Q-28 0 -33 -5 Q-28 11 -12 7 Q-4 5 0 0 Q4 5 12 7 Q28 11 33 -5 Q28 0 20 -6 Q10 -14 0 -8Z', '#4a2418') + e(0, -14, 8, 6.5, '#e28e6c')
  + p('M-36 -50 Q-62 -62 -52 -84 Q-42 -102 -22 -94 Q-8 -112 12 -98 Q34 -108 48 -86 Q58 -64 36 -50Z', '#ffffff') + p('M20 -100 Q38 -104 48 -86 Q58 -64 36 -50 L18 -50 Q38 -70 20 -100Z', '#e4dcee') + r(-40, -60, 80, 18, 8, '#f3eef9');
const mano = p('M-14 8 Q-16 -14 0 -22 Q16 -14 14 8 Q0 18 -14 8Z', '#e9e2f2') + r(-5, -84, 10, 72, 5, '#76819a') + e(0, -104, 30, 26, '#aeb9cc') + e(-3, -107, 24, 20, '#d3dcea')
  + [[-12, -112], [0, -116], [12, -112], [-14, -100], [0, -102], [14, -100], [-7, -90], [7, -90]].map(([x, y]) => e(x, y, 3.6, 3.6, '#5b637a')).join('') + e(0, -20, 14, 13, PIEL);


// La churrera: tolva con masa, cilindro y boquilla. La manivela va aparte porque gira
const churrera = p('M-38 0 H38 L24 26 H-24Z', CROMO) + p('M14 0 H38 L24 26 H8Z', CROMO2, .7) + e(0, 1, 36, 7, '#fff0cf') + e(-10, -3, 15, 7, '#fff8e6') + r(-41, -2, 82, 7, 3.5, CROMO2)
  + r(-27, 24, 54, 74, 9, CROMO) + p('M12 24 H18 Q27 24 27 33 V89 Q27 98 18 98 H12Z', CROMO2, .8) + r(-20, 32, 6, 56, 3, '#fff', .7) + r(-30, 44, 60, 9, 4.5, ROJO) + r(-30, 78, 60, 9, 4.5, ROJO) + p('M-24 96 H24 L19 118 H-19Z', CROMO2) + r(-22, 114, 44, 10, 4, '#6c7a92');
const manivela = l('M0 0 V-26', '#6c7a92', 7) + e(0, 0, 8, 8, '#56617a') + e(0, -30, 8, 8, ROJO) + e(-2, -32, 2.5, 2.5, '#ff9a86');

const masa = e(1, 5, 15, 12, '#d99a1e', .45) + e(0, 0, 16, 15, '#b9682a') + e(0, 0, 13.5, 12.5, '#f3d9a4') + e(-1, -1.5, 12, 10.5, '#fffaf0') + l('M-6 -4 Q-1 -9 5 -5 M-7 3 Q0 7 7 2', '#e8c98c', 2) + e(-6, -6, 2.6, 2, '#fff');
const taza = e(2, 33, 37, 9, '#c98a1a', .4) + l('M28 -6 Q51 -8 46 12 Q42 24 22 21', SOMBRA, 9) + e(0, 30, 37, 7, '#c9c0d8') + p('M-33 -18 H33 Q35 32 12 33 H-12 Q-35 32 -33 -18Z', LOZA) + p('M21 -18 H33 Q35 32 12 33 H4 Q24 24 21 -18Z', SOMBRA, .7)
  + e(0, -18, 33, 12, LOZA) + e(0, -17, 28, 9, CHOCO) + e(-8, -19, 11, 3, '#b8703c', .8) + r(-14, 2, 28, 5, 2.5, ROJO) + r(-14, 11, 28, 5, 2.5, ROJO, .5);
// Extremos del churro: el corte en estrella que deja la boquilla
const estrella = (r1: number, r2: number, n = 8) => 'M' + Array.from({ length: n * 2 }, (_, k) => { const a = (k * Math.PI) / n, q = k % 2 ? r2 : r1; return `${(Math.sin(a) * q).toFixed(1)} ${(-Math.cos(a) * q).toFixed(1)}`; }).join('L') + 'Z';
const corte = (borde: string, masa: string, dentro: string, hueco: string) => `<g stroke-linejoin="round"><path d="${estrella(17, 12.5)}" fill="${borde}" stroke="${borde}" stroke-width="4"/><path d="${estrella(15, 10.5)}" fill="${masa}" stroke="${masa}" stroke-width="2"/></g>` + p(estrella(10, 6.5), dentro) + p(estrella(5, 3), hueco);
const punta = corte('#8f4313', '#ffd27a', '#fff0c4', '#d98a34'), cola = corte('#8f4313', '#d9822b', '#f0b45c', '#a8541a');
// Mosca vista desde arriba y cucharilla tumbada, con la pala por delante
const mosca = e(3, 6, 13, 9, '#a8741a', .3) + g(0, 0, 1, '<g transform="rotate(-32)">' + e(-11, 3, 7, 13, '#e6f4ff', .92) + '</g><g transform="rotate(32)">' + e(11, 3, 7, 13, '#e6f4ff', .92) + '</g>') + e(0, 4, 7.5, 11, '#3b3560') + r(-7, 3, 14, 3, 1.5, '#6a62a0') + r(-6, 9, 12, 3, 1.5, '#6a62a0') + e(0, -8, 7, 6, '#2a2448') + e(-5, -10, 4, 4.5, '#e8432e') + e(5, -10, 4, 4.5, '#e8432e') + e(-6, -11.5, 1.2, 1.2, '#fff') + e(4, -11.5, 1.2, 1.2, '#fff');
const cuchara = r(3, 15, 84, 9, 4.5, '#a8741a', .3) + r(0, 10, 88, 9, 4.5, CROMO2) + r(2, 11, 84, 4, 2, '#e8eef6') + e(5, 14.5, 9, 7, CROMO2) + e(5, 14, 6, 4.5, '#e8eef6') + e(103, 20, 24, 15, '#a8741a', .3) + e(102, 15, 24, 14.5, CROMO2) + e(102, 14.5, 21, 12, '#e8eef6') + e(104, 16, 16, 8.5, CROMO) + e(98, 11.5, 8, 2.6, '#fff');
const jarraPausa = r(-9, -10, 7, 20, 2.5, '#4a2418') + r(2, -10, 7, 20, 2.5, '#4a2418');
const altavoz = (si: boolean) => p('M-12 -5 H-6 L2 -12 V12 L-6 5 H-12Z', '#4a2418') + (si ? l('M7 -6 Q11 0 7 6 M11 -10 Q18 0 11 10', '#4a2418', 3) : l('M7 -5 L16 5 M16 -5 L7 5', '#4a2418', 3.2));

const escena = (() => {
  let f = '<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffeed8"/><stop offset="1" stop-color="#ffc9a3"/></linearGradient></defs><rect width="540" height="960" fill="url(#c)"/>' + e(430, 90, 96, 96, '#fff', .45);
  for (const [a, b, s] of [[24, 120, .9], [360, 236, .8], [150, 60, .6], [440, 300, .6]]) f += g(a, b, s, p('M0 0 q8 -26 34 -20 q18 -24 40 -4 q30 -2 26 24Z', '#fff', .7));
  f += r(0, 856, 540, 104, 0, ROJO);
  for (let k = 0; k < 540; k += 60) f += r(k, 868, 30, 92, 0, '#fff', .13);
  return f + r(0, 856, 540, 12, 0, '#fff3e0') + r(0, 868, 540, 4, 0, '#b02c1a', .5);
})();

// Perol redondo visto desde arriba, con el fuego (que mueve el juego) asomando por debajo. Va delante de Fermín
const perol = (() => {
  const { x, y } = CENTRO, R = PEROL.aceite;
  let f = `<defs><radialGradient id="o"><stop offset="0" stop-color="#ffe493"/><stop offset=".7" stop-color="#ffd672"/><stop offset=".93" stop-color="#f7bd4c"/><stop offset="1" stop-color="#e59f34"/></radialGradient></defs>`;
  // Asas en diagonal, para que quepan
  for (const a of [-1, 1]) f += `<g transform="rotate(${a * 47} ${x} ${y})">` + l(`M${x - 44} ${y + R + 6} Q${x - 40} ${y + R + 42} ${x} ${y + R + 42} Q${x + 40} ${y + R + 42} ${x + 44} ${y + R + 6}`, '#7a3a1c', 15) + '</g>';
  f += e(x, y + 7, R + 14, R + 14, '#a84e1a') + e(x, y, R + 14, R + 14, '#d9772e') + e(x, y, R + 9, R + 9, '#f2a45e') + e(x, y, R + 4, R + 4, '#b85a20') + e(x, y, R, R, 'url(#o)');
  // Espuma quieta pegada al cobre; las burbujas que se mueven las pone el juego
  for (let k = 0; k < 110; k++) { const a = k * 2.399, q = R - 5 - ((k * 37) % 9), t = 2 + ((k * 13) % 4); f += e(x + Math.cos(a) * q, y + Math.sin(a) * q, t, t, '#fff3c4', .6); }
  return f;
})();

// Llamas sueltas, con la base en y = 0: el juego las mueve
const llama = p('M-29 4 C-34 -26 -20 -40 -12 -58 Q-6 -74 2 -84 Q4 -66 14 -52 C28 -34 34 -22 29 4Z', '#ff8a1e');
const llamaDentro = p('M-15 4 C-18 -14 -8 -22 -3 -40 Q4 -26 10 -18 Q18 -8 15 4Z', '#ffd24a');

/** Qué trozo del plano se ve (x, y, ancho, alto) y a qué escala se pinta */
const PIEZAS: Record<string, [string, number, number, number, number, number]> = {
  fermin: [cuerpo, -72, -108, 144, 236, .62], mano: [mano, -33, -133, 66, 153, .56], churrera: [churrera, -44, -12, 88, 138, 1], manivela: [manivela, -20, -40, 40, 80, 1],
  masa: [masa, -18, -18, 36, 38, 1], taza: [taza, -40, -34, 94, 78, .92], punta: [punta, -21, -21, 42, 42, .92], cola: [cola, -21, -21, 42, 42, .84], mosca: [mosca, -24, -18, 48, 40, 1], cuchara: [cuchara, -6, -2, 134, 38, .95],
  llama: [llama, -36, -88, 72, 92, 1], llamaDentro: [llamaDentro, -20, -44, 40, 48, 1],
  pausa: [jarraPausa, -20, -20, 40, 40, 1], sonido: [altavoz(true), -20, -20, 40, 40, 1], mudo: [altavoz(false), -20, -20, 40, 40, 1],
};

/** Variantes del reparto de azúcar */
export const ESTRIAS = 6;

const imagenes = new Map<string, HTMLImageElement>();
const cargar = (clave: string, dentro: string, x: number, y: number, w: number, h: number, px: number) => new Promise<void>(ok => {
  const i = new Image();
  i.onload = () => { imagenes.set(clave, i); ok(); };
  i.onerror = () => { console.warn(`No se puede dibujar "${clave}"`); ok(); };
  i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${Math.round(w * px)}" height="${Math.round(h * px)}">${dentro}</svg>`);
});
export const cargarDibujos = () => Promise.all([...Object.entries(PIEZAS).map(([k, [d, x, y, w, h, s]]) => cargar(k, d, x, y, w, h, s * 4)), cargar('escena', escena, 0, 0, 540, 960, 2), cargar('perol', perol, 0, 0, 540, 960, 2)]);

export function ponerDibujos(s: Phaser.Scene) {
  for (const [k, [, , , w, h, esc]] of Object.entries(PIEZAS)) {
    const i = imagenes.get(k), an = Math.round(w * esc), al = Math.round(h * esc);
    lienzoAlto(s, k, an, al, c => { if (i) c.drawImage(i, 0, 0, an, al); });
  }
  for (const k of ['escena', 'perol']) { const f = imagenes.get(k); lienzoAlto(s, k, 540, 960, c => { if (f) c.drawImage(f, 0, 0, 540, 960); }, 2); }
  // Aceite: burbuja (aro con brillo) y reflejo difuso
  lienzoAlto(s, 'burbuja', 24, 24, c => {
    c.fillStyle = 'rgba(255,246,205,.45)'; c.strokeStyle = '#fffbe6'; c.lineWidth = 2;
    c.beginPath(); c.arc(12, 12, 9.5, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(8.5, 8.5, 2.2, 0, 7); c.fill();
  });
  lienzoAlto(s, 'reflejo', 160, 160, c => {
    const d = c.createRadialGradient(80, 80, 0, 80, 80, 80);
    d.addColorStop(0, 'rgba(255,250,214,.75)'); d.addColorStop(1, 'rgba(255,250,214,0)');
    c.fillStyle = d; c.fillRect(0, 0, 160, 160);
  }, 1);

  // El cuerpo del churro se monta con rodajas: sombra, borde, masa y estrías
  const disco = (clave: string, radio: number, color: string) => lienzoAlto(s, clave, radio * 2 + 2, radio * 2 + 2, c => { c.fillStyle = color; c.beginPath(); c.arc(radio + 1, radio + 1, radio, 0, 7); c.fill(); });
  disco('sombra', 16, '#dd9f30'); disco('borde', 16, '#8f4313'); disco('relleno', 13.5, '#d9822b'); disco('choco', 9, '#6b3416'); disco('px', 3, '#ffffff');
  // Tres lomos altos y dos laterales separados por surcos hondos; el azúcar cambia en cada variante
  for (let v = 0; v < ESTRIAS; v++) lienzoAlto(s, `estria${v}`, 11, 30, c => {
    const banda = (y: number, al: number, color: string) => { c.fillStyle = color; c.fillRect(0, y, 11, al); };
    banda(1.5, 27, '#9c4a15');
    for (const [y, al, masa, luz] of [[1.8, 4, '#cf7624', '#e08f38'], [7, 4.6, '#e8973a', '#ffc870'], [12.7, 4.6, '#f2a848', '#ffdc94'], [18.4, 4.6, '#e8973a', '#ffc870'], [24.2, 4, '#cf7624', '#e08f38']] as const) { banda(y, al, masa); banda(y + al * 0.28, al * 0.36, luz); }
    c.fillStyle = '#ffffff';
    for (let k = 0; k < 5; k++) { const a = Math.abs(Math.sin((v * 5 + k + 1) * 12.9898) * 43758.5453) % 1, b = Math.abs(Math.sin((v * 5 + k + 1) * 78.233) * 12543.1234) % 1; c.fillRect(1 + a * 7.5, 3 + b * 22.5, 1.9, 1.9); }
  });

  const rotulo = (clave: string, t: string, w: number, h: number, tam: number, color: string, canto: string) => lienzoAlto(s, clave, w, h, c => {
    c.font = `700 ${tam}px ${FUENTE}`; c.textAlign = 'center'; c.lineJoin = 'round';
    const m = c.measureText(t), k = Math.min(1, (w - 18) / m.width), y = (h + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 - 4;
    c.translate(w / 2, 0); c.scale(k, 1);
    for (const [dy, col, b] of [[6, canto, 12], [0, '#ffffff', 12], [0, color, 0]] as const) { c.fillStyle = c.strokeStyle = col; c.lineWidth = b; if (b) c.strokeText(t, 0, y + dy); c.fillText(t, 0, y + dy); }
  });
  rotulo('rotulo1', 'La rosca', 420, 124, 100, '#f2a23a', '#a8541a');
  rotulo('rotulo2', 'de Fermín', 340, 92, 66, '#e8432e', '#a82a18');
}
