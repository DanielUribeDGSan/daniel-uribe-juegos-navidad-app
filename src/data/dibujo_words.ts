// Palabras de Dibujo por categoría: cosas fáciles de dibujar y de adivinar.
// Las primeras 4 categorías son las rondas por defecto.
import { MODO_PRUEBA } from './modo';
import { PRUEBA_DIBUJO } from './prueba';

export const DIBUJO_CATEGORIES: Record<string, string[]> = MODO_PRUEBA ? PRUEBA_DIBUJO : {
  'Animales': [
    'Perro', 'Gato', 'Pez', 'Pájaro', 'Serpiente', 'Tortuga', 'Elefante', 'Jirafa', 'León', 'Tigre',
    'Oso', 'Mariposa', 'Caracol', 'Araña', 'Abeja', 'Hormiga', 'Ratón', 'Conejo', 'Vaca', 'Cerdo',
    'Oveja', 'Caballo', 'Gallina', 'Pollito', 'Pato', 'Búho', 'Tucán', 'Delfín', 'Ballena', 'Tiburón',
    'Pulpo', 'Cangrejo', 'Estrella de mar', 'Medusa', 'Rana', 'Cocodrilo', 'Mono', 'Cebra', 'Camello', 'Canguro',
    'Koala', 'Panda', 'Murciélago', 'Lombriz', 'Catarina', 'Libélula', 'Flamenco', 'Pavo real', 'Dinosaurio', 'Dragón',
    'Unicornio', 'Ardilla', 'Zorro', 'Lobo', 'Foca', 'Hipopótamo', 'Rinoceronte', 'Burro', 'Chivo', 'Perico',
  ],
  'Comida': [
    'Manzana', 'Plátano', 'Naranja', 'Uvas', 'Fresa', 'Sandía', 'Piña', 'Cereza', 'Pera', 'Limón',
    'Aguacate', 'Zanahoria', 'Elote', 'Jitomate', 'Brócoli', 'Chile', 'Papa', 'Cebolla', 'Huevo', 'Pan',
    'Concha', 'Torta', 'Taco', 'Pizza', 'Hamburguesa', 'Hot dog', 'Papas fritas', 'Helado', 'Paleta', 'Dona',
    'Pastel', 'Galleta', 'Chocolate', 'Dulce', 'Café', 'Leche', 'Queso', 'Pollo rostizado', 'Pescado frito', 'Salchicha',
    'Sushi', 'Palomitas', 'Refresco', 'Jugo', 'Sándwich', 'Quesadilla', 'Coco', 'Hongo', 'Cacahuate', 'Miel',
    'Espagueti', 'Cereal', 'Sopa', 'Burrito', 'Nachos', 'Churro', 'Gelatina', 'Pepino', 'Mango', 'Pay',
  ],
  'Cosas de la casa': [
    'Silla', 'Mesa', 'Cama', 'Sillón', 'Televisión', 'Computadora', 'Teléfono', 'Lámpara', 'Espejo', 'Ventana',
    'Puerta', 'Reloj', 'Llave', 'Foco', 'Escoba', 'Cubeta', 'Tijeras', 'Lápiz', 'Libro', 'Taza',
    'Vaso', 'Plato', 'Tenedor', 'Cuchara', 'Cuchillo', 'Olla', 'Sartén', 'Refrigerador', 'Lavadora', 'Regadera',
    'Escalera', 'Paraguas', 'Sombrero', 'Zapatos', 'Camisa', 'Pantalones', 'Vestido', 'Lentes', 'Anillo', 'Corona',
    'Calcetín', 'Mochila', 'Guitarra', 'Piano', 'Tambor', 'Trompeta', 'Micrófono', 'Audífonos', 'Radio', 'Cámara',
    'Pelota', 'Globo', 'Papalote', 'Martillo', 'Vela', 'Cepillo de dientes', 'Peine', 'Toalla', 'Jabón', 'Almohada',
  ],
  'Navidad': [
    'Árbol de Navidad', 'Esfera', 'Santa Claus', 'Reno', 'Trineo', 'Muñeco de nieve', 'Regalo', 'Moño', 'Calcetín navideño', 'Bastón de caramelo',
    'Campana', 'Corona navideña', 'Nochebuena', 'Piñata', 'Rosca de Reyes', 'Ángel', 'Pastor', 'Estrella de Belén', 'Pesebre', 'Niño Dios',
    'Gorro de Santa', 'Duende', 'Chimenea', 'Galleta de jengibre', 'Copo de nieve', 'Bola de nieve', 'Bufanda', 'Guantes', 'Suéter navideño', 'Chocolate caliente',
    'Ponche', 'Pavo', 'Fuegos artificiales', 'Brindis', 'Confeti', 'Esquís', 'Pino', 'Luces de Navidad', 'Cascanueces', 'Muérdago',
    'Carta a Santa', 'Grinch', 'Nacimiento', 'Reyes Magos', 'Rodolfo el reno', 'Patines de hielo', 'Iglú', 'Oso polar', 'Pingüino', 'Velas de Adviento',
    'Tamborilero', 'Burrito sabanero', 'Uvas de Año Nuevo', 'Maleta', 'Calendario', 'Bombón', 'Tamales', 'Postal navideña', 'Polo Norte', 'Cabaña con nieve',
  ],
  'Lugares y transporte': [
    'Casa', 'Castillo', 'Escuela', 'Iglesia', 'Hospital', 'Edificio', 'Puente', 'Faro', 'Granja', 'Tienda de campaña',
    'Pirámide', 'Volcán', 'Montaña', 'Isla', 'Playa', 'Río', 'Cascada', 'Desierto', 'Bosque', 'Parque',
    'Columpio', 'Resbaladilla', 'Alberca', 'Estadio', 'Cohete', 'Avión', 'Helicóptero', 'Barco', 'Velero', 'Submarino',
    'Tren', 'Autobús', 'Carro', 'Taxi', 'Moto', 'Bicicleta', 'Patineta', 'Camión de bomberos', 'Ambulancia', 'Patrulla',
    'Tractor', 'Globo aerostático', 'Semáforo', 'Gasolinera', 'Rueda de la fortuna', 'Carrusel', 'Sol', 'Luna', 'Estrella fugaz', 'Nube',
    'Arcoíris', 'Rayo', 'Lluvia', 'Nieve', 'Árbol', 'Flor', 'Cactus', 'Palmera', 'Planeta', 'Tornado',
  ],
};
