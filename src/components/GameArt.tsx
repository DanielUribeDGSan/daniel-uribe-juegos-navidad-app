// Ilustraciones 3D navideñas (Microsoft Fluent 3D, licencia MIT) guardadas en public/assets/3d.
import type { CSSProperties, ReactElement } from 'react';

export type GameTab = 'PREGUNTAS' | 'MIMICA' | 'DIBUJO' | 'PRECIO' | 'SUBASTA' | 'ENCUESTA' | 'RULETA';

export type Img3DName =
  | 'bell' | 'candle' | 'cart' | 'key' | 'moneybag' | 'package' | 'cookie' | 'crayon' | 'deer' | 'gift' | 'masks' | 'palette' | 'phone' | 'popper' | 'question'
  | 'santa' | 'sled' | 'slot' | 'snowflake' | 'snowman' | 'sparkles' | 'star' | 'timer' | 'tree' | 'trophy';

/** Imagen 3D con sombra suave. `float` la hace flotar. */
export function Img3D({ name, className = '', float = false, style }: { name: Img3DName; className?: string; float?: boolean; style?: CSSProperties }) {
  return (
    <img src={`/assets/3d/${name}.png`} alt="" aria-hidden="true" draggable={false}
      className={`img-3d object-contain ${float ? 'float' : ''} ${className}`} style={style} />
  );
}

export const GAME_META: Record<GameTab, { name: string; tile: string; about: string; subtitle: string; img: Img3DName; extra: Img3DName }> = {
  PREGUNTAS: {
    name: 'Preguntas',
    tile: 'bg-cat-red',
    subtitle: 'Trivia por turnos',
    img: 'question',
    extra: 'gift',
    about: 'Son 4 rondas, cada una de un tema distinto. Cada integrante contesta 5 preguntas seguidas en el celular del equipo y luego tiene 5 segundos para pasárselo al siguiente. Mientras más rápido contesten, más puntos.',
  },
  MIMICA: {
    name: 'Mímica',
    tile: 'bg-cat-purple',
    subtitle: 'Actúa sin hablar',
    img: 'masks',
    extra: 'santa',
    about: 'Cada integrante actúa 5 palabras seguidas que ve en el celular y su equipo adivina; el equipo anterior valida desde su celular. Luego hay 5 segundos para pasar el celular. 4 rondas con temas distintos; gana el equipo que tarde menos.',
  },
  DIBUJO: {
    name: 'Dibujo',
    tile: 'bg-cat-blue',
    subtitle: 'Dibuja en el celular',
    img: 'palette',
    extra: 'crayon',
    about: 'Cada integrante dibuja 5 cosas seguidas en el celular y el dibujo sale en esta pantalla. Su equipo grita respuestas y el equipo anterior valida. Luego hay 5 segundos para pasar el celular. 4 rondas con temas distintos; gana el equipo que tarde menos.',
  },
  PRECIO: {
    name: 'Atínale al precio',
    tile: 'bg-cat-amber',
    subtitle: 'Precios en México',
    img: 'moneybag',
    extra: 'cart',
    about: 'Sale la foto de un producto o servicio y el equipo escribe en el celular cuánto creen que cuesta en pesos. Si quedan a 5% o menos ganan 1000 puntos; mientras más lejos, menos puntos. Cada integrante adivina 5 y le pasa el celular al siguiente. 4 rondas.',
  },
  SUBASTA: {
    name: 'Subasta de almacenes',
    tile: 'bg-cat-cocoa',
    subtitle: '¿Tesoro o basura?',
    img: 'package',
    extra: 'key',
    about: 'Se abre un almacén: se ven algunas cosas y el resto viene en cajas cerradas. Cada equipo puja desde su celular con su dinero (lo que gasten ya no regresa). Al cerrar la subasta se revela todo y cuánto vale. Gana el equipo que termine con más dinero, contando lo que vale lo que compró.',
  },
  ENCUESTA: {
    name: 'La Encuesta',
    tile: 'bg-cat-red',
    subtitle: 'Le preguntamos a 100 personas',
    img: 'bell',
    extra: 'star',
    about: 'Dos equipos adivinan las 7 respuestas más populares de una encuesta. Uno de cada equipo pasa al frente y el primero que toca el botón en su celular contesta; quien gane decide si juega o pasa. Contestan uno por uno manteniendo presionado el botón y diciendo su respuesta en voz alta: la IA revisa si está en el tablero. Con 3 tachas el otro equipo puede robarse los puntos. 2 rondas de 4 tableros; la segunda vale doble.',
  },
  RULETA: {
    name: 'Ruleta',
    tile: 'bg-cat-pine',
    subtitle: 'Tragamonedas',
    img: 'slot',
    extra: 'star',
    about: 'Tragamonedas navideño para jugar entre rondas.',
  },
};

const art = (name: Img3DName) => ({ className = '' }: { className?: string }) => <Img3D name={name} className={className} />;

export const PreguntasArt = art('question');
export const MimicaArt = art('masks');
export const DibujoArt = art('palette');
export const PrecioArt = art('moneybag');
export const SubastaArt = art('package');
export const EncuestaArt = art('bell');
export const RuletaArt = art('slot');

export const GAME_ART: Record<GameTab, (p: { className?: string }) => ReactElement> = {
  PREGUNTAS: PreguntasArt,
  MIMICA: MimicaArt,
  DIBUJO: DibujoArt,
  PRECIO: PrecioArt,
  SUBASTA: SubastaArt,
  ENCUESTA: EncuestaArt,
  RULETA: RuletaArt,
};

/** Logo: árbol de Navidad 3D. */
export function LogoMark({ className = '' }: { className?: string }) {
  return <Img3D name="tree" className={className} />;
}
