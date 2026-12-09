// Banco de tableros de "La Encuesta". Cada tablero tiene 7 respuestas ordenadas de la más
// popular a la menos popular; los puntos son cuántas de 100 personas lo dijeron.
// El tercer valor son sinónimos separados por "|" (ayudan cuando no hay IA).

export type BoardRow = [text: string, points: number, aliases?: string];
export interface BoardDef { q: string; a: BoardRow[] }

import { MODO_PRUEBA } from './modo';
import { PRUEBA_ENCUESTA } from './prueba';

export const BOARDS: BoardDef[] = MODO_PRUEBA ? PRUEBA_ENCUESTA : [
  { q: 'Algo que no puede faltar en una cena de Navidad', a: [
    ['Pavo', 30, 'guajolote'], ['Bacalao', 18], ['Romeritos', 14], ['Pierna', 12, 'pierna de cerdo|lomo'],
    ['Ponche', 9], ['Ensalada de manzana', 7, 'ensalada'], ['Vino', 5, 'sidra|champaña'],
  ] },
  { q: 'Algo que hace la gente cuando no puede dormir', a: [
    ['Ver el celular', 31, 'celular|redes sociales|tiktok'], ['Ver la tele', 19, 'television|series|netflix'], ['Contar ovejas', 14, 'ovejitas'],
    ['Tomar leche', 10, 'leche caliente|te|tecito'], ['Dar vueltas en la cama', 9, 'dar vueltas'], ['Leer', 8, 'libro'], ['Comer', 5, 'botanear|asaltar el refri'],
  ] },
  { q: 'Algo que se le regala a la suegra', a: [
    ['Perfume', 26], ['Ropa', 20, 'blusa|sueter|pijama'], ['Flores', 15, 'ramo'], ['Bolsa', 12, 'cartera|monedero'],
    ['Chocolates', 10, 'dulces'], ['Utensilios de cocina', 8, 'trastes|sarten|olla'], ['Nada', 5, 'nada de nada'],
  ] },
  { q: 'Algo que se pone en el árbol de Navidad', a: [
    ['Esferas', 34, 'bolitas'], ['Luces', 25, 'series|foquitos'], ['Estrella', 15, 'punta'], ['Escarcha', 9, 'guirnalda'],
    ['Moños', 7, 'listones'], ['Regalos', 6, 'cajas'], ['Angelito', 4, 'angel'],
  ] },
  { q: 'Algo que la gente pierde muy seguido', a: [
    ['Llaves', 33], ['Celular', 20, 'telefono'], ['Lentes', 13, 'anteojos'], ['Cartera', 11, 'billetera'],
    ['El control de la tele', 10, 'control|control remoto'], ['La paciencia', 7, 'paciencia'], ['Calcetines', 5, 'calcetin'],
  ] },
  { q: 'Algo que hace tu mamá cuando se enoja', a: [
    ['Gritar', 32, 'regañar'], ['Aventar la chancla', 22, 'chancla|chanclazo'], ['No hablar', 14, 'ignorar|ley del hielo'],
    ['Limpiar', 11, 'hacer el quehacer|barrer'], ['Decir tu nombre completo', 9, 'nombre completo'], ['Llorar', 7], ['Azotar la puerta', 5, 'portazo'],
  ] },
  { q: 'Un lugar donde la gente se duerme sin querer', a: [
    ['En el transporte', 30, 'camion|metro|micro|autobus'], ['En el trabajo', 18, 'oficina'], ['En la escuela', 15, 'salon|clase'],
    ['En el cine', 12, 'cine'], ['En misa', 11, 'iglesia'], ['En el sillón', 9, 'sofa|sala'], ['En el baño', 5, 'baño'],
  ] },
  { q: 'Algo que se le pide a Santa Claus', a: [
    ['Juguetes', 28], ['Bicicleta', 18, 'bici'], ['Videojuego', 16, 'consola|nintendo|playstation|xbox'], ['Celular', 13],
    ['Muñeca', 10, 'barbie'], ['Dinero', 9, 'lana'], ['Ropa', 6, 'tenis'],
  ] },
  { q: 'Algo que hacen los mexicanos en una posada', a: [
    ['Romper la piñata', 33, 'piñata'], ['Pedir posada', 19, 'cantar|letanias'], ['Tomar ponche', 15, 'ponche'],
    ['Bailar', 12], ['Comer tamales', 10, 'tamales|comer'], ['Echar relajo', 7, 'fiesta|cotorrear'], ['Rezar', 4, 'rosario'],
  ] },
  { q: 'Algo que encuentras en la bolsa de una señora', a: [
    ['Maquillaje', 27, 'labial|polvo'], ['Cartera', 20, 'monedero|dinero'], ['Pañuelos', 14, 'kleenex|servilletas'],
    ['Llaves', 12], ['Dulces', 10, 'chicles|mentas'], ['Celular', 9], ['Medicinas', 8, 'pastillas'],
  ] },
  { q: 'Una excusa para llegar tarde', a: [
    ['Había tráfico', 38, 'trafico'], ['Me quedé dormido', 20, 'no sono el despertador|dormido'], ['Se ponchó la llanta', 12, 'llanta|el carro'],
    ['Me sentí mal', 10, 'enfermo'], ['Se me hizo tarde', 9], ['Perdí el camión', 7, 'el metro'], ['Se me olvidó', 4, 'olvido'],
  ] },
  { q: 'Algo que haces en cuanto llegas a tu casa', a: [
    ['Quitarme los zapatos', 30, 'zapatos'], ['Ir al baño', 20, 'baño'], ['Comer', 16, 'abrir el refri'],
    ['Acostarme', 13, 'descansar|dormir'], ['Cambiarme de ropa', 10, 'ponerme la pijama|cambiarme'], ['Prender la tele', 7, 'tele'], ['Saludar', 4, 'saludar a mi familia|abrazar'],
  ] },
  { q: 'Algo que se come con tortilla', a: [
    ['Frijoles', 26], ['Carne', 21, 'bistec|asada'], ['Huevo', 15, 'huevito'], ['Aguacate', 12, 'guacamole'],
    ['Queso', 11], ['Chile', 9, 'salsa'], ['Sal', 6, 'tortilla con sal|taco de sal'],
  ] },
  { q: 'Algo que la gente hace en Año Nuevo', a: [
    ['Comer las uvas', 35, 'uvas|doce uvas'], ['Abrazarse', 18, 'abrazos'], ['Brindar', 14, 'tomar|champaña|sidra'],
    ['Hacer propósitos', 11, 'propositos'], ['Salir con maletas', 10, 'maletas|darle la vuelta a la cuadra'], ['Usar ropa interior roja o amarilla', 7, 'calzones|ropa interior'], ['Ver los fuegos artificiales', 5, 'cohetes|fuegos artificiales'],
  ] },
  { q: 'Un animal que la gente tiene de mascota', a: [
    ['Perro', 42, 'perrito|lomito'], ['Gato', 27, 'gatito|michi'], ['Pez', 9, 'pescado|peces'], ['Perico', 8, 'pajaro|loro|ave'],
    ['Tortuga', 6], ['Hámster', 5, 'hamster|raton'], ['Conejo', 3],
  ] },
  { q: 'Algo que la gente hace en el baño además de bañarse', a: [
    ['Ver el celular', 34, 'celular'], ['Cantar', 22], ['Pensar', 13, 'reflexionar'], ['Leer', 11, 'revistas'],
    ['Lavarse los dientes', 9, 'dientes'], ['Llorar', 6], ['Maquillarse', 5, 'peinarse|rasurarse'],
  ] },
  { q: 'Algo que traen los tamales', a: [
    ['Pollo', 28], ['Cerdo', 20, 'puerco|carne'], ['Salsa verde', 16, 'verde'], ['Rajas', 12, 'rajas con queso|queso'],
    ['Mole', 11], ['Dulce', 8, 'pasas|azucar'], ['Salsa roja', 5, 'roja'],
  ] },
  { q: 'Una razón por la que te regaña tu jefe', a: [
    ['Llegar tarde', 36, 'impuntualidad'], ['No hacer el trabajo', 20, 'flojera|no terminar'], ['Estar en el celular', 15, 'celular'],
    ['Faltar', 11, 'faltas'], ['Equivocarme', 9, 'errores'], ['Platicar', 6, 'chismear'], ['Contestar mal', 3, 'grosero'],
  ] },
  { q: 'Algo que se rompe muy fácil', a: [
    ['Vidrio', 30, 'vaso|cristal|ventana'], ['Huevo', 20], ['Corazón', 15, 'corazon'], ['Celular', 12, 'pantalla'],
    ['Platos', 10, 'plato'], ['Promesas', 8, 'promesa'], ['Uñas', 5, 'uña'],
  ] },
  { q: 'Algo que haces el 24 de diciembre en la noche', a: [
    ['Cenar', 36, 'cena'], ['Abrir regalos', 22, 'regalos'], ['Abrazar a la familia', 13, 'abrazos'], ['Ir a misa', 10, 'misa de gallo|iglesia'],
    ['Arrullar al Niño Dios', 8, 'niño dios|arrullar'], ['Tomar', 7, 'brindar|ponche'], ['Bailar', 4],
  ] },
  { q: 'Algo que le pones a unos tacos', a: [
    ['Salsa', 35, 'chile'], ['Limón', 22, 'limon'], ['Cebolla', 15], ['Cilantro', 12],
    ['Sal', 7], ['Piña', 5, 'pina'], ['Guacamole', 4, 'aguacate'],
  ] },
  { q: 'Algo que te da miedo encontrar en tu cama', a: [
    ['Araña', 34, 'arañas'], ['Cucaracha', 25, 'cucarachas'], ['Ratón', 14, 'raton|rata'], ['Víbora', 10, 'serpiente|culebra'],
    ['Alacrán', 8, 'escorpion'], ['Un fantasma', 5, 'fantasma|espiritu'], ['A mi suegra', 4, 'suegra'],
  ] },
  { q: 'Algo que hace la gente en el tráfico', a: [
    ['Tocar el claxon', 30, 'pitar|claxon'], ['Ver el celular', 22, 'celular'], ['Escuchar música', 16, 'radio|musica|cantar'],
    ['Enojarse', 14, 'groserias|insultar|mentar madres'], ['Maquillarse', 8], ['Comer', 6], ['Dormir', 4],
  ] },
  { q: 'Un dulce mexicano', a: [
    ['Mazapán', 31, 'mazapan'], ['Cocada', 17], ['Alegría', 14, 'alegria'], ['Glorias', 12, 'gloria'],
    ['Obleas', 10, 'oblea'], ['Tamarindo', 9, 'pulparindo'], ['Jamoncillo', 7, 'dulce de leche'],
  ] },
  { q: 'Algo que la gente hace en la playa', a: [
    ['Nadar', 33, 'meterse al mar'], ['Asolearse', 21, 'broncearse|tomar el sol'], ['Tomar', 14, 'cerveza|cheves'],
    ['Hacer castillos de arena', 11, 'castillos|arena'], ['Comer mariscos', 9, 'mariscos|comer'], ['Caminar', 7, 'pasear'], ['Surfear', 5, 'surf'],
  ] },
  { q: 'Algo que dicen las abuelitas', a: [
    ['Come más', 33, 'comer|estas flaco|ya comiste'], ['Abrígate', 20, 'tapate|chamarra'], ['Mijo', 14, 'mijito|mija'],
    ['Ya ni me visitas', 12, 'visitame'], ['Dios te bendiga', 10, 'bendiciones'], ['En mis tiempos', 7], ['Te vas a enfermar', 4, 'enfermarte'],
  ] },
  { q: 'Algo que se hace en una carne asada', a: [
    ['Comer', 30, 'carne'], ['Tomar cerveza', 25, 'tomar|cheves|cerveza'], ['Poner música', 14, 'musica|bocina'],
    ['Platicar', 12, 'convivir|cotorrear'], ['Prender el carbón', 9, 'asar|carbon'], ['Jugar futbol', 6, 'futbol'], ['Ver el partido', 4, 'partido'],
  ] },
  { q: 'Algo que la gente hace en un aeropuerto', a: [
    ['Esperar', 28, 'esperar el vuelo'], ['Documentar maletas', 20, 'maletas|documentar'], ['Comer', 16],
    ['Comprar', 12, 'duty free|tiendas'], ['Dormir', 10], ['Ver el celular', 9, 'celular'], ['Despedirse', 5, 'llorar|abrazar'],
  ] },
  { q: 'Un villancico o canción de Navidad', a: [
    ['Los peces en el río', 30, 'peces en el rio|los peces'], ['Noche de paz', 22], ['Campana sobre campana', 15, 'campana'],
    ['El burrito sabanero', 12, 'burrito sabanero|mi burrito'], ['Jingle bells', 10, 'cascabel'], ['El tamborilero', 7, 'tamborilero'], ['Feliz Navidad', 4],
  ] },
  { q: 'Algo que te pones cuando hace frío', a: [
    ['Chamarra', 36, 'abrigo|chaqueta'], ['Suéter', 20, 'sueter|sudadera'], ['Bufanda', 14], ['Gorro', 11, 'gorra'],
    ['Guantes', 9], ['Calcetines', 6, 'calcetas'], ['Cobija', 4, 'cobijita|manta'],
  ] },
  { q: 'Algo que se lleva a un día de campo', a: [
    ['Comida', 30, 'tortas|sandwiches'], ['Refrescos', 18, 'bebidas|agua'], ['Mantel', 15, 'cobija|manta'],
    ['Pelota', 12, 'balon'], ['Canasta', 10, 'hielera'], ['Fruta', 9], ['Bloqueador', 6, 'repelente'],
  ] },
  { q: 'Un trabajo que todos los niños quieren tener', a: [
    ['Doctor', 28, 'medico'], ['Futbolista', 22, 'jugador de futbol'], ['Bombero', 14], ['Maestro', 12, 'maestra|profesor'],
    ['Policía', 10, 'policia'], ['Youtuber', 9, 'influencer|streamer'], ['Astronauta', 5],
  ] },
];
