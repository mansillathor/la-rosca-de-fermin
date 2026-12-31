// Efectos de La rosca de Fermín, sintetizados con Web Audio.
// El navegador no permite sonido hasta la primera pulsación del jugador.
let ctx: AudioContext | null = null;
let salida: GainNode | null = null;
let efectos: GainNode | null = null;
let mudo = false;

/** Eco de una sala: ruido que se apaga, algo distinto en cada oído */
export function crearSala(c: AudioContext, dura: number) {
  const b = c.createBuffer(2, Math.ceil(c.sampleRate * dura), c.sampleRate);
  for (const canal of [0, 1]) {
    const d = b.getChannelData(canal);
    let suave = 0;
    for (let i = 0; i < d.length; i++) { const p = i / d.length; suave += ((Math.random() * 2 - 1) - suave) * (0.7 - p * 0.55); d[i] = suave * (1 - p) ** 3; }
  }
  const s = c.createConvolver(); s.buffer = b; return s;
}

export function activarAudio() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      salida = ctx.createGain();
      salida.gain.value = mudo ? 0 : 0.35;
      // Tope final: si coinciden muchos sonidos, los contiene en vez de distorsionar
      const tope = ctx.createDynamicsCompressor();
      tope.threshold.value = -9; tope.knee.value = 6; tope.ratio.value = 12; tope.attack.value = 0.002; tope.release.value = 0.15;
      salida.connect(tope).connect(ctx.destination);
      // Un poco de sala solo para los efectos
      const sala = crearSala(ctx, 0.9), envio = ctx.createGain();
      efectos = ctx.createGain(); envio.gain.value = 0.16;
      efectos.connect(salida); efectos.connect(envio).connect(sala).connect(salida);
    }
    if (ctx.state !== 'running') void ctx.resume().catch(() => {}); // también tras una llamada o un aviso del iPhone
  } catch { ctx = null; }
}

// En el móvil solo vale levantar el dedo: al ponerlo, el navegador aún no deja sonar
for (const suceso of ['touchend', 'pointerup', 'mousedown', 'click', 'keydown']) window.addEventListener(suceso, () => { if (ctx?.state !== 'running') activarAudio(); }, true);

export function alternarSonido(): boolean {
  mudo = !mudo;
  if (salida) salida.gain.value = mudo ? 0 : 0.35;
  return mudo;
}

// Tono con entrada suave (sin chasquido) y, si se pide, filtro para quitarle aspereza
function tono(tipo: OscillatorType, de: number, a: number, dur: number, vol: number, espera = 0, corte = 0) {
  if (!ctx || !salida || ctx.state !== 'running') return;
  const t = ctx.currentTime + espera;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(de, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, a), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  if (corte) { const q = ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(corte, t); q.frequency.exponentialRampToValueAtTime(Math.max(120, corte * 0.3), t + dur); o.connect(q).connect(g); } else o.connect(g);
  g.connect(efectos ?? salida);
  o.start(t); o.stop(t + dur);
}

// Soplo de ruido. "a" mueve el filtro hasta otra frecuencia; "ataque" hace que entre poco a poco
function ruido(dur: number, vol: number, corte: number, o: { tipo?: BiquadFilterType; a?: number; espera?: number; ataque?: number; q?: number } = {}) {
  if (!ctx || !salida || ctx.state !== 'running') return;
  const t = ctx.currentTime + (o.espera ?? 0);
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const f = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain();
  f.buffer = b; q.type = o.tipo ?? 'lowpass'; q.Q.value = o.q ?? 1;
  q.frequency.setValueAtTime(corte, t);
  if (o.a) q.frequency.exponentialRampToValueAtTime(o.a, t + dur);
  g.gain.setValueAtTime(o.ataque ? 0.001 : vol, t);
  if (o.ataque) g.gain.exponentialRampToValueAtTime(vol, t + o.ataque);
  f.connect(q).connect(g).connect(efectos ?? salida);
  f.start(t);
}

const azar = (a: number, b: number) => a + Math.random() * (b - a);
// Burbuja: un tono que sube muy deprisa, como una gota al caer en una taza
const burbuja = (f: number, vol: number, espera = 0, dur = 0.07) => tono('sine', f, f * 2.3, dur, vol, espera);
// Aceite saltando: chasquidos sueltos y agudos
const chasquidos = (n: number, durante: number, vol: number) => {
  for (let i = 0; i < n; i++) ruido(0.012, azar(vol * 0.5, vol), azar(3500, 8000), { tipo: 'bandpass', espera: azar(0, durante), q: 2 });
};

// Lámina de madera, como una marimba: cálida y corta
const lamina = (f: number, vol: number, espera = 0, dur = 0.35) => { tono('sine', f, f, dur, vol, espera); tono('sine', f * 4, f * 4, dur * 0.25, vol * 0.3, espera); tono('sine', f * 9.2, f * 9.2, 0.03, vol * 0.12, espera); };
// Campanilla de cristal
const cristal = (f: number, vol: number, espera = 0, dur = 0.7) => { tono('sine', f, f, dur, vol, espera); tono('sine', f * 2.76, f * 2.76, dur * 0.45, vol * 0.35, espera); tono('sine', f * 5.4, f * 5.4, dur * 0.2, vol * 0.14, espera); };
// Golpe grave y redondo
const bombazo = (vol: number, dur = 0.35, de = 150, a = 38) => { tono('sine', de, a, dur, vol); tono('triangle', de * 2.4, a * 2, dur * 0.25, vol * 0.4); };

// La menor con sol sostenido, como la rumba de la partida
const ESCALA = [440, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.7, 1318.5];

export const sfx = {
  /** Masa: plop y nota que sube con cada una hasta que se moja, para que se oiga crecer el churro */
  masa: (n: number) => { burbuja(300, 0.28, 0, 0.06); lamina(ESCALA[Math.min(n, ESCALA.length - 1)], 0.24, 0.02, 0.3); chasquidos(4, 0.12, 0.35); },
  // Cucharilla que tintinea en la loza
  taza: () => { cristal(1318.5, 0.17, 0, 0.5); cristal(1760, 0.19, 0.1, 0.5); cristal(2093, 0.15, 0.2, 0.8); },
  /** Mojar: chapuzón y rasgueo final. Más notas cuanto más largo era el churro */
  mojar: (quitadas: number) => {
    ruido(0.35, 0.75, 2800, { a: 300 }); bombazo(0.55, 0.3, 170, 45);
    for (let i = 0; i < 5; i++) burbuja(azar(200, 480), 0.2, 0.08 + i * 0.07);
    const notas = [440, 554.37, 659.25, 880, 1108.7, 1318.5, 1760].slice(0, 3 + Math.min(4, Math.floor(quitadas / 4)));
    notas.forEach((f, i) => lamina(f, 0.26, 0.1 + i * 0.06, 0.5));
  },
  // Zumbido que va y viene
  mosca: () => { for (let i = 0; i < 3; i++) { tono('sawtooth', 175 + i * 22, 215 - i * 14, 0.22, 0.13, i * 0.2, 1300); tono('sawtooth', 181 + i * 22, 208 - i * 14, 0.22, 0.1, i * 0.2, 1300); } },
  espantar: () => { ruido(0.12, 0.4, 900, { tipo: 'bandpass', a: 4200 }); tono('sawtooth', 220, 620, 0.2, 0.12, 0.05, 1800); lamina(1046.5, 0.2, 0.05, 0.2); },
  // Bocado crujiente
  mordisco: () => { for (let i = 0; i < 4; i++) ruido(0.045, 0.75, azar(1400, 3200), { tipo: 'bandpass', espera: i * 0.05 }); tono('triangle', 330, 165, 0.35, 0.28, 0.1); },
  // Metal contra el borde: dos golpes de aviso
  cuchara: () => { for (const t of [0, 0.2]) { cristal(932.3, 0.24, t, 0.35); cristal(1244.5, 0.17, t, 0.3); } },
  // Espumadera dando vueltas: dos pasadas de aceite, roce de metal y borboteo
  remover: () => {
    for (const t of [0, 0.36]) { ruido(0.42, 0.5, 500, { tipo: 'bandpass', a: 2200, espera: t, ataque: 0.16, q: 0.8 }); cristal(830.6, 0.08, t + 0.05, 0.2); }
    for (let i = 0; i < 7; i++) burbuja(azar(180, 420), 0.15, 0.06 + i * 0.1);
    chasquidos(8, 0.7, 0.35);
  },
  choque: () => { bombazo(0.9, 0.4, 190, 40); ruido(0.7, 0.55, 5200, { tipo: 'bandpass', a: 1500, q: 0.6 }); chasquidos(12, 0.5, 0.8); },
  empezar: () => { ruido(0.45, 0.16, 700, { tipo: 'bandpass', a: 5000, ataque: 0.35 }); [440, 523.25, 659.25, 880].forEach((f, i) => lamina(f, 0.24, i * 0.08, 0.35)); },
  // Cadencia que baja: la, sol, fa, mi
  fin: () => { [[440, 523.25, 659.25], [392, 493.88, 587.33], [349.23, 440, 523.25], [329.63, 415.3, 493.88]].forEach((ac, i) => ac.forEach((f, j) => lamina(f, 0.17, i * 0.24 + j * 0.018, i === 3 ? 1.3 : 0.4))); },
  record: () => { [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, i) => lamina(f, 0.24, i * 0.09, 0.45)); cristal(2093, 0.12, 0.62, 1); },
  boton: () => { lamina(880, 0.34, 0, 0.09); ruido(0.02, 0.3, 2600, { tipo: 'bandpass' }); },
};

/** Lo que necesita music.ts: el reloj de audio y por dónde sale */
export const motor = {
  get ctx() { return ctx && ctx.state === 'running' ? ctx : null; },
  get salida() { return salida; },
};
