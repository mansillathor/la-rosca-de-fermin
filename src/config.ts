export const ANCHO = 540, ALTO = 960;
export const FUENTE = 'Fredoka, ui-rounded, sans-serif';

// El perol: es redondo, así que de la cuadrícula solo valen las casillas que caben en el círculo.
// radio y radioMasa van en casillas desde el centro; aceite, en píxeles, es donde empieza el cobre.
// Con estos números el churro toca el cobre justo cuando pisa una casilla que no vale.
export const PEROL = { cols: 15, filas: 15, casilla: 32, x: 30, y: 316, radio: 7.3, radioMasa: 6.5, aceite: 248 };
export const CENTRO = { x: PEROL.x + (PEROL.cols * PEROL.casilla) / 2, y: PEROL.y + (PEROL.filas * PEROL.casilla) / 2 };
export const SALIDA = 7; // columna por la que sale el churro de la churrera

export const REGLAS = {
  masas: 2,           // bolas de masa a la vez
  crece: 2,           // casillas que crece con cada masa
  puntosMasa: 10,
  largoMinimo: 4,     // lo que queda tras mojar
  puntosMojar: 5,     // por el cuadrado de las casillas mojadas: el doble de largo paga cuatro veces más
  masasPorTaza: 4,    // masas que hay que coger para que salga la taza
  masasTrasFallo: 3,  // si se va sin mojar, las que faltan para la siguiente
  tazaDura: 14,       // segundos
  pasoInicial: 0.19,  // segundos por casilla
  pasoMinimo: 0.105,
  acelera: 0.0016,    // lo que baja con cada masa
  // Moscas: vuelan hasta la cola, se posan y se llevan un trozo si no las espantas con la punta
  moscaDesde: 7,      // masas cogidas para que empiecen a venir
  moscaCada: [11, 5.5], // segundos entre una y otra: al principio y con la dificultad al máximo
  moscaVuela: 4, moscaCome: 3.2, // segundos de vuelo y posada
  moscaMuerde: 3,     // casillas que se lleva
  puntosMosca: 25,
  // Cucharillas: avisan en su carril y lo cruzan; solo hacen daño si dan en la punta
  cucharaDesde: 13,
  cucharaCada: [10, 4.5],
  cucharaAvisa: [1.7, 1.1],
  cucharaVa: [6, 9],  // casillas por segundo
  cucharaLargo: 3.4,  // casillas que mide
  masasAlMaximo: 50,  // masas con las que la dificultad llega a su tope
  // Remover el perol (agitar el móvil o tecla H): todo menos el churro cambia de sitio
  remueveCada: 8,     // segundos de espera entre una vez y otra
  remueveLejos: 5,    // casillas libres que deja como mínimo alrededor de la punta
  remueveCarril: 4,   // lo mismo, para el carril de la cucharilla
  gracia: 0.09,       // margen para girar justo antes de chocar
};

/** Segundos que tardan las cosas en llegar a su sitio nuevo y que Fermín pasa removiendo */
export const REMOVER = { desliza: 0.5, mano: 0.95 };

/** Deslizar: cuánto hay que mover el dedo para que cuente como giro */
export const DESLIZ = 20;
