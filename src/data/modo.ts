// MODO PRUEBA: mientras sea true, TODOS los juegos usan datos de prueba (src/data/prueba.ts)
// en lugar de las preguntas, palabras, precios, regalos e invitados reales.
// Además guarda sorteos y partidas con otras llaves, para que las pruebas no ensucien la noche real.
//
// 🎄 Para Navidad: cámbialo a false y vuelve a compilar la app.
export const MODO_PRUEBA = false;

// Cambiar PRUEBA_VERSION reinicia todo lo guardado en modo prueba (partidas, premios, ruleta y foto).
const PRUEBA_VERSION = 2;
// Datos reales: llaves nuevas para Navidad 2026 (empieza limpio, sin restos de pruebas anteriores).
const REAL_VERSION = 'navidad2026';
export const llave = (key: string) => (MODO_PRUEBA ? `${key}__prueba${PRUEBA_VERSION}` : `${key}__${REAL_VERSION}`);
