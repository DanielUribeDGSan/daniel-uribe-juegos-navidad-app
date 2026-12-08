// Ilustraciones 3D navideñas (Microsoft Fluent 3D, licencia MIT) guardadas en public/assets/3d.
import type { CSSProperties, ReactElement } from 'react';

export type GameTab = 'PREGUNTAS' | 'MIMICA' | 'DIBUJO' | 'RULETA';

export type Img3DName =
  | 'bell' | 'candle' | 'cookie' | 'crayon' | 'deer' | 'gift' | 'masks' | 'palette' | 'phone' | 'popper' | 'question'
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
    about: 'Cada integrante contesta una pregunta desde el celular del equipo. Al terminar, tienen 10 segundos para pasarle el celular al siguiente. Ganan más puntos si contestan rápido.',
  },
  MIMICA: {
    name: 'Mímica',
    tile: 'bg-cat-purple',
    subtitle: 'Actúa sin hablar',
    img: 'masks',
    extra: 'santa',
    about: 'Uno actúa la palabra que ve en el celular y su equipo adivina. El equipo anterior valida desde su celular. Después de cada acierto hay 5 segundos para cambiar de persona. Gana el equipo más rápido.',
  },
  DIBUJO: {
    name: 'Dibujo',
    tile: 'bg-cat-blue',
    subtitle: 'Dibuja en el celular',
    img: 'palette',
    extra: 'crayon',
    about: 'Uno dibuja en el celular y el dibujo sale en esta pantalla. Su equipo grita respuestas y el equipo anterior valida cuando lo adivinan. Hay 5 segundos para cambiar de persona. Gana el equipo más rápido.',
  },
  RULETA: {
    name: 'Ruleta',
    tile: 'bg-cat-amber',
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
export const RuletaArt = art('slot');

export const GAME_ART: Record<GameTab, (p: { className?: string }) => ReactElement> = {
  PREGUNTAS: PreguntasArt,
  MIMICA: MimicaArt,
  DIBUJO: DibujoArt,
  RULETA: RuletaArt,
};

/** Logo: árbol de Navidad 3D. */
export function LogoMark({ className = '' }: { className?: string }) {
  return <Img3D name="tree" className={className} />;
}
