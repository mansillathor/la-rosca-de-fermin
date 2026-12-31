import Phaser from 'phaser';
import { agitar } from './agitar';
import { activarAudio, alternarSonido, sfx } from './audio';
import { RES } from './alta';
import { centro, Churro } from './churro';
import { ANCHO, CENTRO, DESLIZ, FUENTE, PEROL, REGLAS, REMOVER, SALIDA } from './config';
import { ponerDibujos } from './dibujos';
import { musica } from './music';
import { anotar, mejor, ponerNombre, tabla, ultimoNombre } from './records';
import { Partida, tramo, type Casilla, type Contra, type Dir, type Suceso } from './reglas';
import { salirDelJuego } from './salir';
import { encajar, T } from './textos';

const TECLAS: Record<string, Dir> = { ArrowUp: 'arriba', KeyW: 'arriba', ArrowDown: 'abajo', KeyS: 'abajo', ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der' };
const APUNTA: Record<Dir, number> = { arriba: 0, der: 90, abajo: 180, izq: -90 }; // ángulo de la espumadera
const tactil = () => window.matchMedia('(pointer: coarse)').matches;
const RUEDAS = [160, 270, 380], RUEDA_Y = 560; // las tres letras del nombre
const vibrar = (ms: number | number[]) => { try { navigator.vibrate?.(ms); } catch { /* no disponible */ } };
const FERMIN = 1.35; // tamaño del churrero
const MANO = { x: 67, y: 349 };
type Punto = { x: number; y: number };
type Texto = Phaser.GameObjects.Text;

export class Juego extends Phaser.Scene {
  estado: 'portada' | 'jugando' | 'pausa' | 'fin' | 'nombre' | 'tabla' | 'menu' = 'portada';
  partida = new Partida();
  private churro!: Churro;
  private masas: Phaser.GameObjects.Image[] = [];
  private taza!: Phaser.GameObjects.Image;
  private aro!: Phaser.GameObjects.Graphics;
  private premio!: Texto;
  private mosca!: Phaser.GameObjects.Image;
  private cuchara!: Phaser.GameObjects.Image;
  private carril!: Phaser.GameObjects.Graphics;
  private recado = { t: '', queda: 0 }; // aviso que ocupa un momento la barra de abajo
  private mano!: Phaser.GameObjects.Image;
  private fermin!: Phaser.GameObjects.Image;
  private llamas: { fuera: Phaser.GameObjects.Image; dentro: Phaser.GameObjects.Image; alto: number; fase: number }[] = [];
  private manivela!: Phaser.GameObjects.Image;
  private migas!: Phaser.GameObjects.Particles.ParticleEmitter;
  private salpica!: Phaser.GameObjects.Particles.ParticleEmitter;
  private fritura!: Phaser.GameObjects.Particles.ParticleEmitter;
  private reflejos: Phaser.GameObjects.Image[] = [];
  private hastaFritura = 0;
  private puntos!: Texto; private record!: Texto; private largo!: Texto; private barra!: Texto;
  private btnSonido!: Phaser.GameObjects.Image;
  private panel: Phaser.GameObjects.GameObject[] = [];
  private acumulado = 0;
  private espera = 0;   // respiro al empezar y al volver de la pausa
  private reloj = 0;    // tiempo en la pantalla actual
  private vueltas = 0;  // lo que le queda por girar a la manivela
  private dedo: { id: number; x: number; y: number } | null = null;
  private toque: { id: number; x: number; y: number; t: number } | null = null; // empezó sobre Fermín: si no desliza, remueve
  private removiendo = REMOVER.mano;  // segundos desde que empezó a remover
  private remolino = 0;               // lo que ha girado el aceite
  private origen = new WeakMap<object, Punto>(); // desde dónde se desliza cada cosa
  private carrilDe: { n: number; desde: number; hasta: number } | null = null;
  private onda!: Phaser.GameObjects.Graphics;
  private ficha!: Phaser.GameObjects.Container;
  private fichaBarra!: Phaser.GameObjects.Rectangle;
  private fichaTexto!: Texto;
  private puesto = -1;  // sitio en la tabla de la última partida, -1 si no entra
  private seguidas = 0; // masas desde la última taza, para la nota que sube
  private letras = [0, 0, 0];
  private activa = 0;
  private ruedas: Texto[] = [];
  private marco!: Phaser.GameObjects.Rectangle;
  private btnMenu!: Phaser.GameObjects.Container;
  private opciones: { y: number; caja: Phaser.GameObjects.Rectangle; hacer: () => void }[] = [];
  private elegida = 0;
  private enPartida = false; // el menú se ha abierto a media partida
  private alInicio = false;  // después de la tabla, volver a la portada
  private btnRecords!: Phaser.GameObjects.Container;

  constructor() { super('Juego'); }

  create() {
    this.cameras.main.setOrigin(0, 0).setZoom(RES);
    ponerDibujos(this);
    const texto = (x: number, y: number, tam: number, color: string) => this.add.text(x, y, '', { fontFamily: FUENTE, fontSize: `${tam}px`, color, align: 'center', lineSpacing: 12 }).setDepth(20);
    this.add.image(0, 0, 'escena').setOrigin(0);
    this.add.image(0, 0, 'perol').setOrigin(0).setDepth(1);

    // Fermín, su mano y la churrera (tapa la cola del churro al salir)
    const x = centro({ x: SALIDA, y: 0 }).x;
    // Fuego: detrás del perol, con chispas que suben por los lados
    this.llamas = Array.from({ length: 13 }, (_, i) => ({
      fuera: this.add.image(6 + i * 44, 858, 'llama').setOrigin(0.5, 0.957).setDepth(0.7 + (i % 2) * 0.05),
      dentro: this.add.image(6 + i * 44, 858, 'llamaDentro').setOrigin(0.5, 0.917).setDepth(0.8),
      alto: i % 2 ? 0.95 : 1.25, fase: i * 1.9,
    }));
    this.add.particles(0, 0, 'px', { x: { min: 0, max: ANCHO }, y: { min: 800, max: 845 }, speedY: { min: -150, max: -70 }, speedX: { min: -22, max: 22 }, lifespan: { min: 500, max: 1100 }, scale: { start: 0.9, end: 0 }, tint: [0xffd24a, 0xff8a1e, 0xe8432e], frequency: 70 }).setDepth(0.85);
    this.add.rectangle(ANCHO / 2, 862, ANCHO, 12, 0xfff3e0).setDepth(0.9); // el borde del mostrador tapa el pie de las llamas

    this.fermin = this.add.image(128, 402, 'fermin').setOrigin(0.5, 1).setScale(FERMIN).setDepth(0.5);
    this.manivela = this.add.image(x + 46, 232, 'manivela').setScale(1.1).setDepth(13);
    this.add.image(x, 238, 'churrera').setScale(1.1).setDepth(12);
    this.mano = this.add.image(MANO.x, MANO.y, 'mano').setScale(FERMIN).setOrigin(0.5, 0.87).setDepth(13);

    // Aceite hirviendo: reflejos, borbotones por todo el perol y espuma junto al cobre
    this.reflejos = Array.from({ length: 6 }, () => this.add.image(0, 0, 'reflejo').setDepth(1.2).setAlpha(0.7));
    const zona = (radio: number) => ({ type: 'random' as const, source: { getRandomPoint: (v: Phaser.Types.Math.Vector2Like) => { const a = Math.random() * Math.PI * 2, q = Math.sqrt(Math.random()) * radio; v.x = Math.cos(a) * q; v.y = Math.sin(a) * q; } } });
    const orilla = { type: 'random' as const, source: { getRandomPoint: (v: Phaser.Types.Math.Vector2Like) => { const a = Math.random() * Math.PI * 2, q = PEROL.aceite - 6 - Math.random() * 16; v.x = Math.cos(a) * q; v.y = Math.sin(a) * q; } } };
    // Crecen, y al final se hinchan de golpe y revientan
    const burbuja = (max: number, vida: number, alfa: number) => ({
      lifespan: { min: vida * 0.6, max: vida }, scale: { onEmit: () => 0.1, onUpdate: (_p: unknown, _k: string, f: number) => max * (f < 0.85 ? 0.15 + f * 0.8 : 0.83 + (f - 0.85) * 3) },
      alpha: { onEmit: () => 0, onUpdate: (_p: unknown, _k: string, f: number) => alfa * (f < 0.85 ? Math.min(1, f * 5) : (1 - f) / 0.15) },
    });
    this.add.particles(CENTRO.x, CENTRO.y, 'burbuja', { ...burbuja(0.6, 900, 0.85), emitZone: zona(PEROL.aceite - 22), frequency: 20 }).setDepth(2);
    this.add.particles(CENTRO.x, CENTRO.y, 'burbuja', { ...burbuja(1.2, 1200, 0.8), emitZone: zona(PEROL.aceite - 34), frequency: 80 }).setDepth(2);
    this.add.particles(CENTRO.x, CENTRO.y, 'burbuja', { ...burbuja(0.5, 800, 0.95), emitZone: orilla, frequency: 22 }).setDepth(2);
    // Vapor que sube por detrás del perol
    this.add.particles(CENTRO.x, CENTRO.y - 170, 'reflejo', { x: { min: -170, max: 170 }, speedY: { min: -60, max: -30 }, speedX: { min: -8, max: 8 }, lifespan: 3200, scale: { start: 0.35, end: 1.1 }, alpha: { start: 0.7, end: 0 }, tint: 0xffffff, frequency: 260 }).setDepth(0.4);
    this.fritura = this.add.particles(0, 0, 'burbuja', { ...burbuja(0.5, 520, 1), emitting: false }).setDepth(4.5);
    const chorro = (tint: number[], prof: number) => this.add.particles(0, 0, 'px', { speed: { min: 60, max: 260 }, lifespan: { min: 250, max: 600 }, scale: { start: 1.4, end: 0 }, gravityY: 300, tint, emitting: false }).setDepth(prof);
    this.migas = chorro([0xfff3d6, 0xf0a344, 0xffffff], 14);
    this.salpica = chorro([0x6b3416, 0x8a4a24, 0xb8703c], 14);

    this.onda = this.add.graphics().setDepth(2.2);
    this.taza = this.add.image(0, 0, 'taza').setDepth(4).setVisible(false);
    this.aro = this.add.graphics().setDepth(3);
    this.premio = texto(0, 0, 15, '#d8321e').setOrigin(0.5).setDepth(15).setVisible(false);
    this.mosca = this.add.image(0, 0, 'mosca').setDepth(9.6).setVisible(false);
    this.cuchara = this.add.image(0, 0, 'cuchara').setDepth(9.8).setVisible(false);
    this.carril = this.add.graphics().setDepth(2.5);
    this.churro = new Churro(this);

    this.puntos = texto(510, 14, 26, '#4a2418').setOrigin(1, 0);
    this.record = texto(510, 58, 12, '#8a5436').setOrigin(1, 0);
    this.largo = texto(510, 82, 12, '#8a5436').setOrigin(1, 0);
    this.barra = texto(270, 914, 17, '#ffffff').setOrigin(0.5).setStroke('#b02c1a', 5);
    for (const bx of [404, 482]) this.add.rectangle(bx, 150, 62, 50, 0xffd24a).setRounded(18).setDepth(19);
    this.btnSonido = this.add.image(404, 150, 'sonido').setDepth(20);
    this.add.image(482, 150, 'pausa').setDepth(20);

    this.btnRecords = this.add.container(92, 150, [
      this.add.rectangle(0, 0, 148, 50, 0xffd24a).setRounded(18),
      this.add.text(0, 0, T('boton.records'), { fontFamily: FUENTE, fontSize: '15px', color: '#4a2418', strokeThickness: 0 }).setOrigin(0.5),
    ]).setDepth(20);

    // Ocupa el sitio del botón de récords, que no está durante la partida
    this.fichaTexto = this.add.text(0, -5, '', { fontFamily: FUENTE, fontSize: '13px', color: '#4a2418', strokeThickness: 0 }).setOrigin(0.5);
    this.fichaBarra = this.add.rectangle(-60, 15, 120, 5, 0x3db873).setOrigin(0, 0.5);
    this.ficha = this.add.container(92, 150, [
      this.add.rectangle(0, 0, 148, 50, 0xfff6e8, 0.85).setRounded(18), this.add.rectangle(-60, 15, 120, 5, 0xe3cdb6).setOrigin(0, 0.5), this.fichaBarra, this.fichaTexto,
    ]).setDepth(19).setVisible(false);

    this.btnMenu = this.add.container(70, 48, [
      this.add.rectangle(0, 0, 104, 50, 0xffd24a).setRounded(18),
      this.add.text(0, 0, T('boton.menu'), { fontFamily: FUENTE, fontSize: '15px', color: '#4a2418', strokeThickness: 0 }).setOrigin(0.5),
    ]).setDepth(20);

    this.entradas();
    agitar.preparar(() => this.remover());
    this.portada();
  }

  // ---------- Controles ----------
  private entradas() {
    this.input.addPointer(1);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      activarAudio();
      const en = (bx: number) => Math.abs(p.x - bx) < 38 && Math.abs(p.y - 150) < 32;
      if (en(404)) { this.sonido(); return; }
      if (this.btnMenu.visible && Math.abs(p.x - 70) < 60 && Math.abs(p.y - 48) < 33) { this.abrirMenu(); return; }
      if (this.estado === 'menu') { this.opciones.find(o => Math.abs(p.x - 270) < 180 && Math.abs(p.y - o.y) < 33)?.hacer(); return; }
      if (en(482) && (this.estado === 'jugando' || this.estado === 'pausa')) { this.pausar(); return; }
      if (this.btnRecords.visible && Math.abs(p.x - 92) < 82 && Math.abs(p.y - 150) < 33) { sfx.boton(); this.verTabla(); return; }
      if (this.estado === 'nombre') { this.tocarNombre(p.x, p.y); return; }
      // Sin sensor se remueve tocando a Fermín o su ficha, pero al soltar: deslizar desde ahí sigue girando
      const enFermin = (Math.abs(p.x - 128) < 72 && p.y > 225 && p.y < 405) || (Math.abs(p.x - 92) < 78 && Math.abs(p.y - 150) < 32);
      this.toque = this.estado === 'jugando' && !agitar.activo && enFermin ? { id: p.id, x: p.x, y: p.y, t: this.reloj } : null;
      if (this.estado !== 'jugando') this.seguir();
      this.dedo = { id: p.id, x: p.x, y: p.y };
    });
    // Cada tramo deslizado cuenta como un giro, sin tener que levantar el dedo
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const d = this.dedo;
      if (!d || d.id !== p.id || !p.isDown || this.estado !== 'jugando') return;
      const dx = p.x - d.x, dy = p.y - d.y, ax = Math.abs(dx), ay = Math.abs(dy);
      if (Math.max(ax, ay) < DESLIZ || Math.max(ax, ay) < Math.min(ax, ay) * 1.2) return; // en diagonal, espera a que se decida
      this.partida.girar(ax > ay ? (dx > 0 ? 'der' : 'izq') : dy > 0 ? 'abajo' : 'arriba');
      d.x = p.x; d.y = p.y;
    });
    const soltar = (p: Phaser.Input.Pointer) => { 
      if (this.dedo?.id === p.id) this.dedo = null;
      const q = this.toque;
      if (q?.id !== p.id) return;
      this.toque = null;
      if (Math.hypot(p.x - q.x, p.y - q.y) < DESLIZ && this.reloj - q.t < 0.4) this.remover();
    };
    this.input.on('pointerup', soltar); this.input.on('pointerupoutside', soltar);

    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (this.estado === 'nombre') { this.teclaNombre(e); return; }
      if (this.estado === 'menu') { this.teclaMenu(e); return; }
      const dir = TECLAS[e.code];
      if (dir || e.code === 'Space') e.preventDefault(); // que no se mueva la página
      if (e.repeat) return;
      activarAudio();
      if (e.code === 'KeyM') this.sonido();
      else if (e.code === 'KeyR') { if (this.btnRecords.visible) this.verTabla(); }
      else if (e.code === 'Escape') this.abrirMenu();
      else if (e.code === 'KeyP') { if (this.estado === 'jugando' || this.estado === 'pausa') this.pausar(); }
      else if (e.code === 'KeyH') this.remover();
      else if (dir && this.estado === 'jugando') this.partida.girar(dir);
      else if (e.code === 'Enter' || e.code === 'Space') { if (this.estado !== 'jugando') this.seguir(); }
    });
    const ocultar = () => { if (document.hidden && this.estado === 'jugando') this.pausar(); };
    document.addEventListener('visibilitychange', ocultar);
  }

  private sonido() { this.btnSonido.setTexture(alternarSonido() ? 'mudo' : 'sonido'); }

  /** Agitar, tecla H o tocar a Fermín. Solo hace algo en plena partida y si ya ha pasado la espera */
  private remover() {
    const p = this.partida;
    if (this.estado !== 'jugando' || !p.puedeRemover) return;
    // Lo que se ve ahora mismo es el punto de partida del deslizamiento
    const { cuchara } = p, ver = (o: Punto) => ({ x: o.x, y: o.y });
    const vistas = p.masas.map((m, i) => ver(this.masas[i]?.visible ? this.masas[i] : centro(m)));
    const mosca = ver(this.mosca), pala = this.cuchara.visible ? ver(this.cuchara) : null, taza = p.taza && centro(p.taza);
    p.remover();
    this.origen = new WeakMap();
    p.masas.forEach((m, i) => this.origen.set(m, vistas[i]));
    if (p.taza && taza) this.origen.set(p.taza, { x: taza.x + PEROL.casilla / 2, y: taza.y + PEROL.casilla / 2 });
    if (p.mosca) this.origen.set(p.mosca, mosca);
    this.carrilDe = null;
    if (cuchara && p.cuchara && p.cuchara !== cuchara) {
      const [desde, hasta] = tramo(cuchara.fila, cuchara.n);
      this.carrilDe = { n: cuchara.n, desde, hasta };
      if (pala) this.origen.set(p.cuchara, pala);
    }
    this.removiendo = 0;
    // Al agitar, el dedo apoyado se mueve sin querer: el giro se mide desde donde está ahora
    const d = this.dedo, dedo = d && this.input.manager.pointers.find(q => q.id === d.id);
    if (d && dedo) { d.x = dedo.x; d.y = dedo.y; }
    sfx.remover(); vibrar([25, 40, 25]);
    this.tweens.add({ targets: this.fermin, scaleX: FERMIN * 1.04, duration: 110, yoyo: true, repeat: 2 });
  }

  /** De 0 a 1, cuánto han avanzado las cosas hacia su sitio nuevo */
  private get deslizado() { const k = Math.min(1, this.removiendo / REMOVER.desliza); return k * k * (3 - 2 * k); }
  /** Dónde se ve una cosa: mientras se remueve, va girando alrededor del centro como el aceite */
  private llevar(cosa: object, a: Punto): Punto {
    const de = this.origen.get(cosa), k = this.deslizado;
    if (!de || k >= 1) return a;
    const polar = (q: Punto) => ({ r: Math.hypot(q.x - CENTRO.x, q.y - CENTRO.y), g: Math.atan2(q.y - CENTRO.y, q.x - CENTRO.x) });
    const p = polar(de), q = polar(a), r = p.r + (q.r - p.r) * k, g = p.g + Phaser.Math.Angle.Normalize(q.g - p.g) * k;
    return { x: CENTRO.x + Math.cos(g) * r, y: CENTRO.y + Math.sin(g) * r };
  }

  /** Enter, espacio o un toque fuera de la partida */
  private seguir() {
    if (this.estado === 'pausa') { this.pausar(); return; }
    // Que no se salte el resultado sin querer
    if ((this.estado === 'fin' && this.reloj < 0.9) || (this.estado === 'tabla' && this.reloj < 0.35)) return;
    if (this.estado === 'fin' && this.puesto >= 0) { this.pedirNombre(); return; }
    if (this.estado === 'tabla' && this.alInicio) { this.portada(); return; }
    this.empezar();
  }

  private empezar() {
    this.cerrarPanel();
    this.partida = new Partida(); this.removiendo = REMOVER.mano; this.toque = null;
    this.estado = 'jugando'; this.acumulado = 0; this.espera = 0.35; this.reloj = 0;
    this.taza.setVisible(false); this.premio.setVisible(false); this.aro.clear(); this.recado.queda = 0;
    this.vueltas = 360; this.seguidas = 0; this.puesto = -1; this.alInicio = false;
    sfx.empezar();
    this.sonar();
  }

  private sonar() { musica.iniciar('partida', Math.min(132, 106 + this.partida.mojadas * 2)); }

  private pausar() {
    if (this.estado === 'jugando') {
      this.estado = 'pausa'; this.dedo = null; musica.parar(false);
      this.abrirPanel(556, 170);
      this.linea(526, T('pausa.titulo'), 24, '#d8321e');
      this.linea(581, T(`pausa.seguir.${this.modo}`), 14, '#4a2418');
    } else { this.cerrarPanel(); this.estado = 'jugando'; this.espera = 0.6; this.sonar(); }
  }

  // ---------- Portada, pausa y final ----------
  private get modo() { return tactil() ? 'movil' : 'teclado'; }
  private abrirPanel(y: number, alto: number) {
    this.cerrarPanel();
    this.panel = [this.add.rectangle(ANCHO / 2, y, 452, alto, 0xfff6e8, 0.97).setRounded(28).setDepth(40)];
  }
  private linea(y: number, t: string, tam: number, color: string) {
    const o = this.add.text(ANCHO / 2, y, t, { fontFamily: FUENTE, fontSize: `${tam}px`, color, align: 'center', lineSpacing: 14, strokeThickness: 0 }).setOrigin(0.5).setDepth(41);
    this.panel.push(encajar(o, tam, 420));
    return o;
  }
  private cerrarPanel() { for (const o of this.panel) { this.tweens.killTweensOf(o); o.destroy(); } this.panel = []; this.opciones = []; }
  private latir(o: Texto) { this.tweens.add({ targets: o, alpha: 0.35, duration: 650, yoyo: true, repeat: -1 }); }

  private portada() {
    this.estado = 'portada'; this.partida = new Partida(); this.removiendo = REMOVER.mano; this.puesto = -1; this.alInicio = false; this.recado.queda = 0;
    this.abrirPanel(566, 500);
    const a = this.add.image(270, 380, 'rotulo1').setDepth(42), b = this.add.image(270, 470, 'rotulo2').setDepth(43);
    this.panel.push(a, b);
    this.linea(580, T('portada.ayuda'), 14, '#4a2418');
    this.linea(690, T(`portada.control.${this.modo}`), 13, '#8a5436');
    this.latir(this.linea(762, T(`portada.empezar.${this.modo}`), 17, '#d8321e'));
    musica.iniciar('portada', 126);
  }

  // ---------- Menú ----------
  private abrirMenu() {
    if (this.estado === 'nombre' || this.estado === 'menu') return;
    const portada = this.estado === 'portada';
    this.enPartida = this.estado === 'jugando' || this.estado === 'pausa';
    if (this.enPartida) musica.parar(false);
    this.estado = 'menu'; this.dedo = null; this.elegida = 0;
    sfx.boton();
    const lista: [string, () => void][] = [];
    if (this.enPartida) lista.push(['menu.seguir', () => this.pausar()]);
    lista.push(portada ? ['menu.jugar', () => this.empezar()] : ['menu.reiniciar', () => { this.guardarMarca(); this.empezar(); }]);
    if (!portada) lista.push(['menu.inicio', () => this.irAlInicio()]);
    lista.push(['menu.salir', () => { this.guardarMarca(); salirDelJuego(); }]);
    const alto = 130 + lista.length * 74, arriba = 556 - alto / 2;
    this.abrirPanel(556, alto);
    this.linea(arriba + 52, T('menu.titulo'), 24, '#d8321e');
    this.opciones = lista.map(([t, hacer], i) => {
      const y = arriba + 128 + i * 74, caja = this.add.rectangle(270, y, 340, 60, 0xffd24a).setRounded(20).setDepth(40.5);
      this.panel.push(caja);
      this.linea(y, T(t), 17, '#4a2418');
      return { y, caja, hacer };
    });
    this.marcarOpcion();
  }
  private marcarOpcion() { this.opciones.forEach((o, i) => o.caja.setStrokeStyle(i === this.elegida && !tactil() ? 5 : 0, 0xd8321e)); }
  private teclaMenu(e: KeyboardEvent) {
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    if (e.repeat) return;
    const dir = TECLAS[e.code], n = this.opciones.length;
    if (dir === 'arriba' || dir === 'abajo') { this.elegida = (this.elegida + (dir === 'abajo' ? 1 : n - 1)) % n; sfx.boton(); this.marcarOpcion(); }
    else if (['Enter', 'NumpadEnter', 'Space', 'KeyG'].includes(e.code)) this.opciones[this.elegida].hacer();
    else if ((e.code === 'Escape' || e.code === 'KeyP') && this.enPartida) this.pausar();
    else if (e.code === 'KeyM') this.sonido();
  }
  /** Al dejar una partida a medias, sus puntos también cuentan para la tabla */
  private guardarMarca() {
    if (!this.enPartida) return;
    this.enPartida = false;
    this.puesto = anotar(this.partida.puntos, this.partida.masLargo);
  }
  private irAlInicio() {
    const aMedias = this.enPartida;
    this.guardarMarca();
    if (aMedias && this.puesto >= 0) { this.alInicio = true; this.pedirNombre(); } else this.portada();
  }

  private acabar(contra: Contra) {
    const p = this.partida;
    this.estado = 'fin'; this.reloj = 0; this.dedo = null; this.recado.queda = 0;
    this.puesto = anotar(p.puntos, p.masLargo);
    musica.parar(); sfx.choque(); vibrar(140);
    this.cameras.main.shake(220, 0.008);
    this.time.delayedCall(450, () => {
      if (this.estado !== 'fin') return;
      const entra = this.puesto >= 0;
      if (this.puesto === 0) sfx.record(); else sfx.fin();
      this.abrirPanel(556, 390);
      this.linea(411, T(`fin.${contra}`), 22, '#d8321e');
      this.linea(476, T('fin.puntos', { n: p.puntos }), 28, '#4a2418');
      this.linea(528, this.puesto === 0 ? T('fin.record') : entra ? T('fin.puesto', { n: this.puesto + 1 }) : T('fin.mejor', { n: mejor() }), 15, entra ? '#c04a00' : '#8a5436');
      this.linea(601, T('fin.datos', { t: p.mojadas, l: p.masLargo }), 14, '#4a2418');
      this.latir(this.linea(696, T(`fin.${entra ? 'nombre' : 'otra'}.${this.modo}`), 15, '#d8321e'));
    });
  }

  // ---------- Récords ----------
  private pedirNombre() {
    this.estado = 'nombre'; this.reloj = 0; this.activa = 0;
    this.letras = [...ultimoNombre()].map(l => l.charCodeAt(0) - 65);
    this.abrirPanel(570, 470);
    this.linea(385, T('nombre.titulo'), 22, '#d8321e');
    this.linea(432, T('fin.puntos', { n: this.partida.puntos }), 15, '#8a5436');
    this.marco = this.add.rectangle(RUEDAS[0], RUEDA_Y, 88, 78, 0xffd24a).setRounded(18).setDepth(40.5);
    this.panel.push(this.marco);
    this.ruedas = RUEDAS.map(x => {
      for (const lado of [-1, 1]) this.panel.push(this.add.triangle(x, RUEDA_Y + lado * 64, 0, lado < 0 ? 22 : 0, 40, lado < 0 ? 22 : 0, 20, lado < 0 ? 0 : 22, 0xd8321e).setDepth(41));
      return this.linea(RUEDA_Y, 'A', 40, '#4a2418').setX(x);
    });
    this.panel.push(this.add.rectangle(270, 708, 210, 58, 0xffd24a).setRounded(20).setDepth(40.5));
    this.linea(708, T('nombre.guardar'), 18, '#4a2418');
    this.linea(770, T(`nombre.ayuda.${this.modo}`), 11, '#8a5436');
    this.pintarNombre();
    musica.iniciar('portada', 126);
  }
  private pintarNombre() {
    this.ruedas.forEach((o, i) => o.setText(String.fromCharCode(65 + this.letras[i])));
    this.marco.x = RUEDAS[this.activa];
  }
  private rodar(paso: number) { this.letras[this.activa] = (this.letras[this.activa] + paso + 26) % 26; sfx.boton(); this.pintarNombre(); }
  private tocarNombre(x: number, y: number) {
    if (this.reloj < 0.35) return;
    if (Math.abs(x - 270) < 115 && Math.abs(y - 708) < 36) { this.guardarNombre(); return; }
    const i = RUEDAS.findIndex(r => Math.abs(r - x) < 54);
    if (i < 0 || Math.abs(y - RUEDA_Y) > 100) return;
    this.activa = i;
    this.rodar(y < RUEDA_Y ? -1 : 1);
  }
  private teclaNombre(e: KeyboardEvent) {
    if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Backspace') e.preventDefault();
    activarAudio();
    if (/^[a-z]$/i.test(e.key) && !e.repeat) { this.letras[this.activa] = e.key.toUpperCase().charCodeAt(0) - 65; this.activa = Math.min(2, this.activa + 1); sfx.boton(); this.pintarNombre(); }
    else if (e.code === 'ArrowUp') this.rodar(-1);
    else if (e.code === 'ArrowDown') this.rodar(1);
    else if (e.code === 'ArrowLeft' || e.code === 'Backspace') { this.activa = Math.max(0, this.activa - 1); this.pintarNombre(); }
    else if (e.code === 'ArrowRight') { this.activa = Math.min(2, this.activa + 1); this.pintarNombre(); }
    else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat && this.reloj > 0.35) this.guardarNombre();
  }
  private guardarNombre() {
    ponerNombre(this.puesto, String.fromCharCode(...this.letras.map(l => 65 + l)));
    sfx.taza();
    this.verTabla();
  }

  private verTabla() {
    this.estado = 'tabla'; this.reloj = 0;
    this.abrirPanel(570, 470);
    this.linea(385, T('tabla.titulo'), 24, '#d8321e');
    const marcas = tabla();
    for (const [x, t] of [[325, 'tabla.puntos'], [445, 'tabla.largo']] as const) this.linea(438, T(t), 11, '#8a5436').setOrigin(1, 0.5).setX(x);
    for (let i = 0; i < 5; i++) {
      const y = 478 + i * 46, m = marcas[i], mia = i === this.puesto;
      if (mia) this.panel.push(this.add.rectangle(270, y, 410, 42, 0xffd24a).setRounded(14).setDepth(40.5));
      const color = m ? '#4a2418' : '#b89a84';
      this.linea(y, String(i + 1), 15, '#d8321e').setX(88);
      this.linea(y, m?.nombre ?? '---', 18, color).setX(155);
      this.linea(y, m ? String(m.puntos) : '-', 18, color).setOrigin(1, 0.5).setX(345);
      this.linea(y, m?.largo ? String(m.largo) : '-', 15, color).setOrigin(1, 0.5).setX(440);
    }
    this.latir(this.linea(750, T(`tabla.${this.alInicio ? 'inicio' : 'jugar'}.${this.modo}`), 16, '#d8321e'));
    musica.iniciar('portada', 126);
  }

  // ---------- Partida ----------
  update(_t: number, ms: number) {
    const dt = Math.min(ms, 50) / 1000, p = this.partida;
    this.reloj += dt;
    if (this.estado === 'jugando') {
      if (agitar.preguntando) this.espera = 0.6; // la pregunta del permiso tapa la partida
      else if (this.espera > 0) this.espera -= dt;
      else {
        this.acumulado += dt;
        this.atender(p.tiempo(dt, this.acumulado / p.paso));
        if (!p.viva) { this.pintar(dt); return; }
        // Si el siguiente paso es un choque, da un instante más para girar
        if (this.acumulado >= p.paso + (p.peligro ? REGLAS.gracia : 0)) {
          this.acumulado = Math.min(this.acumulado - p.paso, p.paso * 0.5);
          if (p.peligro) this.acumulado = 0;
          this.atender(p.avanzar());
          if (!p.viva) this.acumulado = p.paso; // se queda donde ha chocado, tocando el borde
        }
      }
    }
    // Los récords no se tocan a media partida ni con un nombre pendiente
    this.btnRecords.setVisible(this.estado === 'portada' || (this.estado === 'fin' && this.puesto < 0));
    this.ficha.setVisible(this.estado === 'jugando' || this.estado === 'pausa');
    musica.animar(this.estado === 'jugando' && !!p.taza);
    this.btnMenu.setVisible(this.estado !== 'menu' && this.estado !== 'nombre');
    if (this.estado !== 'pausa' && this.estado !== 'menu') this.pintar(dt);
  }

  private atender(sucesos: Suceso[]) {
    const p = this.partida;
    for (const s of sucesos) {
      const c = 'en' in s ? centro(s.en) : { x: 0, y: 0 };
      if (s.tipo === 'masa') {
        sfx.masa(this.seguidas++); vibrar(12);
        this.migas.explode(10, c.x, c.y); this.flotar(c.x, c.y - 18, `+${s.puntos}`, 14, '#4a2418');
        this.vueltas += 360;
        this.tweens.add({ targets: this.fermin, scaleY: FERMIN * 0.95, duration: 70, yoyo: true });
      } else if (s.tipo === 'taza') {
        sfx.taza(); this.flotar(c.x + 18, c.y + 74, T('aviso.taza'), 13, '#d8321e');
        this.taza.setScale(0.2); this.tweens.add({ targets: this.taza, scale: 1, duration: 320, ease: 'Back.easeOut' });
      } else if (s.tipo === 'tazaFuera') this.flotar(c.x + 18, c.y + 18, T('aviso.fuera'), 13, '#8a5436');
      else if (s.tipo === 'moscaViene') { sfx.mosca(); this.avisar(T('aviso.mosca')); const o = centro(p.mosca!); this.mosca.setPosition(o.x, o.y); }
      else if (s.tipo === 'moscaFuera') this.espantada(c.x, c.y, s.puntos);
      else if (s.tipo === 'mordisco') this.mordisco(c.x, c.y, s.quitadas);
      else if (s.tipo === 'cucharaAvisa') { sfx.cuchara(); this.avisar(T('aviso.cuchara')); }
      else if (s.tipo === 'mojar') this.mojar(s.en, s.puntos, s.quitadas);
      else this.acabar(s.contra);
    }
  }

  // El trozo mojado va saltando a la taza, de la cola a la punta
  private mojar(en: Casilla, puntos: number, quitadas: Casilla[]) {
    const c = centro(en), x = c.x + PEROL.casilla / 2, y = c.y + PEROL.casilla / 2;
    this.seguidas = 0; sfx.mojar(quitadas.length); vibrar([30, 30, 60]); this.sonar();
    this.salpica.explode(Math.min(60, 16 + quitadas.length * 3), x, y - 10);
    const queda = this.add.image(x, y, 'taza').setDepth(16);
    const dura = Math.min(700, quitadas.length * 45);
    quitadas.forEach((q, i) => {
      const o = centro(q), d = this.add.image(o.x, o.y, 'choco').setScale(1.4).setDepth(17);
      this.tweens.add({ targets: d, x, y: y - 14, scale: 0.4, delay: (i / quitadas.length) * dura, duration: 260, ease: 'Quad.easeIn', onComplete: () => d.destroy() });
    });
    this.tweens.add({ targets: queda, scale: 1.18, duration: 120, yoyo: true, repeat: 2 });
    this.tweens.add({ targets: queda, alpha: 0, delay: dura + 350, duration: 250, onComplete: () => queda.destroy() });
    this.flotar(x, y - 48, `+${puntos}`, 26, '#d8321e');
  }

  private avisar(t: string) { this.recado = { t, queda: 2.6 }; }

  // La mosca sale volando: con o sin un trozo de churro
  private huye(x: number, y: number, carga: boolean) {
    const m = this.add.image(x, y, 'mosca').setDepth(18), lado = x < ANCHO / 2 ? -60 : ANCHO + 60;
    m.setRotation(Math.atan2(-160, lado - x) + Math.PI / 2);
    const cosas: Phaser.GameObjects.Image[] = [m];
    if (carga) cosas.push(this.add.image(x, y + 16, 'cola').setScale(0.8).setDepth(17));
    this.tweens.add({ targets: cosas, x: lado, y: '-=160', duration: 650, ease: 'Quad.easeIn', onComplete: () => cosas.forEach(o => o.destroy()) });
  }
  private espantada(x: number, y: number, puntos: number) {
    this.huye(x, y, false);
    if (!puntos) return;
    sfx.espantar(); vibrar(15);
    this.flotar(x, y - 18, `+${puntos}`, 16, '#1f7a4d');
  }
  private mordisco(x: number, y: number, quitadas: Casilla[]) {
    this.huye(x, y, true); sfx.mordisco(); vibrar(60);
    for (const q of quitadas) { const o = centro(q); this.migas.explode(5, o.x, o.y); }
    this.flotar(x, y - 18, T('aviso.mordisco'), 14, '#d8321e');
  }

  // Reflejos que se mueven despacio y burbujitas alrededor del churro, que se está friendo
  private hervir(dt: number, t: number) {
    this.reflejos.forEach((o, i) => {
      const a = i * 2.4 + t * (i % 2 ? 0.11 : -0.09) + this.remolino, q = 60 + (i * 41) % 95;
      o.setPosition(CENTRO.x + Math.cos(a) * q, CENTRO.y + Math.sin(a) * q).setScale(1 + Math.sin(t * 1.3 + i) * 0.18, 0.7 + Math.cos(t * 1.1 + i) * 0.15);
    });
    if ((this.hastaFritura -= dt) > 0) return;
    this.hastaFritura = 0.05;
    const q = Phaser.Utils.Array.GetRandom(this.partida.churro);
    if (q.y < 0) return;
    const c = centro(q), a = Math.random() * Math.PI * 2;
    this.fritura.emitParticleAt(c.x + Math.cos(a) * 17, c.y + Math.sin(a) * 17);
  }

  /** El carril parpadea mientras avisa, con una flecha en el lado por el que entra */
  private pintarCuchara(t: number) {
    const c = this.partida.cuchara, C = PEROL.casilla, g = this.carril.clear();
    this.cuchara.setVisible(!!c && c.aviso <= 0);
    if (!c) return;
    let [desde, hasta] = tramo(c.fila, c.n), n = c.n;
    const k = this.deslizado, de = this.carrilDe;
    if (de && k < 1) { n = de.n + (n - de.n) * k; desde = de.desde + (desde - de.desde) * k; hasta = de.hasta + (hasta - de.hasta) * k; }
    const largo = (hasta - desde + 1) * C, x0 = PEROL.x + (c.fila ? desde : n) * C, y0 = PEROL.y + (c.fila ? n : desde) * C;
    const avisa = c.aviso > 0, alfa = avisa ? 0.3 + 0.18 * Math.sin(t * 16) : 0.16;
    g.fillStyle(0xe8432e, alfa).fillRoundedRect(x0, y0, c.fila ? largo : C, c.fila ? C : largo, 12);
    // Todo se calcula a lo largo del carril y luego se coloca en fila o columna
    const pto = (a: number, b: number) => { const q = c.sentido > 0 ? a : largo - a; return c.fila ? { x: x0 + q, y: y0 + C / 2 + b } : { x: x0 + C / 2 + b, y: y0 + q }; };
    if (avisa) for (let k = 0; k < 3; k++) {
      const a = 12 + k * 20 + ((t * 40) % 20), [p1, p2, p3] = [pto(a, -9), pto(a + 12, 0), pto(a, 9)];
      g.fillStyle(0xd8321e, 0.9).fillTriangle(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    }
    const p = pto((c.pos - REGLAS.cucharaLargo / 2) * C, 0);
    // Al remover, sale del aceite hacia la entrada de su carril nuevo
    const sale = k < 1 && this.origen.get(c);
    if (sale) this.cuchara.setVisible(true);
    this.cuchara.setAlpha(sale ? 1 - k : 1).setPosition(sale ? sale.x + (p.x - sale.x) * k : p.x, sale ? sale.y + (p.y - sale.y) * k : p.y).setAngle(c.fila ? (c.sentido > 0 ? 0 : 180) : c.sentido > 0 ? 90 : -90);
  }

  private flotar(x: number, y: number, t: string, tam: number, color: string) {
    const o = this.add.text(x, y, t, { fontFamily: FUENTE, fontSize: `${tam}px`, color, strokeThickness: 6 }).setOrigin(0.5).setDepth(31);
    o.x = Phaser.Math.Clamp(x, o.width / 2 + 10, ANCHO - o.width / 2 - 10);
    this.tweens.add({ targets: o, y: y - 40, alpha: 0, delay: 250, duration: 650, onComplete: () => o.destroy() });
  }

  private pintar(dt: number) {
    const p = this.partida, t = this.time.now / 1000;
    this.churro.pintar(p.churro, p.rastro, this.estado === 'portada' ? 1 : Math.min(1, this.acumulado / p.paso), dt);
    for (let i = 0; i < Math.max(p.masas.length, this.masas.length); i++) {
      const o = this.masas[i] ??= this.add.image(0, 0, 'masa').setDepth(4), m = p.masas[i];
      o.setVisible(!!m);
      if (m) { const c = this.llevar(m, centro(m)); const punta = p.churro[0], enLinea = this.estado === 'jugando' && (punta.x === m.x || punta.y === m.y);
        // Crece cuando la tienes en línea: es el momento de girar
        o.setPosition(c.x, c.y).setScale((enLinea ? 1.12 : 0.9) + Math.sin(t * 4 + i * 2) * 0.05); }
    }
    // Taza con su cuenta atrás y lo que pagaría ahora
    this.aro.clear();
    this.taza.setVisible(!!p.taza); this.premio.setVisible(!!p.taza);
    if (p.taza) {
      const c = centro(p.taza), { x, y } = this.llevar(p.taza, { x: c.x + PEROL.casilla / 2, y: c.y + PEROL.casilla / 2 }), q = p.taza.queda / REGLAS.tazaDura, urge = p.taza.queda < 4;
      this.taza.setPosition(x + (urge ? Math.sin(t * 40) * 1.5 : 0) + 3, y);
      this.aro.fillStyle(0xfff6e8, 0.75).fillCircle(x, y, 38).lineStyle(6, urge ? 0xe8432e : 0x3db873).beginPath().arc(x, y, 38, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, q)).strokePath();
      this.premio.setText(`+${p.premio}`).setPosition(Phaser.Math.Clamp(x, 60, ANCHO - 60), y > 410 ? y - 50 : y + 52);
    }
    const m = p.mosca;
    this.mosca.setVisible(!!m);
    if (m) {
      const o = this.llevar(m, centro(m)), k = this.deslizado < 1 ? 1 : Math.min(1, dt * 14), x = this.mosca.x + (o.x - this.mosca.x) * k, y = this.mosca.y + (o.y - this.mosca.y) * k;
      if (!m.posada) this.mosca.setRotation(Math.atan2(y - this.mosca.y, x - this.mosca.x) + Math.PI / 2 + Math.sin(t * 9) * 0.25);
      this.mosca.setPosition(x, y).setScale((m.posada ? 0.95 : 1.1) * (1 + Math.sin(t * 60) * 0.06), m.posada ? 0.95 : 1.1);
    }
    this.pintarCuchara(t);
    // Fermín señala hacia donde va el churro y le da a la manivela con cada masa
    const meta = Phaser.Math.DegToRad(APUNTA[this.estado === 'portada' ? 'arriba' : p.dir]);
    this.menear(dt, meta);
    if (this.vueltas > 0) { const g = Math.min(this.vueltas, dt * 900); this.vueltas -= g; this.manivela.angle += g; }

    encajar(this.puntos.setText(String(p.puntos)), 26, 180);
    this.record.setText(T('marcador.record', { n: Math.max(mejor(), p.puntos) }));
    this.largo.setText(T('marcador.largo', { n: p.largo }));
    if (this.recado.queda > 0) this.recado.queda -= dt;
    this.barra.setText(this.recado.queda > 0 ? this.recado.t : p.taza ? T('barra.premio', { n: p.premio }) : p.paraTaza === 1 ? T('barra.falta_una') : T('barra.falta', { n: p.paraTaza }));
    this.pintarFicha();
    this.hervir(dt, t); this.arder(t);
  }

  /** Cada llama crece, se encoge y se ladea a su aire; al remover se aviva */
  private arder(t: number) {
    const viva = this.removiendo < REMOVER.mano ? 1.25 : 1;
    for (const l of this.llamas) {
      const f = l.fase, sube = 1 + Math.sin(t * 7.3 + f) * 0.13 + Math.sin(t * 12.7 + f * 2.3) * 0.09 + Math.sin(t * 3.1 + f * 0.7) * 0.08;
      const lado = Math.sin(t * 4.7 + f * 1.4) * 0.1 + Math.sin(t * 9.1 + f) * 0.04;
      l.fuera.setScale(1.05 - (sube - 1) * 0.35, l.alto * sube * viva).setRotation(lado);
      l.dentro.setScale(1 - (sube - 1) * 0.3, l.alto * (1 + Math.sin(t * 10.3 + f * 1.7) * 0.2) * viva).setRotation(lado * 1.4);
    }
  }

  /** La mano señala el rumbo; al remover, mete la espumadera y da dos vueltas por debajo del churro, sin taparlo */
  private menear(dt: number, meta: number) {
    const k = Math.min(1, this.removiendo / REMOVER.mano), dentro = k < 1, g = this.onda.clear();
    this.removiendo = Math.min(REMOVER.mano, this.removiendo + dt);
    const mete = dentro ? Phaser.Math.Easing.Sine.InOut(Math.min(1, Math.min(k, 1 - k) * 5)) : 0, a = k * Math.PI * 4;
    this.mano.setDepth(dentro ? 3.5 : 13).setPosition(MANO.x + (150 + Math.cos(a) * 34 - MANO.x) * mete, MANO.y + (440 + Math.sin(a) * 28 - MANO.y) * mete);
    this.mano.setRotation(Phaser.Math.Angle.RotateTo(this.mano.rotation, dentro && k < 0.8 ? 2.4 + Math.cos(a) * 0.3 : meta, dt * 14));
    if (!dentro) return;
    // El aceite gira: estelas que se apagan y los reflejos detrás
    const fuerza = Math.sin(k * Math.PI);
    this.remolino += dt * 5 * fuerza;
    for (let i = 0; i < 9; i++) {
      const radio = 50 + i * 21, ini = i * 2.4 + k * (7 - i * 0.35);
      g.lineStyle(i % 2 ? 5 : 8, 0xfffbe6, 0.55 * fuerza).beginPath().arc(CENTRO.x, CENTRO.y, radio, ini, ini + 1.1 + (i % 3) * 0.3).strokePath();
    }
    const punta = this.mano.rotation - Math.PI / 2;
    this.fritura.emitParticleAt(this.mano.x + Math.cos(punta) * 80 + Math.random() * 30 - 15, this.mano.y + Math.sin(punta) * 80 + Math.random() * 30 - 15);
  }

  /** Ficha con la forma de remover y una barrita que se llena durante la espera */
  private pintarFicha() {
    const falta = this.partida.hastaRemover, lista = falta <= 0;
    const como = agitar.activo ? 'agita' : this.modo === 'teclado' ? 'teclado' : 'toca';
    encajar(this.fichaTexto.setText(T(`remover.${lista ? como : 'espera'}`)), 13, 128);
    this.fichaBarra.setScale(1 - falta / REGLAS.remueveCada, 1);
    this.ficha.setAlpha(lista ? 1 : 0.6);
  }
}
