import { PEROL, REGLAS, SALIDA } from './config.ts';

// Reglas del juego, sin nada de pantalla: así se pueden probar solas (prueba-reglas.mjs)
export interface Casilla { x: number; y: number }
export type Dir = 'arriba' | 'abajo' | 'izq' | 'der';
export const PASO: Record<Dir, Casilla> = { arriba: { x: 0, y: -1 }, abajo: { x: 0, y: 1 }, izq: { x: -1, y: 0 }, der: { x: 1, y: 0 } };
const CONTRARIA: Record<Dir, Dir> = { arriba: 'abajo', abajo: 'arriba', izq: 'der', der: 'izq' };

const aCentro = (c: Casilla) => Math.hypot(c.x - (PEROL.cols - 1) / 2, c.y - (PEROL.filas - 1) / 2);
export const enPerol = (c: Casilla) => aCentro(c) <= PEROL.radio;
/** Primera y última casilla válidas de una fila o columna */
export function tramo(fila: boolean, n: number): [number, number] {
  const total = fila ? PEROL.cols : PEROL.filas, vale = Array.from({ length: total }, (_, k) => k).filter(k => enPerol(fila ? { x: k, y: n } : { x: n, y: k }));
  return [vale[0], vale[vale.length - 1]];
}

export type Suceso =
  | { tipo: 'masa'; en: Casilla; puntos: number }
  | { tipo: 'taza'; en: Casilla }                                       // aparece
  | { tipo: 'tazaFuera'; en: Casilla }
  | { tipo: 'mojar'; en: Casilla; puntos: number; quitadas: Casilla[] } // de la cola hacia la punta
  | { tipo: 'choque'; en: Casilla; contra: Contra }
  | { tipo: 'moscaViene' }
  | { tipo: 'moscaFuera'; en: Casilla; puntos: number }                 // espantada
  | { tipo: 'mordisco'; en: Casilla; quitadas: Casilla[] }
  | { tipo: 'cucharaAvisa' };
export type Contra = 'borde' | 'churro' | 'cuchara';

export interface Mosca { x: number; y: number; desde: Casilla; t: number; posada: boolean }
/** Cruza una fila o una columna; pos es hasta dónde ha llegado la pala, en casillas desde su lado de entrada */
export interface Cuchara { fila: boolean; n: number; sentido: 1 | -1; aviso: number; pos: number }

export class Partida {
  /** La punta es la primera. Al empezar, la cola aún está dentro de la churrera (y negativa) */
  churro: Casilla[] = [0, -1, -2].map(y => ({ x: SALIDA, y }));
  /** Casilla que acaba de dejar la cola, para dibujar el movimiento */
  rastro: Casilla | null = null;
  dir: Dir = 'abajo';
  masas: Casilla[] = [];
  /** Ocupa 2x2 desde esta casilla */
  taza: (Casilla & { queda: number }) | null = null;
  puntos = 0; cogidas = 0; mojadas = 0; masLargo = 3; viva = true;
  mosca: Mosca | null = null;
  cuchara: Cuchara | null = null;
  /** Segundos que faltan para poder remover otra vez */
  hastaRemover = 0;
  private hastaMosca = 1;
  private hastaCuchara = 1;
  private giros: Dir[] = [];
  private pendiente = 0;
  private faltan = REGLAS.masasPorTaza;

  private azar: () => number;

  constructor(azar: () => number = Math.random) { this.azar = azar; this.reponer(); }

  /** Masas que faltan para la próxima taza */
  get paraTaza() { return this.taza ? 0 : Math.max(1, this.faltan); }

  get paso() { return Math.max(REGLAS.pasoMinimo, REGLAS.pasoInicial - this.cogidas * REGLAS.acelera); }
  get largo() { return this.churro.length; }
  /** De 0 a 1 según las masas cogidas */
  get dificultad() { return Math.min(1, this.cogidas / REGLAS.masasAlMaximo); }
  private segun([a, b]: number[]) { return a + (b - a) * this.dificultad; }
  /** Lo que se cobraría mojando ahora mismo */
  get premio() { return REGLAS.puntosMojar * Math.max(0, this.largo - REGLAS.largoMinimo) ** 2; }

  /** Guarda hasta dos giros seguidos; ignora repetir o dar media vuelta */
  girar(d: Dir) {
    const antes = this.giros.at(-1) ?? this.dir;
    if (d === antes || d === CONTRARIA[antes] || this.giros.length >= 2) return false;
    this.giros.push(d);
    return true;
  }

  private get siguiente() { const d = PASO[this.giros[0] ?? this.dir], c = this.churro[0]; return { x: c.x + d.x, y: c.y + d.y }; }

  private choca(c: Casilla): 'borde' | 'churro' | null {
    if (!enPerol(c)) return 'borde';
    // La última casilla se queda libre en este mismo paso, salvo que esté creciendo
    const cuerpo = this.pendiente ? this.churro : this.churro.slice(0, -1);
    return cuerpo.some(p => p.x === c.x && p.y === c.y) ? 'churro' : null;
  }
  get peligro() { return this.choca(this.siguiente) !== null; }

  avanzar(): Suceso[] {
    if (!this.viva) return [];
    const en = this.siguiente, contra = this.choca(en);
    this.dir = this.giros.shift() ?? this.dir;
    if (contra) { this.viva = false; return [{ tipo: 'choque', en, contra }]; }
    const r: Suceso[] = [];
    this.churro.unshift(en);
    if (this.pendiente) { this.pendiente--; this.rastro = null; } else this.rastro = this.churro.pop()!;

    const i = this.masas.findIndex(m => m.x === en.x && m.y === en.y);
    if (i >= 0) {
      this.masas.splice(i, 1);
      this.cogidas++; this.pendiente += REGLAS.crece; this.puntos += REGLAS.puntosMasa;
      r.push({ tipo: 'masa', en, puntos: REGLAS.puntosMasa });
      if (!this.taza && --this.faltan <= 0 && this.ponerTaza()) r.push({ tipo: 'taza', en: this.taza! });
    }
    const t = this.taza;
    if (t && this.dentroTaza(en)) {
      const puntos = this.premio, quitadas = this.churro.splice(REGLAS.largoMinimo).reverse();
      this.puntos += puntos; this.mojadas++; this.pendiente = 0; this.rastro = null;
      this.taza = null; this.faltan = REGLAS.masasPorTaza;
      if (this.mosca?.posada) r.push(this.espantar(0)); // se queda sin sitio
      r.push({ tipo: 'mojar', en: { x: t.x, y: t.y }, puntos, quitadas });
    }
    this.masLargo = Math.max(this.masLargo, this.largo);
    this.reponer();
    return r;
  }

  /** Taza, mosca y cucharilla corren aparte de los pasos. f: cuánto se ha recorrido del paso actual */
  tiempo(dt: number, f = 1): Suceso[] {
    if (!this.viva) return [];
    const r: Suceso[] = [];
    this.hastaRemover = Math.max(0, this.hastaRemover - dt);
    if (this.taza && (this.taza.queda -= dt) <= 0) {
      r.push({ tipo: 'tazaFuera', en: { x: this.taza.x, y: this.taza.y } });
      this.taza = null; this.faltan = REGLAS.masasTrasFallo;
    }
    this.moverMosca(dt, r);
    this.moverCuchara(dt, f, r);
    return r;
  }

  get puedeRemover() { return this.viva && this.hastaRemover <= 0; }

  /** Cambia de sitio todo menos el churro. Nada nuevo queda cerca de la punta, y mosca y cucharilla empiezan de cero */
  remover(): boolean {
    if (!this.puedeRemover) return false;
    this.hastaRemover = REGLAS.remueveCada;
    const lejos = REGLAS.remueveLejos, { masas, taza, mosca, cuchara } = this;
    const otro = (a: Casilla, b: Casilla) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) >= 3; // que se note el cambio
    this.masas = []; this.taza = null;
    if (taza) this.taza = { ...(this.sitioTaza(lejos, q => otro(q, taza)) ?? this.sitioTaza(lejos) ?? { x: taza.x, y: taza.y }), queda: taza.queda };
    for (const m of masas) {
      const c = this.sitioMasa(lejos, q => otro(q, m)) ?? this.sitioMasa(3) ?? (this.ocupada(m) ? null : { ...m });
      if (c) this.masas.push(c);
    }
    if (mosca) {
      // Aunque estuviera posada, tiene que volver a volar hasta la cola
      const c = this.elegir(PEROL.cols, PEROL.filas, q => enPerol(q) && !this.ocupada(q) && this.lejos(q, lejos) && otro(q, mosca));
      if (c) this.mosca = { ...c, desde: c, t: 0, posada: false };
    }
    if (cuchara) {
      const [a, b] = tramo(cuchara.fila, cuchara.n), punta = cuchara.fila ? this.churro[0].y : this.churro[0].x;
      // Si ya está saliendo del perol, que se vaya; si no, avisa otra vez en un carril apartado
      if (cuchara.pos <= b - a + 1) {
        const rumbo = PASO[this.giros[0] ?? this.dir], va = cuchara.fila ? rumbo.y : rumbo.x;
        const carril = (detras: boolean) => this.elegir((cuchara.fila ? PEROL.filas : PEROL.cols) - 1, 1, q => q.x > 0 && Math.abs(q.x - punta) >= REGLAS.remueveCarril && Math.abs(q.x - cuchara.n) >= 2 && !(detras && (q.x - punta) * va > 0));
        const c = carril(true) ?? carril(false); // mejor uno que el churro no vaya a cruzar
        if (c) this.cuchara = { ...cuchara, n: c.x, aviso: this.segun(REGLAS.cucharaAvisa), pos: 0 };
      }
    }
    return true;
  }

  private espantar(puntos: number): Suceso {
    const m = this.mosca!;
    this.mosca = null; this.puntos += puntos; this.hastaMosca = this.segun(REGLAS.moscaCada);
    return { tipo: 'moscaFuera', en: { x: m.x, y: m.y }, puntos };
  }

  private moverMosca(dt: number, r: Suceso[]) {
    const cola = this.churro.at(-1)!, punta = this.churro[0];
    if (!this.mosca) {
      if (this.cogidas < REGLAS.moscaDesde || this.largo < REGLAS.largoMinimo + REGLAS.moscaMuerde || (this.hastaMosca -= dt) > 0) return;
      // Entra por el lado más alejado de la cola
      const desde = { x: cola.x < PEROL.cols / 2 ? PEROL.cols : -1, y: Math.floor(this.azar() * PEROL.filas) };
      this.mosca = { ...desde, desde, t: 0, posada: false };
      r.push({ tipo: 'moscaViene' });
      return;
    }
    const m = this.mosca;
    m.t += dt;
    const k = Math.min(1, m.t / REGLAS.moscaVuela);
    m.x = m.desde.x + (cola.x - m.desde.x) * k; m.y = m.desde.y + (cola.y - m.desde.y) * k;
    m.posada = k === 1;
    if (Math.hypot(m.x - punta.x, m.y - punta.y) <= 1.25) { r.push(this.espantar(REGLAS.puntosMosca)); return; }
    if (m.t < REGLAS.moscaVuela + REGLAS.moscaCome) return;
    const quitadas = this.churro.splice(Math.max(REGLAS.largoMinimo, this.largo - REGLAS.moscaMuerde)).reverse();
    this.rastro = null; this.mosca = null; this.hastaMosca = this.segun(REGLAS.moscaCada);
    r.push({ tipo: 'mordisco', en: { x: m.x, y: m.y }, quitadas });
  }

  private moverCuchara(dt: number, f: number, r: Suceso[]) {
    if (!this.cuchara) {
      if (this.cogidas < REGLAS.cucharaDesde || (this.hastaCuchara -= dt) > 0) return;
      const fila = this.azar() < 0.5;
      this.cuchara = { fila, n: 1 + Math.floor(this.azar() * ((fila ? PEROL.filas : PEROL.cols) - 2)), sentido: this.azar() < 0.5 ? 1 : -1, aviso: this.segun(REGLAS.cucharaAvisa), pos: 0 };
      r.push({ tipo: 'cucharaAvisa' });
      return;
    }
    const c = this.cuchara, [desde, hasta] = tramo(c.fila, c.n), largo = hasta - desde + 1;
    if (c.aviso > 0) { c.aviso -= dt; return; }
    c.pos += dt * this.segun(REGLAS.cucharaVa);
    // Cuenta la casilla donde se ve la punta, que va medio paso por detrás de las reglas
    const p = this.churro[f > 0.5 ? 0 : 1];
    const a = (c.fila ? p.x : p.y) - desde, en = c.sentido > 0 ? a : largo - 1 - a;
    if ((c.fila ? p.y : p.x) === c.n && en + 0.25 < c.pos && en + 0.75 > c.pos - REGLAS.cucharaLargo) {
      this.viva = false; r.push({ tipo: 'choque', en: { ...p }, contra: 'cuchara' });
    } else if (c.pos > largo + REGLAS.cucharaLargo) { this.cuchara = null; this.hastaCuchara = this.segun(REGLAS.cucharaCada); }
  }

  dentroTaza(c: Casilla) { const t = this.taza; return !!t && c.x >= t.x && c.x <= t.x + 1 && c.y >= t.y && c.y <= t.y + 1; }
  private ocupada(c: Casilla) { return this.dentroTaza(c) || [...this.churro, ...this.masas].some(p => p.x === c.x && p.y === c.y); }
  private lejos(c: Casilla, d: number) { const p = this.churro[0]; return Math.abs(p.x - c.x) + Math.abs(p.y - c.y) >= d; }

  private elegir(cols: number, filas: number, vale: (c: Casilla) => boolean): Casilla | null {
    const libres: Casilla[] = [];
    for (let y = 0; y < filas; y++) for (let x = 0; x < cols; x++) if (vale({ x, y })) libres.push({ x, y });
    return libres.length ? libres[Math.floor(this.azar() * libres.length)] : null;
  }
  private sitioMasa(lejos: number, vale: (c: Casilla) => boolean = () => true) {
    return this.elegir(PEROL.cols, PEROL.filas, q => aCentro(q) <= PEROL.radioMasa && !this.ocupada(q) && this.lejos(q, lejos) && vale(q));
  }
  /** Sitio de 2x2 con sus cuatro casillas libres y apartadas de la punta */
  private sitioTaza(lejos: number, vale: (c: Casilla) => boolean = () => true) {
    return this.elegir(PEROL.cols - 1, PEROL.filas - 1, q => vale(q) && [0, 1].every(a => [0, 1].every(b => { const o = { x: q.x + a, y: q.y + b }; return enPerol(o) && !this.ocupada(o) && this.lejos(o, lejos); })));
  }
  private reponer() {
    while (this.masas.length < REGLAS.masas) {
      const c = this.sitioMasa(3);
      if (!c) return;
      this.masas.push(c);
    }
  }
  private ponerTaza() {
    const c = this.elegir(PEROL.cols - 1, PEROL.filas - 1, q => this.lejos(q, 5) && [0, 1].every(a => [0, 1].every(b => { const o = { x: q.x + a, y: q.y + b }; return enPerol(o) && !this.ocupada(o); })));
    if (!c) { this.faltan = 1; return false; }
    this.taza = { ...c, queda: REGLAS.tazaDura };
    return true;
  }
}
