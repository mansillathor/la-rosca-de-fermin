import Phaser from 'phaser';
import { PEROL } from './config';
import { ESTRIAS } from './dibujos';
import type { Casilla } from './reglas';

const ESCALA = PEROL.casilla / 36; // los dibujos están hechos para casillas de 36
const RODAJAS = 5; // por casilla
const CAPAS = [['sombra', 5], ['borde', 6], ['relleno', 7], ['estria0', 8]] as const;
export const centro = (c: Casilla) => ({ x: PEROL.x + (c.x + 0.5) * PEROL.casilla, y: PEROL.y + (c.y + 0.5) * PEROL.casilla });

/** Dibuja el churro como un tubo continuo que se desliza entre casillas, con los giros redondeados */
export class Churro {
  readonly punta: Phaser.GameObjects.Image;
  private cola: Phaser.GameObjects.Image;
  private capas: Phaser.GameObjects.Image[][] = CAPAS.map(() => []);
  private usadas = 0;
  private giro = Math.PI;

  constructor(private s: Phaser.Scene) { this.punta = s.add.image(0, 0, 'punta').setScale(ESCALA).setDepth(9.1); this.cola = s.add.image(0, 0, 'cola').setScale(ESCALA).setDepth(9); }

  /** f: de 0 a 1, cuánto se ha recorrido del paso actual */
  pintar(celdas: Casilla[], rastro: Casilla | null, f: number, dt: number) {
    const n = celdas.length, todas = rastro ? [...celdas, rastro] : celdas, C = PEROL.casilla;
    // u es la posición a lo largo del churro: la casilla i va de -i (atrás) a -i + 1 (delante)
    const en = (u: number) => {
      const i = Math.min(todas.length - 1, Math.max(0, Math.ceil(-u))), t = u + i, c = centro(todas[i]);
      const a = todas[i - 1], b = todas[i + 1], ref = a ?? b;
      const hacia = (q: Casilla | undefined, si: number) => (q ? { x: (q.x - todas[i].x) * C / 2, y: (q.y - todas[i].y) * C / 2 } : { x: (todas[i].x - ref.x) * C / 2 * si, y: (todas[i].y - ref.y) * C / 2 * si });
      const atras = hacia(b, 1), alante = hacia(a, 1);
      const recta = t < 0.5 ? { x: atras.x * (1 - 2 * t), y: atras.y * (1 - 2 * t) } : { x: alante.x * (2 * t - 1), y: alante.y * (2 * t - 1) };
      const curva = { x: (1 - t) ** 2 * atras.x + t * t * alante.x, y: (1 - t) ** 2 * atras.y + t * t * alante.y };
      const w = i === 1 ? Math.min(1, f * 2) : 1; // el giro recién hecho se redondea poco a poco
      return { x: c.x + recta.x + (curva.x - recta.x) * w, y: c.y + recta.y + (curva.y - recta.y) * w };
    };
    const cabeza = f - 0.5, cola = rastro ? f + 0.5 - n : 1.5 - n;
    const angulo = (u: number) => { const p = en(Math.max(cola, u - 0.06)), q = en(Math.min(cabeza, u + 0.06)); return Math.atan2(q.y - p.y, q.x - p.x); };

    let k = 0;
    const rodaja = (u: number, v: number) => {
      const p = en(u), a = angulo(u);
      CAPAS.forEach(([clave, prof], j) => {
        const o = this.capas[j][k] ??= this.s.add.image(0, 0, clave).setScale(ESCALA).setDepth(prof);
        o.setVisible(true).setPosition(p.x + (j ? 0 : 3), p.y + (j ? 0 : 6));
        if (j === 3) o.setRotation(a).setTexture(`estria${v % ESTRIAS}`);
      });
      k++;
    };
    rodaja(cola, 0);
    for (let i = todas.length - 1; i >= 0; i--) for (let r = 0; r < RODAJAS; r++) {
      const u = -i + (r + 0.5) / RODAJAS;
      if (u > cola && u < cabeza) rodaja(u, todas[i].x * 7 + todas[i].y * 5 + r * 3);
    }
    for (let i = k; i < this.usadas; i++) for (const c of this.capas) c[i].setVisible(false);
    this.usadas = k;

    const p = en(cabeza);
    this.giro = Phaser.Math.Angle.RotateTo(this.giro, angulo(cabeza) + Math.PI / 2, dt * 22);
    this.punta.setPosition(p.x, p.y).setRotation(this.giro);
    const q = en(cola);
    this.cola.setPosition(q.x, q.y).setRotation(angulo(cola) - Math.PI / 2);
  }
}
