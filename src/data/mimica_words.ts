// Palabras de Mímica por categoría: cosas comunes que casi cualquiera puede actuar y adivinar.
// Las primeras 4 categorías son las rondas por defecto.
import { MODO_PRUEBA } from './modo';
import { PRUEBA_MIMICA } from './prueba';

export const MIMICA_CATEGORIES: Record<string, string[]> = MODO_PRUEBA ? PRUEBA_MIMICA : {
  'Animales': [
    'Perro', 'Gato', 'Elefante', 'Mono', 'Serpiente', 'León', 'Pingüino', 'Rana', 'Canguro', 'Caballo',
    'Pájaro', 'Oso', 'Delfín', 'Tigre', 'Vaca', 'Cerdo', 'Oveja', 'Ratón', 'Cocodrilo', 'Tiburón',
    'Águila', 'Mariposa', 'Abeja', 'Araña', 'Cangrejo', 'Pulpo', 'Tortuga', 'Camello', 'Jirafa', 'Cebra',
    'Rinoceronte', 'Hipopótamo', 'Lobo', 'Zorro', 'Murciélago', 'Búho', 'Pato', 'Gallo', 'Gallina', 'Guajolote',
    'Avestruz', 'Pavo real', 'Flamenco', 'Cisne', 'Pelícano', 'Conejo', 'Pez', 'Gusano', 'Caracol', 'Ardilla',
    'Gorila', 'Koala', 'Foca', 'Ballena', 'Hormiga', 'Mosquito', 'Venado', 'Chivo', 'Perico', 'Pollito',
  ],
  'Acciones': [
    'Nadar', 'Correr', 'Saltar', 'Volar', 'Bailar', 'Cantar', 'Llorar', 'Reír', 'Dormir', 'Despertar',
    'Comer', 'Beber', 'Leer', 'Escribir', 'Dibujar', 'Pintar una pared', 'Manejar', 'Andar en bicicleta', 'Remar', 'Pescar',
    'Cocinar', 'Lavar los trastes', 'Planchar', 'Barrer', 'Limpiar ventanas', 'Jugar futbol', 'Jugar básquetbol', 'Jugar tenis', 'Jugar golf', 'Jugar béisbol',
    'Bostezar', 'Estornudar', 'Aplaudir', 'Cepillarse los dientes', 'Bañarse', 'Peinarse', 'Maquillarse', 'Tomarse una selfie', 'Pedir un taxi', 'Patinar',
    'Esquiar', 'Surfear', 'Escalar', 'Boxear', 'Hacer lagartijas', 'Levantar pesas', 'Jugar boliche', 'Jugar videojuegos', 'Tocar la guitarra', 'Tocar el piano',
    'Tocar la batería', 'Sacar a pasear al perro', 'Cambiar un pañal', 'Ordeñar una vaca', 'Inflar un globo', 'Lavarse las manos', 'Tender la cama', 'Hacer yoga', 'Ponerse los zapatos', 'Hablar por teléfono',
  ],
  'Personajes y oficios': [
    'Doctor', 'Enfermera', 'Bombero', 'Policía', 'Maestro', 'Estudiante', 'Cocinero', 'Mesero', 'Piloto', 'Aeromoza',
    'Chofer', 'Mecánico', 'Carpintero', 'Plomero', 'Electricista', 'Pintor', 'Músico', 'Cantante', 'Bailarina', 'Actor',
    'Director de orquesta', 'Escritor', 'Escultor', 'Arquitecto', 'Ingeniero', 'Abogado', 'Juez', 'Presidente', 'Rey', 'Reina',
    'Príncipe', 'Princesa', 'Caballero', 'Mago', 'Bruja', 'Fantasma', 'Vampiro', 'Zombi', 'Momia', 'Extraterrestre',
    'Astronauta', 'Superhéroe', 'Payaso', 'Pirata', 'Dentista', 'Peluquero', 'Fotógrafo', 'Futbolista', 'Boxeador', 'Luchador',
    'Jardinero', 'Cartero', 'Granjero', 'Vaquero', 'Ninja', 'Robot', 'Bebé', 'Abuelito', 'Sirena', 'Mariachi',
  ],
  'Navidad y fiestas': [
    'Santa Claus', 'Reno', 'Duende', 'Muñeco de nieve', 'Árbol de Navidad', 'Regalo', 'Envolver un regalo', 'Piñata', 'Romper la piñata', 'Rosca de Reyes',
    'Reyes Magos', 'Pastor', 'Ángel', 'Estrella de Belén', 'Nacimiento', 'Cantar villancicos', 'Pedir posada', 'Ponche', 'Tamal', 'Comer uvas',
    'Brindar', 'Abrazo de Año Nuevo', 'Fuegos artificiales', 'Trineo', 'Bastón de caramelo', 'Chimenea', 'Calcetín navideño', 'Colgar esferas', 'Luces de Navidad', 'Campana',
    'Hornear galletas', 'Chocolate caliente', 'Bola de nieve', 'Guerra de bolas de nieve', 'Patinar en hielo', 'Grinch', 'Corona navideña', 'Vela', 'Muérdago', 'Pavo',
    'Cena de Navidad', 'Abrir regalos', 'Carta a Santa', 'Niño Dios', 'Tormenta de nieve', 'Bufanda', 'Guantes', 'Gorro', 'Suéter navideño', 'Temblar de frío',
    'Año Nuevo', 'Confeti', 'Pastel', 'Cumpleaños', 'Buñuelos', 'Arrullar al Niño Dios', 'Maleta de Año Nuevo', 'Cohete', 'Ponerse la pijama', 'Esperar a Santa',
  ],
  'Objetos': [
    'Guitarra', 'Teléfono', 'Computadora', 'Cámara', 'Reloj', 'Lentes', 'Sombrero', 'Zapatos', 'Paraguas', 'Libro',
    'Lápiz', 'Pluma', 'Tijeras', 'Martillo', 'Llave', 'Puerta', 'Ventana', 'Silla', 'Mesa', 'Cama',
    'Sillón', 'Televisión', 'Refrigerador', 'Horno', 'Microondas', 'Lavadora', 'Plancha', 'Aspiradora', 'Escoba', 'Cepillo',
    'Peine', 'Espejo', 'Toalla', 'Jabón', 'Cepillo de dientes', 'Tenedor', 'Cuchillo', 'Cuchara', 'Plato', 'Vaso',
    'Taza', 'Botella', 'Pelota', 'Bicicleta', 'Carro', 'Licuadora', 'Control remoto', 'Audífonos', 'Mochila', 'Globo',
    'Papalote', 'Yoyo', 'Nieve', 'Lluvia', 'Viento', 'Sol', 'Fuego', 'Hielo', 'Árbol', 'Flor',
  ],
};
