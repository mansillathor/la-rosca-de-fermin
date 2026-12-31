// Juega miles de pasos con un piloto automático y comprueba las reglas
import assert from 'node:assert/strict';
import { enPerol, Partida, PASO } from './src/reglas.ts';
import { PEROL, REGLAS } from './src/config.ts';
const semilla = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const D = Object.keys(PASO), igual = (a, b) => a.x === b.x && a.y === b.y;

// Casos sueltos
{ // El perol es simétrico y ninguna casilla es un callejón sin salida
  let n = 0;
  for (let y = 0; y < PEROL.filas; y++) for (let x = 0; x < PEROL.cols; x++) if (enPerol({ x, y })) {
    n++; assert.ok(enPerol({ x: PEROL.cols - 1 - x, y })); assert.ok(enPerol({ x: y, y: x }));
    assert.ok(D.filter(d => enPerol({ x: x + PASO[d].x, y: y + PASO[d].y })).length >= 2);
  }
  console.log('Casillas del perol:', n);
}
let p = new Partida(semilla(5));
assert.equal(p.girar('arriba'), false); assert.equal(p.girar('abajo'), false);
assert.ok(p.girar('izq')); assert.equal(p.girar('der'), false); assert.ok(p.girar('arriba')); assert.equal(p.girar('izq'), false);
p = new Partida(semilla(5)); p.masas = [];
let s; for (let i = 0; i < 40 && p.viva; i++) { p.masas = []; s = p.avanzar(); }
assert.equal(s[0].contra, 'borde'); assert.equal(p.churro[0].y, PEROL.filas - 1); assert.deepEqual(p.avanzar(), []);
// Perseguir la propia cola en un cuadrado de cuatro no es chocar
p = new Partida(semilla(5)); p.churro = [{ x: 3, y: 3 }, { x: 3, y: 4 }, { x: 4, y: 4 }, { x: 4, y: 3 }]; p.dir = 'arriba'; p.masas = [{ x: 0, y: 0 }, { x: 0, y: 1 }];
p.girar('der'); assert.equal(p.avanzar().length, 0); assert.ok(p.viva);
// Premio y recorte
p = new Partida(semilla(5)); p.churro = Array.from({ length: 12 }, (_, x) => ({ x: 11 - x, y: 8 })); p.dir = 'abajo'; p.taza = { x: 11, y: 9, queda: 5 }; p.masas = [{ x: 0, y: 0 }, { x: 0, y: 1 }];
assert.equal(p.premio, 5 * 64); s = p.avanzar(); assert.equal(s[0].puntos, 320); assert.equal(s[0].quitadas.length, 8); assert.equal(p.largo, REGLAS.largoMinimo); assert.equal(p.taza, null);
// La taza caduca
p.taza = { x: 1, y: 1, queda: 0.1 }; assert.equal(p.tiempo(0.2)[0].tipo, 'tazaFuera');

// Mosca: se posa y muerde tres; tocarla con la punta la espanta y paga
const largo = n => Array.from({ length: n }, (_, k) => ({ x: Math.floor(k / 17) % 2 ? 1 : 0, y: k % 17 })).slice(0, n);
p = new Partida(semilla(9)); p.churro = largo(12); p.cogidas = REGLAS.moscaDesde; let m = [];
for (let k = 0; k < 90; k++) m.push(...p.tiempo(0.1));
assert.deepEqual(m.map(e => e.tipo), ['moscaViene', 'mordisco']); assert.equal(p.largo, 9); assert.equal(m[1].quitadas.length, 3);
p = new Partida(semilla(9)); p.churro = largo(12); p.cogidas = REGLAS.moscaDesde; p.tiempo(1.1); p.mosca.desde = { x: 0, y: 0 };
m = p.tiempo(0.1); assert.equal(m[0].tipo, 'moscaFuera'); assert.equal(p.puntos, REGLAS.puntosMosca); assert.equal(p.largo, 12);
// Cucharilla: avisa antes, da en la punta y deja en paz al cuerpo, en los cuatro sentidos
for (const fila of [true, false]) for (const sentido of [1, -1]) for (const enPunta of [true, false]) {
  p = new Partida(semilla(9)); p.churro = [{ x: 6, y: 8 }, { x: 5, y: 8 }, { x: 5, y: 9 }, { x: 4, y: 9 }];
  p.cuchara = { fila, n: (fila ? 8 : 6) + (enPunta ? 0 : fila ? 1 : -1), sentido, aviso: 1, pos: 0 }; m = [];
  for (let k = 0; k < 9; k++) m.push(...p.tiempo(0.1)); assert.equal(p.cuchara.pos, 0);
  for (let k = 0; k < 400 && p.viva && p.cuchara; k++) m.push(...p.tiempo(0.016));
  assert.equal(p.viva, !enPunta); assert.equal(m.length, enPunta ? 1 : 0);
}

const muertes = {}, total = { masas: 0, tazas: 0, mojadas: 0, fuera: 0, moscas: 0, espantadas: 0, mordiscos: 0, cucharas: 0, largo: 0 }; let pasos = 0;
for (let n = 1; n <= 400; n++) {
  const a = semilla(n * 7919); p = new Partida(a);
  for (let k = 0; k < 1500 && p.viva; k++, pasos++) {
    // Va a la taza o a la masa por el camino con más sitio libre
    const meta = p.taza ?? p.masas[0], c = p.churro[0];
    const libre = q => enPerol(q) && !p.churro.slice(0, -1).some(o => igual(o, q));
    const ops = D.map(d => ({ d, q: { x: c.x + PASO[d].x, y: c.y + PASO[d].y } })).filter(o => libre(o.q))
      .sort((x, y) => (Math.abs(x.q.x - meta.x) + Math.abs(x.q.y - meta.y)) - (Math.abs(y.q.x - meta.x) + Math.abs(y.q.y - meta.y)));
    if (ops[0]) p.girar(ops[0].d);
    const antes = p.largo, puntos = p.puntos, ev = [...p.avanzar(), ...Array.from({ length: 10 }, (_, k) => p.tiempo(p.paso / 10, k / 10)).flat()];
    for (const e of ev) {
      if (e.tipo === 'masa') total.masas++; if (e.tipo === 'taza') total.tazas++; if (e.tipo === 'tazaFuera') total.fuera++;
      if (e.tipo === 'mojar') { total.mojadas++; assert.ok(p.largo === REGLAS.largoMinimo); }
      if (e.tipo === 'moscaViene') total.moscas++; if (e.tipo === 'moscaFuera') total.espantadas++; if (e.tipo === 'mordisco') total.mordiscos++; if (e.tipo === 'cucharaAvisa') total.cucharas++;
      if (e.tipo === 'choque') muertes[e.contra] = (muertes[e.contra] ?? 0) + 1;
    }
    assert.ok(p.puntos >= puntos); assert.ok(p.largo <= antes + 1);
    assert.equal(new Set(p.churro.map(q => `${q.x},${q.y}`)).size, p.largo, 'casillas repetidas');
    for (const m of p.masas) { assert.ok(!p.churro.some(q => igual(q, m))); assert.ok(!p.dentroTaza(m)); assert.ok(enPerol(m)); }
    for (let i = 1; i < p.largo; i++) assert.equal(Math.abs(p.churro[i].x - p.churro[i - 1].x) + Math.abs(p.churro[i].y - p.churro[i - 1].y), 1, 'churro roto');
    if (p.taza) for (const a of [0, 1]) for (const b of [0, 1]) assert.ok(enPerol({ x: p.taza.x + a, y: p.taza.y + b }));
    assert.ok(p.churro.every(q => q.y < 0 || enPerol(q)));
    total.largo = Math.max(total.largo, p.largo);
  }
}
console.log('Reglas bien.', { partidas: 400, pasos, muertes, ...total });
