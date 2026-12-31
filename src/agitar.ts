// Agitar el móvil. El iPhone solo da el sensor si el jugador lo permite, y siempre desde una web segura.
type ConPermiso = typeof DeviceMotionEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

const FUERZA = 13;      // m/s² sin contar la gravedad
const SACUDIDAS = 3;    // cambios de sentido seguidos para que cuente como agitar
const CALMA = 450;      // milésimas sin sacudidas para poder volver a agitar
const VENTANA = 900;    // en este tiempo, en milésimas

let activo = false, pedido = false, preguntando = false, alAgitar: () => void = () => {};
let quieto = { x: 0, y: 0, z: 0 }, ultima = { x: 0, y: 0, z: 0 }, golpes: number[] = [], calma = 0, hayQuieto = false;

function mide(e: DeviceMotionEvent) {
  let a = e.acceleration && e.acceleration.x !== null ? { x: e.acceleration.x, y: e.acceleration.y ?? 0, z: e.acceleration.z ?? 0 } : null;
  const g = e.accelerationIncludingGravity;
  if (!a && g && g.x !== null) {
    // Algunos móviles solo dan el valor con gravedad: se resta la parte que apenas cambia
    const c = { x: g.x, y: g.y ?? 0, z: g.z ?? 0 }, k = hayQuieto ? 0.1 : 1;
    hayQuieto = true;
    quieto = { x: quieto.x + (c.x - quieto.x) * k, y: quieto.y + (c.y - quieto.y) * k, z: quieto.z + (c.z - quieto.z) * k };
    a = { x: c.x - quieto.x, y: c.y - quieto.y, z: c.z - quieto.z };
  }
  if (!a) return; // los ordenadores avisan sin datos
  activo = true;
  if (Math.hypot(a.x, a.y, a.z) < FUERZA) return;
  const ahora = performance.now();
  // Tras remover hay que dejar de agitar un momento: así un meneo largo no gasta dos
  if (ahora < calma) { calma = Math.max(calma, ahora + CALMA); return; }
  golpes = golpes.filter(t => ahora - t < VENTANA);
  // Solo cuenta si va en sentido contrario al anterior: un golpe suelto no remueve
  if (!golpes.length || a.x * ultima.x + a.y * ultima.y + a.z * ultima.z < 0) { golpes.push(ahora); ultima = a; }
  if (golpes.length >= SACUDIDAS) { golpes = []; calma = ahora + CALMA; alAgitar(); }
}

export const agitar = {
  /** Hay sensor y está dando datos */
  get activo() { return activo; },
  /** Está abierta la pregunta del permiso: la partida espera */
  get preguntando() { return preguntando; },
  preparar(f: () => void) {
    alAgitar = f;
    if (typeof DeviceMotionEvent === 'undefined') return;
    const D = DeviceMotionEvent as ConPermiso;
    if (!D.requestPermission) { window.addEventListener('devicemotion', mide); return; }
    // iPhone, y otros navegadores que lo exijan: el permiso solo se puede pedir al levantar el dedo
    const pedir = () => {
      if (pedido) return;
      pedido = preguntando = true;
      D.requestPermission!().then(r => {
        window.removeEventListener('touchend', pedir, true); // ya ha contestado: no se insiste
        if (r === 'granted') window.addEventListener('devicemotion', mide);
      }).catch(() => { pedido = false; }).finally(() => { preguntando = false; }); // el navegador no ha dejado preguntar: se prueba en el siguiente toque
    };
    // Si llega un toque a la página es que ya no hay pregunta delante
    window.addEventListener('touchstart', () => { preguntando = false; }, true);
    window.addEventListener('touchend', pedir, true);
  },
};
