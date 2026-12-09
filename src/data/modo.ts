// MODO PRUEBA: mientras sea true, TODOS los juegos usan datos de prueba (src/data/prueba.ts)
// en lugar de las preguntas, palabras, precios, regalos e invitados reales.
// Además guarda sorteos y partidas con otras llaves, para que las pruebas no ensucien la noche real.
//
// 🎄 Para Navidad: cámbialo a false y vuelve a compilar la app.
export const MODO_PRUEBA = true;

/** Llave de localStorage separada en modo prueba. */
export const llave = (key: string) => (MODO_PRUEBA ? `${key}__prueba` : key);
