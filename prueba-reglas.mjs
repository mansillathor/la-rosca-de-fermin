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

// Remover: partidas a medias con todo dentro del perol
const clave = q => `${q.x},${q.y}`, dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const piloto = (q, meta) => {
  const c = q.churro[0], op = D.map(d => ({ d, x: c.x + PASO[d].x, y: c.y + PASO[d].y })).filter(o => enPerol(o) && !q.churro.slice(0, -1).some(b => igual(b, o))).sort((a, b) => dist(a, meta) - dist(b, meta))[0];
  if (op) q.girar(op.d);
};
const rem = { veces: 0, conTaza: 0, conMosca: 0, posada: 0, conCuchara: 0, cruzando: 0, quietas: 0 };
for (let n = 1; n <= 900; n++) {
  p = new Partida(semilla(n * 6151));
  for (let k = 0; k < 10 + (n % 90) && p.viva; k++) { piloto(p, p.masas[0]); p.avanzar(); }
  if (!p.viva) continue;
  // Se añade lo que falte: taza, mosca (volando o posada) y cucharilla (avisando, cruzando o saliendo)
  p.cogidas = Math.max(p.cogidas, 15 + n % 50);
  if (!p.taza && n % 4) p.ponerTaza();
  if (n % 3) p.mosca = n % 2 ? { x: 2, y: 9, desde: { x: -1, y: 9 }, t: 1, posada: false } : { ...p.churro.at(-1), desde: { x: -1, y: 9 }, t: 6, posada: true };
  if (n % 5) p.cuchara = { fila: n % 2 === 0, n: 1 + n % 13, sentido: n % 7 < 3 ? 1 : -1, aviso: n % 5 === 1 ? 0.3 : 0, pos: n % 5 === 1 ? 0 : n % 5 === 4 ? 16 : n % 9 };
  const foto = () => JSON.stringify([p.churro, p.rastro, p.dir, p.giros, p.pendiente, p.puntos, p.cogidas, p.viva, p.peligro, p.faltan]);
  const antes = foto(), masas = p.masas, taza = p.taza, mosca = p.mosca, cuchara = p.cuchara, punta = p.churro[0];
  assert.ok(p.remover()); rem.veces++;
  assert.equal(foto(), antes, 'el churro ha cambiado');
  assert.equal(p.masas.length, masas.length);
  p.masas.forEach((m, i) => { assert.ok(enPerol(m)); assert.ok(!p.dentroTaza(m)); assert.ok(dist(m, punta) >= 3); if (igual(m, masas[i])) rem.quietas++; });
  assert.equal(new Set([...p.churro, ...p.masas].map(clave)).size, p.largo + p.masas.length, 'masas encima de algo');
  assert.equal(!!p.taza, !!taza);
  if (taza) {
    rem.conTaza++; assert.equal(p.taza.queda, taza.queda);
    const quieta = igual(p.taza, taza); if (quieta) rem.quietas++;
    for (const x of [0, 1]) for (const y of [0, 1]) { const q = { x: p.taza.x + x, y: p.taza.y + y }; assert.ok(enPerol(q)); assert.ok(!p.churro.some(o => igual(o, q))); if (!quieta) assert.ok(dist(q, punta) >= REGLAS.remueveLejos); }
  }
  if (mosca) {
    rem.conMosca++; if (mosca.posada) rem.posada++;
    assert.ok(enPerol(p.mosca)); assert.ok(dist(p.mosca, punta) >= REGLAS.remueveLejos); assert.equal(p.mosca.t, 0); assert.equal(p.mosca.posada, false);
    assert.ok(![...p.churro, ...p.masas].some(o => igual(o, p.mosca)) && !p.dentroTaza(p.mosca));
  }
  if (cuchara) {
    const c = p.cuchara; rem.conCuchara++;
    if (c === cuchara) assert.equal(cuchara.pos, 16, 'solo se queda la que ya sale');
    else {
      if (cuchara.pos) rem.cruzando++;
      assert.ok(c.n >= 1 && c.n <= 13 && c.n !== cuchara.n); assert.equal(c.pos, 0); assert.ok(c.aviso >= REGLAS.cucharaAvisa[1]);
      assert.ok(Math.abs(c.n - (c.fila ? punta.y : punta.x)) >= REGLAS.remueveCarril);
      const r = PASO[p.giros[0] ?? p.dir], va = c.fila ? r.y : r.x, eje = c.fila ? punta.y : punta.x, detras = va > 0 ? eje >= 7 : eje <= 7;
      if (va && detras) assert.ok((c.n - eje) * va < 0, 'carril por delante');
    }
  }
  // Hay que esperar, y en el segundo siguiente no puede haber cucharillazo ni mordisco
  const quieto = JSON.stringify(p.masas), nueva = cuchara && p.cuchara !== cuchara;
  assert.equal(p.remover(), false); assert.equal(JSON.stringify(p.masas), quieto);
  for (let t = 0; t < 20 && p.viva; t++) for (const e of p.tiempo(0.05)) { if (nueva) assert.notEqual(e.contra, 'cuchara'); assert.notEqual(e.tipo, 'mordisco'); }
  if (!p.viva) continue;
  p.taza = p.cuchara = p.mosca = null; p.cogidas = 0;
  p.tiempo(REGLAS.remueveCada - 1.2); assert.equal(p.puedeRemover, false); p.tiempo(0.4); assert.ok(p.puedeRemover); p.viva = false; assert.equal(p.remover(), false);
}
assert.ok(rem.veces > 500 && rem.conTaza > 200 && rem.posada > 100 && rem.cruzando > 100);
// Con el perol casi lleno tampoco se solapa nada
p = new Partida(semilla(3)); p.churro = []; for (let y = 1; y < 14; y++) for (let k = 0; k < 15; k++) { const q = { x: y % 2 ? k : 14 - k, y }; if (enPerol(q)) p.churro.push(q); }
p.masas = [{ x: 7, y: 0 }, { x: 7, y: 14 }]; assert.ok(p.remover()); assert.equal(new Set([...p.churro, ...p.masas].map(clave)).size, p.largo + 2);
console.log('Remover bien.', rem);

const muertes = {}, total = { masas: 0, tazas: 0, mojadas: 0, fuera: 0, moscas: 0, espantadas: 0, mordiscos: 0, cucharas: 0, removidas: 0, largo: 0 }; let pasos = 0;
for (let n = 1; n <= 400; n++) {
  const a = semilla(n * 7919); p = new Partida(a);
  for (let k = 0; k < 1500 && p.viva; k++, pasos++) {
    // Va a la taza o a la masa por el camino con más sitio libre
    const meta = p.taza ?? p.masas[0], c = p.churro[0];
    const libre = q => enPerol(q) && !p.churro.slice(0, -1).some(o => igual(o, q));
    const ops = D.map(d => ({ d, q: { x: c.x + PASO[d].x, y: c.y + PASO[d].y } })).filter(o => libre(o.q))
      .sort((x, y) => (Math.abs(x.q.x - meta.x) + Math.abs(x.q.y - meta.y)) - (Math.abs(y.q.x - meta.x) + Math.abs(y.q.y - meta.y)));
    if (ops[0]) p.girar(ops[0].d);
    if (n % 2 && p.remover()) total.removidas++; // la mitad de las partidas, removiendo siempre que se puede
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
