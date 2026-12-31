import Phaser from 'phaser';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-700.css';
import { PANTALLA, prepararPantalla, prepararTextos } from './alta';
import { FUENTE } from './config';
import { cargarDibujos } from './dibujos';
import { Juego } from './juego';

async function arrancar() {
  await cargarDibujos();
  prepararTextos();
  // Si la fuente no carga, el juego arranca igual con la de reserva
  try { await Promise.all([600, 700].map(p => document.fonts.load(`${p} 16px ${FUENTE}`, 'Añ9'))); } catch { /* fuente de reserva */ }
  const juego = new Phaser.Game({
    type: Phaser.AUTO, parent: 'juego', ...PANTALLA, backgroundColor: '#ffeed8', antialias: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: [Juego],
  });
  juego.events.once('ready', () => prepararPantalla(juego));
  if (import.meta.env.DEV) (window as unknown as { juego: Phaser.Game }).juego = juego; // para las pruebas
}
void arrancar();
