// Ilustraciones 3D navideñas (Microsoft Fluent 3D, licencia MIT) guardadas en public/assets/3d.
import type { CSSProperties, ReactElement } from 'react';

export type GameTab = 'PREGUNTAS' | 'MIMICA' | 'DIBUJO' | 'PRECIO' | 'SUBASTA' | 'ENCUESTA' | 'FOTO' | 'RULETA';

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
    subtitle: 'Trivia todos a la vez',
    img: 'question',
    extra: 'gift',
    about: 'Todos los equipos contestan la misma pregunta al mismo tiempo, cada uno en su celular. Cada integrante contesta 5 seguidas y le pasa el celular al siguiente. 4 rondas, cada una de un tema distinto. Gana la ronda el equipo con más respuestas correctas; si empatan, el que contestó más rápido.',
  },
  MIMICA: {
    name: 'Mímica',
    tile: 'bg-cat-purple',
    subtitle: 'Actúa sin hablar',
    img: 'masks',
    extra: 'santa',
    about: 'Cada integrante actúa 5 palabras seguidas que ve en el celular y su equipo adivina; el equipo anterior valida desde su celular. Luego hay 5 segundos para pasar el celular. 4 rondas con temas distintos. Pasar una palabra suma 20 s. Gana la ronda el equipo que adivine más; si empatan, el que tarde menos.',
  },
  DIBUJO: {
    name: 'Dibujo',
    tile: 'bg-cat-blue',
    subtitle: 'Dibuja en el celular',
    img: 'palette',
    extra: 'crayon',
    about: 'Cada integrante dibuja 5 cosas seguidas en el celular y el dibujo sale en esta pantalla. Su equipo grita respuestas y el equipo anterior valida. Luego hay 5 segundos para pasar el celular. 4 rondas con temas distintos. Pasar un dibujo suma 20 s. Gana la ronda el equipo que adivine más; si empatan, el que tarde menos.',
  },
  PRECIO: {
    name: 'Atínale al precio',
    tile: 'bg-cat-amber',
    subtitle: 'Precios en México',
    img: 'moneybag',
    extra: 'cart',
    about: 'Sale la foto de un producto o servicio y todos los equipos escriben al mismo tiempo en su celular cuánto creen que cuesta en pesos. Si quedan a 5% o menos ganan 1000 puntos; mientras más lejos, menos puntos. Cada integrante adivina 5 y le pasa el celular al siguiente. 4 rondas. Gana la ronda quien quede más cerca; si empatan, el que contestó más rápido.',
  },
  SUBASTA: {
    name: 'Subasta de almacenes',
    tile: 'bg-cat-cocoa',
    subtitle: '¿Tesoro o basura?',
    img: 'package',
    extra: 'key',
    about: 'Cada ronda tiene tantos almacenes como equipos. En cada almacén se ven algunas cosas y el resto viene en cajas cerradas. Los equipos pujan desde su celular con su dinero (lo que gasten ya no regresa) y cada equipo solo puede comprar un almacén por ronda. Gana la ronda quien compró el almacén que le dejó más dinero; quien no compró, no gana. Gana el juego quien termine con más dinero.',
  },
  ENCUESTA: {
    name: 'La Encuesta',
    tile: 'bg-cat-red',
    subtitle: 'Le preguntamos a 100 personas',
    img: 'bell',
    extra: 'star',
    about: 'Dos equipos adivinan las 7 respuestas más populares de una encuesta. Uno de cada equipo pasa al frente y el primero que toca el botón en su celular se queda con el tablero. Ese equipo escribe sus respuestas en el celular (30 s cada uno) y la IA revisa si están en el tablero. Con 3 tachas el otro equipo tiene una oportunidad de robar; si falla, los puntos son del equipo del botón. 2 rondas de 5 tableros (la segunda vale doble): gana la ronda quien gane más tableros.',
  },
  FOTO: {
    name: 'Foto navideña',
    tile: 'bg-cat-blue',
    subtitle: 'La IA elige la mejor',
    img: 'sparkles',
    extra: 'trophy',
    about: 'Una sola ronda y cada quien juega solo. Todos escanean el QR, escriben su nombre y toman una foto con la cámara del celular (no se puede subir de la galería). Las fotos salen en esta pantalla y la IA elige el 1.º, 2.º y 3.º lugar por lo bonita que es la foto, sin importar la calidad de la cámara.',
  },
  RULETA: {
    name: 'Ruleta de regalos',
    tile: 'bg-cat-pine',
    subtitle: 'Intercambio al azar',
    img: 'gift',
    extra: 'tree',
    about: 'Elige el regalo que se va a sortear y gira la esfera: sale un papelito con el nombre del ganador. Quien ya ganó sale de la esfera, así que cada invitado se lleva un solo regalo.',
  },
};

const art = (name: Img3DName) => ({ className = '' }: { className?: string }) => <Img3D name={name} className={className} />;

export const PreguntasArt = art('question');
export const MimicaArt = art('masks');
export const DibujoArt = art('palette');
export const PrecioArt = art('moneybag');
export const SubastaArt = art('package');
export const EncuestaArt = art('bell');
export const FotoArt = art('sparkles');
export const RuletaArt = art('gift');

export const GAME_ART: Record<GameTab, (p: { className?: string }) => ReactElement> = {
  PREGUNTAS: PreguntasArt,
  MIMICA: MimicaArt,
  DIBUJO: DibujoArt,
  PRECIO: PrecioArt,
  SUBASTA: SubastaArt,
  ENCUESTA: EncuestaArt,
  FOTO: FotoArt,
  RULETA: RuletaArt,
};

/** Logo: árbol de Navidad 3D. */
export function LogoMark({ className = '' }: { className?: string }) {
  return <Img3D name="tree" className={className} />;
}
