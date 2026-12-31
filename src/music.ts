import { crearSala, motor } from './audio';

// Música original de La rosca de Fermín, generada al vuelo: un vals de organillo en la portada
// y una rumba con guitarra, palmas y cajón en la partida, que se anima mientras hay taza.
export type Modo = 'portada' | 'partida';

/** [paso del compás, nota, duración en pasos]. Un paso es una semicorchea */
type Nota = [number, number, number];
interface Compas { bajo: number; acorde: number[]; melodia: Nota[] }
const LAm = [52, 57, 60, 64], SOL = [50, 55, 59, 62], FA = [53, 57, 60, 65], MI = [52, 56, 59, 64], REm = [50, 57, 62, 65], DO = [52, 55, 60, 64], MIm = [52, 55, 59, 64];
const c1 = (bajo: number, acorde: number[], melodia: Nota[]): Compas => ({ bajo, acorde, melodia });

const TEMAS: Record<Modo, { pasos: number; compases: Compas[] }> = {
  portada: { pasos: 12, compases: [ // vals en do
    c1(48, DO, [[0, 79, 4], [4, 76, 4], [8, 79, 4]]), c1(43, DO, [[0, 84, 8], [8, 83, 4]]), c1(50, REm, [[0, 81, 4], [4, 77, 4], [8, 81, 4]]), c1(43, SOL, [[0, 79, 10]]),
    c1(52, MIm, [[0, 76, 4], [4, 79, 4], [8, 83, 4]]), c1(45, LAm, [[0, 81, 6], [6, 79, 2], [8, 76, 4]]), c1(50, REm, [[0, 77, 4], [4, 76, 4], [8, 74, 4]]), c1(43, SOL, [[0, 71, 4], [4, 74, 4], [8, 79, 4]]),
    c1(41, FA, [[0, 81, 4], [4, 84, 4], [8, 81, 4]]), c1(48, DO, [[0, 79, 6], [6, 76, 2], [8, 79, 4]]), c1(50, REm, [[0, 77, 4], [4, 74, 4], [8, 77, 4]]), c1(45, LAm, [[0, 76, 10]]),
    c1(41, FA, [[0, 69, 4], [4, 72, 4], [8, 77, 4]]), c1(48, DO, [[0, 76, 6], [6, 74, 2], [8, 72, 4]]), c1(43, SOL, [[0, 74, 4], [4, 71, 4], [8, 74, 4]]), c1(48, DO, [[0, 72, 10]]),
  ] },
  partida: { pasos: 16, compases: [ // rumba en la menor: copla y estribillo
    c1(45, LAm, [[0, 76, 3], [3, 74, 1], [4, 72, 2], [6, 74, 2], [8, 76, 4], [14, 74, 2]]), c1(43, SOL, [[0, 74, 3], [3, 72, 1], [4, 71, 2], [6, 72, 2], [8, 74, 5]]),
    c1(41, FA, [[0, 72, 3], [3, 71, 1], [4, 69, 2], [6, 71, 2], [8, 72, 4], [14, 71, 2]]), c1(40, MI, [[0, 68, 3], [3, 69, 1], [4, 71, 4], [10, 72, 1], [11, 71, 1], [12, 68, 3]]),
    c1(38, REm, [[0, 69, 2], [2, 74, 2], [4, 77, 3], [8, 76, 2], [10, 74, 2], [12, 77, 3]]), c1(48, DO, [[0, 76, 3], [4, 72, 3], [8, 79, 4], [13, 77, 1], [14, 76, 2]]),
    c1(41, FA, [[0, 77, 2], [2, 76, 2], [4, 74, 2], [6, 72, 2], [8, 74, 2], [10, 72, 2], [12, 69, 3]]), c1(40, MI, [[0, 71, 3], [3, 72, 1], [4, 71, 1], [5, 69, 1], [6, 68, 4], [12, 64, 3]]),
    c1(41, FA, [[0, 81, 4], [6, 79, 2], [8, 77, 3], [12, 76, 3]]), c1(43, SOL, [[0, 74, 3], [4, 76, 2], [6, 77, 2], [8, 79, 5]]),
    c1(48, DO, [[0, 79, 4], [6, 77, 2], [8, 76, 3], [12, 74, 3]]), c1(45, LAm, [[0, 72, 3], [4, 74, 2], [6, 72, 2], [8, 69, 6]]),
    c1(38, REm, [[0, 74, 2], [3, 74, 2], [6, 77, 2], [8, 81, 4], [14, 79, 2]]), c1(40, MI, [[0, 80, 3], [4, 77, 2], [6, 76, 2], [8, 74, 2], [10, 71, 2], [12, 68, 3]]),
    c1(45, LAm, [[0, 69, 2], [3, 72, 2], [6, 76, 2], [8, 81, 5]]), c1(40, MI, [[0, 76, 2], [4, 74, 1], [5, 72, 1], [6, 71, 3], [12, 68, 3]]),
  ] },
};

const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
let modo: Modo = 'portada', tempo = 126, paso = 0, siguiente = 0, animada = false, reloj: number | undefined;

// ---------- Mesa de mezclas: se crea una por tema, para que al cambiar se funda la anterior ----------
interface Mesa { todo: GainNode; eco: GainNode; retardo: DelayNode }
let mesa: Mesa | null = null;
let sala: ConvolverNode | null = null, soplo: AudioBuffer | null = null;

export function abrirMesa(c: AudioContext, salida: AudioNode): Mesa {
  if (!sala) sala = crearSala(c, 1.8);
  const g = (v: number) => { const n = c.createGain(); n.gain.value = v; return n; };
  const todo = g(1), eco = g(0.3), vuelta = g(0.22), retardo = c.createDelay(1);
  retardo.delayTime.value = 45 / tempo; // corchea con puntillo
  eco.connect(sala); sala.connect(todo);
  retardo.connect(vuelta).connect(retardo); vuelta.connect(todo); vuelta.connect(eco);
  todo.connect(salida);
  return { todo, eco, retardo };
}
function cerrarMesa(dura: number) {
  const c = motor.ctx, m = mesa;
  mesa = null;
  if (!m) return;
  const cortar = () => { m.todo.disconnect(); m.eco.disconnect(); sala?.disconnect(m.todo); };
  if (!c) { cortar(); return; }
  m.todo.gain.setTargetAtTime(0, c.currentTime, dura / 4);
  window.setTimeout(cortar, dura * 1000 + 100);
}

// ---------- Instrumentos ----------
interface Voz { tipo?: OscillatorType; f: number; t: number; dur: number; vol: number; entra?: number; corte?: number; hasta?: number; q?: number; desafina?: number; a: AudioNode[] }
function voz(c: AudioContext, v: Voz) {
  const g = c.createGain(), fin = v.t + v.dur;
  g.gain.setValueAtTime(0.0001, v.t);
  g.gain.exponentialRampToValueAtTime(v.vol, v.t + (v.entra ?? 0.005));
  g.gain.exponentialRampToValueAtTime(0.0004, fin);
  let destino: AudioNode = g;
  if (v.corte) {
    const q = c.createBiquadFilter();
    q.type = 'lowpass'; q.Q.value = v.q ?? 1; q.frequency.setValueAtTime(v.corte, v.t);
    if (v.hasta) q.frequency.exponentialRampToValueAtTime(v.hasta, v.t + v.dur * 0.7);
    q.connect(g); destino = q;
  }
  for (const d of v.desafina ? [-v.desafina, v.desafina] : [0]) {
    const o = c.createOscillator();
    o.type = v.tipo ?? 'sine'; o.frequency.value = v.f; o.detune.value = d;
    o.connect(destino); o.start(v.t); o.stop(fin);
  }
  for (const n of v.a) g.connect(n);
}

function golpeRuido(c: AudioContext, t: number, dur: number, vol: number, tipo: BiquadFilterType, corte: number, a: AudioNode[], q = 0.8) {
  if (!soplo) {
    soplo = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = soplo.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = soplo; f.type = tipo; f.frequency.value = corte; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.connect(f).connect(g); for (const n of a) g.connect(n);
  s.start(t, Math.random() * 0.4, dur);
}

// Cuerda de guitarra (Karplus-Strong): un soplo de ruido que da vueltas y se apaga. Se calcula una vez por nota
const cuerdas = new Map<number, { b: AudioBuffer; ritmo: number }>();
function cuerda(c: BaseAudioContext, n: number) {
  let q = cuerdas.get(n);
  if (q) return q;
  const sr = c.sampleRate, f = hz(n), largo = Math.round(sr / f), b = c.createBuffer(1, Math.ceil(sr * 1.3), sr), d = b.getChannelData(0);
  let suave = 0, media = 0, tope = 0;
  for (let i = 0; i < largo; i++) { suave += (Math.random() * 2 - 1 - suave) * 0.45; d[i] = suave; media += suave / largo; }
  for (let i = 0; i < largo; i++) d[i] -= media;
  const apaga = 0.5 * 0.001 ** (1 / (f * 1.6)); // -60 dB en 1,6 s
  for (let i = largo; i < d.length; i++) d[i] = apaga * (d[i - largo] + (i > largo ? d[i - largo - 1] : 0));
  for (const v of d) tope = Math.max(tope, Math.abs(v));
  for (let i = 0; i < d.length; i++) d[i] *= (1 / tope) * Math.min(1, (d.length - i) / 2000);
  q = { b, ritmo: (f * (largo + 0.5)) / sr }; // corrige el redondeo del periodo
  cuerdas.set(n, q);
  return q;
}

export function instrumentos(c: AudioContext, m: Mesa) {
  const guitarra = (n: number, t: number, dur: number, vol: number, eco = true) => {
    const { b, ritmo } = cuerda(c, n), s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; s.playbackRate.value = ritmo;
    g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0.0001, t + dur, 0.05);
    s.connect(g).connect(m.todo); if (eco) g.connect(m.eco);
    s.start(t); s.stop(t + dur + 0.3);
  };
  return {
    guitarra,
    rasgueo(notas: number[], t: number, dur: number, vol: number, abajo: boolean) { (abajo ? notas : [...notas].reverse()).forEach((n, i) => guitarra(n, t + i * 0.009, dur, vol * (abajo ? 1 : 0.8), false)); },
    bajo(n: number, t: number, dur: number, vol: number) { voz(c, { f: hz(n), t, dur, vol, a: [m.todo] }); voz(c, { tipo: 'triangle', f: hz(n), t, dur: dur * 0.7, vol: vol * 0.5, corte: 700, hasta: 200, a: [m.todo] }); },
    cajon(t: number, vol: number, grave: boolean) {
      if (grave) { voz(c, { f: 82, t, dur: 0.2, vol, entra: 0.002, a: [m.todo] }); golpeRuido(c, t, 0.05, vol * 0.5, 'lowpass', 500, [m.todo]); } else { golpeRuido(c, t, 0.07, vol, 'bandpass', 2300, [m.todo, m.eco], 0.6); voz(c, { f: 230, t, dur: 0.06, vol: vol * 0.5, entra: 0.002, a: [m.todo] }); }
    },
    palmas(t: number, vol: number) { for (const d of [0, 0.009, 0.019]) golpeRuido(c, t + d, d > 0.01 ? 0.07 : 0.015, vol, 'bandpass', 1250 + d * 20000, [m.todo, m.eco], 1.2); },
    // Organillo: lengüeta metálica con octava
    organillo(n: number, t: number, dur: number, vol: number) { voz(c, { tipo: 'triangle', f: hz(n), t, dur: dur + 0.25, vol, entra: 0.003, a: [m.todo, m.eco] }); voz(c, { f: hz(n + 12), t, dur: dur * 0.6 + 0.1, vol: vol * 0.45, entra: 0.002, desafina: 6, a: [m.todo, m.eco] }); voz(c, { f: hz(n + 31), t, dur: 0.06, vol: vol * 0.2, entra: 0.001, a: [m.todo] }); },
    acordeon(n: number, t: number, dur: number, vol: number) { voz(c, { tipo: 'sawtooth', f: hz(n), t, dur: dur + 0.08, vol, entra: 0.03, corte: 2300, desafina: 8, a: [m.todo, m.eco] }); },
  };
}

// ---------- Arreglos: qué suena en cada semicorchea ----------
export function tocar(c: AudioContext, m: Mesa, p: number, t: number, conTaza = animada, cual = modo, bpm = tempo) {
  const i = instrumentos(c, m), { pasos, compases } = TEMAS[cual], s = p % pasos, total = Math.floor(p / pasos), k = total % compases.length;
  const vuelta = Math.floor(total / compases.length), { bajo, acorde, melodia } = compases[k], pulso = 15 / bpm;
  const canta = (f: (nota: number, dur: number) => void) => { for (const [cuando, nota, dura] of melodia) if (cuando === s) f(nota, dura * pulso); };
  const en = (...q: number[]) => q.includes(s);

  if (cual === 'portada') {
    if (s === 0) i.bajo(bajo, t, pulso * 5, 0.24);
    if (en(4, 8)) { i.rasgueo(acorde.slice(1), t, pulso * 2.5, 0.09, true); i.cajon(t, 0.035, false); }
    canta((n, d) => i.organillo(n, t, d, 0.1));
    if (vuelta % 2) canta((n, d) => i.acordeon(n - 12, t, d, 0.028));
    return;
  }

  // Tres vueltas: guitarra, acordeón y los dos juntos. En la primera, la percusión entra en el segundo compás
  const parte = vuelta % 3, estribillo = k >= 8, llena = total > 0;
  if (en(0, 3, 6, 8, 11, 14)) i.rasgueo(acorde, t, pulso * 1.6, s % 8 === 0 ? 0.15 : 0.105, !en(3, 11));
  if (en(4, 12)) i.rasgueo(acorde.slice(0, 2), t, 0.03, 0.12, true); // cuerda apagada
  if (en(0, 6, 8, 14)) i.bajo(en(6) ? bajo + 7 : bajo, t, pulso * (en(0, 8) ? 4 : 2), 0.27);
  if (llena) {
    if (en(0, 6, 8)) i.cajon(t, s === 6 ? 0.3 : 0.42, true);
    if (en(4, 12)) i.cajon(t, 0.2, false);
    if (en(2, 7, 10, 15)) i.cajon(t, 0.06, false);
    if (en(4, 12) || (estribillo && en(7, 15))) i.palmas(t, 0.14);
    if (conTaza && en(2, 3, 6, 10, 11, 14)) i.palmas(t, en(6, 14) ? 0.13 : 0.08); // palmas a contratiempo: hay taza
    if (k % 8 === 7 && s >= 12) i.cajon(t, 0.08 + (s - 12) * 0.05, false);
  }
  canta((n, d) => {
    if (parte !== 1) i.guitarra(n, t, d + 0.1, 0.3);
    if (parte !== 0) i.acordeon(parte === 1 ? n : n - 12, t, d, 0.05);
    if (conTaza) i.organillo(n + 12, t, d * 0.6, 0.03);
  });
}

export const musica = {
  iniciar(m: Modo, bpm: number) {
    if (m !== modo) { paso = 0; cerrarMesa(0.5); } // cada tema empieza por el principio
    modo = m; tempo = bpm;
    if (mesa) mesa.retardo.delayTime.value = 45 / tempo;
    if (reloj !== undefined) return;
    siguiente = 0;
    reloj = window.setInterval(() => {
      const c = motor.ctx, salida = motor.salida;
      if (!c || !salida) return;
      mesa ??= abrirMesa(c, salida);
      if (siguiente < c.currentTime) siguiente = c.currentTime + 0.05;
      while (siguiente < c.currentTime + 0.2) { tocar(c, mesa, paso++, siguiente); siguiente += 15 / tempo; }
    }, 60);
  },
  /** Más palmas y segunda voz mientras la taza espera */
  animar(si: boolean) { animada = si; },
  parar(volver = true) { window.clearInterval(reloj); reloj = undefined; if (volver) paso = 0; cerrarMesa(0.3); },
};
