# La rosca de Fermín

Jugar: https://mansillathor.github.io/la-rosca-de-fermin/

Requisito: Node.js 22 o superior.

    npm install             # instalar
    npm run dev             # jugar en local
    npm run probar-reglas   # comprobar las reglas con un piloto automático
    npm run unico           # generar la-rosca-de-fermin.html, jugable con doble clic

Controles: desliza el dedo o usa las flechas (o W-A-S-D) para girar. Agita el móvil o pulsa H para remover
el perol: masas, taza, mosca y cucharilla cambian de sitio y el churro sigue igual. Hay que esperar 8 segundos
entre una vez y otra. Si el móvil no tiene sensor o no le das permiso, se remueve tocando a Fermín.

- `src/config.ts`: medidas, velocidad y puntos
- `src/reglas.ts`: reglas del juego, sin pantalla
- `src/juego.ts`: controles, pantallas y marcador
- `src/agitar.ts`: detecta que se agita el móvil
- `src/churro.ts`: dibujo del churro
- `src/dibujos.ts`, `src/svg.ts`: dibujos vectoriales
- `src/salir.ts`: a dónde lleva «Salir del juego»
- `src/records.ts`: tabla de récords (solo en el navegador de cada jugador)
- `src/textos-originales.txt`: textos
- `src/audio.ts`, `src/music.ts`: sonido y música generados por código

Licencias de terceros: Phaser (MIT), fuente Fredoka (SIL OFL 1.1).
Todos los derechos reservados: ver `LICENSE`.
