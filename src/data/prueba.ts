// Datos de PRUEBA para todos los juegos. Se usan solo cuando MODO_PRUEBA = true (src/data/modo.ts).
// Son a propósito distintos de los reales, para probar sin descubrir lo que se jugará en Navidad.
import type { Question } from './questions';
import type { BoardDef } from './encuesta_boards';

const q = (question: string, correct: string, ...wrong: string[]): Question => ({
  question,
  options: [correct, ...wrong],
  answerIndex: 0,
});

// ---------- Preguntas ----------
export const PRUEBA_PREGUNTAS: Record<string, Question[]> = {
  'Prueba: Números': [
    q('[Prueba] ¿Cuánto es 2 + 2?', '4', '3', '5', '22'),
    q('[Prueba] ¿Cuánto es 10 − 3?', '7', '6', '8', '13'),
    q('[Prueba] ¿Cuánto es 3 × 3?', '9', '6', '12', '33'),
    q('[Prueba] ¿Cuánto es 20 ÷ 4?', '5', '4', '6', '80'),
    q('[Prueba] ¿Qué número va después del 99?', '100', '98', '101', '999'),
    q('[Prueba] ¿Cuántos lados tiene un triángulo?', '3', '4', '5', '6'),
    q('[Prueba] ¿Cuántos días tiene una semana?', '7', '5', '6', '10'),
    q('[Prueba] ¿Cuántos minutos tiene una hora?', '60', '100', '30', '24'),
  ],
  'Prueba: Colores': [
    q('[Prueba] ¿De qué color es el cielo despejado?', 'Azul', 'Verde', 'Rojo', 'Morado'),
    q('[Prueba] ¿De qué color es el pasto?', 'Verde', 'Azul', 'Naranja', 'Gris'),
    q('[Prueba] Rojo + amarillo da…', 'Naranja', 'Verde', 'Morado', 'Café'),
    q('[Prueba] Azul + amarillo da…', 'Verde', 'Rosa', 'Naranja', 'Negro'),
    q('[Prueba] ¿De qué color es la nieve?', 'Blanco', 'Azul', 'Gris', 'Amarillo'),
    q('[Prueba] ¿De qué color es un plátano maduro?', 'Amarillo', 'Rojo', 'Azul', 'Morado'),
    q('[Prueba] ¿Qué color se usa para "alto" en el semáforo?', 'Rojo', 'Verde', 'Amarillo', 'Azul'),
    q('[Prueba] Blanco + negro da…', 'Gris', 'Café', 'Azul', 'Rosa'),
  ],
  'Prueba: Letras': [
    q('[Prueba] ¿Cuál es la primera letra del abecedario?', 'A', 'B', 'Z', 'E'),
    q('[Prueba] ¿Cuál es la última letra del abecedario?', 'Z', 'Y', 'X', 'A'),
    q('[Prueba] ¿Con qué letra empieza "Gato"?', 'G', 'J', 'C', 'T'),
    q('[Prueba] ¿Cuántas vocales hay en español?', '5', '4', '6', '7'),
    q('[Prueba] ¿Qué letra va después de la "M"?', 'N', 'L', 'Ñ', 'O'),
    q('[Prueba] ¿Con qué letra termina "Sol"?', 'L', 'S', 'O', 'N'),
    q('[Prueba] ¿Cuál de estas es vocal?', 'E', 'B', 'K', 'R'),
    q('[Prueba] ¿Cuántas letras tiene "Casa"?', '4', '3', '5', '6'),
  ],
  'Prueba: Formas': [
    q('[Prueba] ¿Qué forma tiene una pelota?', 'Esfera', 'Cubo', 'Pirámide', 'Cilindro'),
    q('[Prueba] ¿Cuántos lados tiene un cuadrado?', '4', '3', '5', '8'),
    q('[Prueba] ¿Qué forma tiene un dado?', 'Cubo', 'Esfera', 'Cono', 'Triángulo'),
    q('[Prueba] ¿Cuántas esquinas tiene un rectángulo?', '4', '2', '6', '0'),
    q('[Prueba] ¿Qué forma tiene una moneda?', 'Círculo', 'Cuadrado', 'Rombo', 'Estrella'),
    q('[Prueba] ¿Cuántos lados tiene un hexágono?', '6', '5', '7', '8'),
    q('[Prueba] ¿Qué forma tiene un cono de helado?', 'Cono', 'Cubo', 'Esfera', 'Prisma'),
    q('[Prueba] ¿Cuántos lados tiene un círculo?', 'Ninguno', '1', '4', '360'),
  ],
  'Prueba: Extra': [
    q('[Prueba] ¿Esta es una pregunta de prueba?', 'Sí', 'No', 'Tal vez', 'Quién sabe'),
    q('[Prueba] ¿Qué botón tocas para contestar?', 'El de la respuesta', 'Ninguno', 'El de apagar', 'Todos'),
    q('[Prueba] ¿Cuántas opciones tiene cada pregunta?', '4', '2', '3', '5'),
    q('[Prueba] ¿Cuál es la respuesta correcta?', 'Esta', 'Esta no', 'Tampoco', 'Nop'),
  ],
};

// ---------- Dibujo ----------
export const PRUEBA_DIBUJO: Record<string, string[]> = {
  'Prueba: Formas': ['Círculo', 'Cuadrado', 'Triángulo', 'Estrella', 'Corazón', 'Rombo', 'Óvalo', 'Flecha', 'Rayo', 'Luna', 'Nube', 'Espiral'],
  'Prueba: Números': ['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Cero', 'Diez', 'Cien'],
  'Prueba: Letras': ['Letra A', 'Letra B', 'Letra C', 'Letra D', 'Letra E', 'Letra F', 'Letra G', 'Letra H', 'Letra M', 'Letra O', 'Letra S', 'Letra Z'],
  'Prueba: Caritas': ['Carita feliz', 'Carita triste', 'Carita enojada', 'Carita dormida', 'Carita sorprendida', 'Carita guiñando', 'Carita con lentes', 'Carita con bigote', 'Carita llorando', 'Carita riendo', 'Carita con lengua', 'Carita con corona'],
};

// ---------- Mímica ----------
export const PRUEBA_MIMICA: Record<string, string[]> = {
  'Prueba: Gestos': ['Saludar', 'Decir adiós', 'Decir que sí', 'Decir que no', 'Pulgar arriba', 'Señalar', 'Encoger hombros', 'Guiñar', 'Rascarse la cabeza', 'Cruzar los brazos', 'Tocarse la nariz', 'Mandar un beso'],
  'Prueba: Movimientos': ['Caminar', 'Sentarse', 'Pararse', 'Girar', 'Agacharse', 'Estirarse', 'Brincar en un pie', 'Marchar', 'Caminar hacia atrás', 'Caminar de puntitas', 'Correr en su lugar', 'Quedarse congelado'],
  'Prueba: Números con dedos': ['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Diez', 'Cero', 'Once'],
  'Prueba: Formas con manos': ['Círculo', 'Cuadrado', 'Triángulo', 'Corazón', 'Estrella', 'Línea', 'Zigzag', 'Ola', 'Rayo', 'Flecha', 'Cruz', 'Espiral'],
};

// ---------- La Encuesta ----------
const tablero = (q: string, ...a: string[]): BoardDef => ({
  q: `[Prueba] ${q}`,
  a: a.map((t, i) => [t, [30, 22, 16, 12, 9, 7, 4][i]] as [string, number]),
});

export const PRUEBA_ENCUESTA: BoardDef[] = [
  tablero('Un color', 'Rojo', 'Azul', 'Verde', 'Amarillo', 'Negro', 'Blanco', 'Morado'),
  tablero('Un número del 1 al 10', 'Siete', 'Tres', 'Cinco', 'Uno', 'Diez', 'Dos', 'Ocho'),
  tablero('Una forma geométrica', 'Círculo', 'Cuadrado', 'Triángulo', 'Rectángulo', 'Estrella', 'Rombo', 'Hexágono'),
  tablero('Un día de la semana', 'Viernes', 'Sábado', 'Domingo', 'Lunes', 'Miércoles', 'Jueves', 'Martes'),
  tablero('Un mes del año', 'Diciembre', 'Enero', 'Mayo', 'Julio', 'Abril', 'Octubre', 'Marzo'),
  tablero('Una vocal', 'A', 'E', 'O', 'I', 'U', 'Ninguna', 'Todas'),
  tablero('Una letra del abecedario', 'A', 'Z', 'B', 'M', 'S', 'D', 'X'),
  tablero('Una parte del cuerpo', 'Mano', 'Cabeza', 'Pie', 'Ojo', 'Nariz', 'Boca', 'Oreja'),
  tablero('Una dirección', 'Arriba', 'Abajo', 'Izquierda', 'Derecha', 'Adelante', 'Atrás', 'Norte'),
  tablero('Algo que tiene números', 'Reloj', 'Calendario', 'Teléfono', 'Calculadora', 'Dado', 'Regla', 'Billete'),
  tablero('Una estación del año', 'Verano', 'Invierno', 'Primavera', 'Otoño', 'Temporada de lluvias', 'Ninguna', 'Todas'),
  tablero('Algo que es redondo', 'Pelota', 'Moneda', 'Rueda', 'Plato', 'Reloj', 'Botón', 'Anillo'),
  tablero('Un punto cardinal', 'Norte', 'Sur', 'Este', 'Oeste', 'Noreste', 'Suroeste', 'Centro'),
  tablero('Algo que hay en un teclado', 'Letras', 'Números', 'Espacio', 'Enter', 'Borrar', 'Flechas', 'Shift'),
  tablero('Una figura de la baraja', 'As', 'Rey', 'Reina', 'Jota', 'Comodín', 'Corazones', 'Tréboles'),
  tablero('Una nota musical', 'Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'),
  tablero('Algo que mide', 'Regla', 'Báscula', 'Termómetro', 'Cinta métrica', 'Reloj', 'Velocímetro', 'Metro'),
  tablero('Algo que tiene botones', 'Control remoto', 'Camisa', 'Teléfono', 'Elevador', 'Calculadora', 'Teclado', 'Abrigo'),
];

// ---------- Atínale al precio (pesos, inventados para probar) ----------
export const PRUEBA_PRECIO: Record<string, [name: string, unit: string, price: number, wiki: string][]> = {
  'Prueba: Monedas': [
    ['Una moneda de diez', '1 pieza', 10, ''],
    ['Dos monedas de cinco', '2 piezas', 10, ''],
    ['Tres monedas de diez', '3 piezas', 30, ''],
    ['Un billete de cincuenta', '1 billete', 50, ''],
    ['Un billete de cien y uno de veinte', '2 billetes', 120, ''],
    ['Cinco monedas de uno', '5 piezas', 5, ''],
  ],
  'Prueba: Redondos': [
    ['Artículo de prueba A', '1 pieza', 100, ''],
    ['Artículo de prueba B', '1 pieza', 250, ''],
    ['Artículo de prueba C', '1 pieza', 500, ''],
    ['Artículo de prueba D', '1 pieza', 1000, ''],
    ['Artículo de prueba E', '1 pieza', 75, ''],
    ['Artículo de prueba F', '1 pieza', 2000, ''],
  ],
  'Prueba: Dobles': [
    ['El doble de 50', 'cálculo', 100, ''],
    ['El doble de 120', 'cálculo', 240, ''],
    ['El doble de 300', 'cálculo', 600, ''],
    ['El doble de 15', 'cálculo', 30, ''],
    ['El doble de 1000', 'cálculo', 2000, ''],
    ['El doble de 45', 'cálculo', 90, ''],
  ],
  'Prueba: Sumas': [
    ['100 + 100', 'cálculo', 200, ''],
    ['250 + 50', 'cálculo', 300, ''],
    ['999 + 1', 'cálculo', 1000, ''],
    ['40 + 25', 'cálculo', 65, ''],
    ['1500 + 500', 'cálculo', 2000, ''],
    ['12 + 8', 'cálculo', 20, ''],
  ],
};

// ---------- Subasta ----------
// Los 3 primeros artículos se ven durante la subasta (con nombre); los demás son cajas cerradas.
type Item = [name: string, note: string, value: number, wiki: string];
const almacen = (n: number, hint: string, items: [string, string, number][]) => ({
  name: `Almacén de prueba ${n}`,
  hint: `[Prueba] ${hint}`,
  items: items.map(([name, note, value]) => [name, note, value, ''] as Item),
});

export const PRUEBA_SUBASTA = {
  units: [
    almacen(1, 'Cosas de escuela.', [['Lápices de prueba', 'Caja de 12', 300], ['Cuadernos de prueba', 'Nuevos', 500], ['Mochila de prueba', 'Rota', 200], ['Calculadora de prueba', 'Funciona', 800], ['Globo terráqueo de prueba', 'Bonito', 1500], ['Cajas de gises', 'Muchísimas', 100]]),
    almacen(2, 'Cosas de cocina.', [['Ollas de prueba', 'Usadas', 600], ['Platos de prueba', 'Algunos rotos', 300], ['Licuadora de prueba', 'No prende', 200], ['Batidora de prueba', 'Funciona', 1800], ['Vajilla de prueba', '¡Completa!', 6000], ['Cucharas de prueba', 'Dobladas', 50]]),
    almacen(3, 'Cosas de deporte.', [['Balón de prueba', 'Ponchado', 100], ['Raqueta de prueba', 'Sin cuerdas', 150], ['Patines de prueba', 'Buen estado', 900], ['Bicicleta de prueba', 'Restaurable', 2500], ['Pesas de prueba', 'Pesadas', 1200], ['Trofeo de prueba', 'De plástico', 80]]),
    almacen(4, 'Cosas de música.', [['Guitarra de prueba', 'Sin cuerdas', 700], ['Teclado de prueba', 'Le faltan teclas', 400], ['Bocina de prueba', 'Funciona', 1500], ['Batería de prueba', '¡Completa!', 9000], ['Discos de prueba', 'Rayados', 100], ['Atril de prueba', 'Doblado', 60]]),
    almacen(5, 'Cosas de jardín.', [['Macetas de prueba', 'Vacías', 150], ['Manguera de prueba', 'Con fugas', 80], ['Podadora de prueba', 'No arranca', 500], ['Asador de prueba', 'Seminuevo', 3000], ['Sillas de prueba', 'Oxidadas', 400], ['Regadera de prueba', 'Buena', 120]]),
    almacen(6, 'Cosas de oficina.', [['Engrapadora de prueba', 'Funciona', 90], ['Silla de prueba', 'Rechina', 600], ['Archivero de prueba', 'Sin llave', 700], ['Impresora de prueba', 'Sin tinta', 400], ['Laptop de prueba', '¡Funciona!', 7000], ['Hojas de prueba', 'Paquetes', 200]]),
    almacen(7, 'Cosas de fiesta.', [['Globos de prueba', 'Bolsas', 100], ['Piñata de prueba', 'Aplastada', 80], ['Luces de prueba', 'Funcionan', 600], ['Máquina de humo de prueba', 'No prende', 300], ['Mesa de prueba', 'Plegable', 800], ['Rocola de prueba', '¡Restaurable!', 4000]]),
    almacen(8, 'Cosas de juguetería.', [['Muñecos de prueba', 'Sin cabeza', 50], ['Carritos de prueba', 'Colección', 1200], ['Rompecabezas de prueba', 'Incompletos', 40], ['Consola de prueba', 'Funciona', 3500], ['Peluches de prueba', 'Bolsas', 300], ['Tren de prueba', 'Eléctrico', 2000]]),
  ],
};

// ---------- Ruleta de regalos ----------
export const PRUEBA_INVITADOS: string[] = Array.from({ length: 12 }, (_, i) => `Invitado ${i + 1}`);

const emoji = (e: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text x="50" y="68" font-size="64" text-anchor="middle">${e}</text></svg>`)}`;

export const PRUEBA_REGALOS: { id: string; name: string; img: string }[] = [
  ['🎁', 'Caja roja'], ['🎁', 'Caja roja'], ['📦', 'Caja café'], ['🧸', 'Osito de prueba'],
  ['⭐', 'Estrella'], ['🎈', 'Globo'], ['🎈', 'Globo'], ['🔔', 'Campana'],
  ['🧦', 'Calcetín'], ['🍬', 'Dulce'], ['🎀', 'Moño'], ['🎀', 'Moño'],
].map(([e, name], i) => ({ id: `prueba-${i + 1}`, name: `${name} (prueba)`, img: emoji(e) }));
