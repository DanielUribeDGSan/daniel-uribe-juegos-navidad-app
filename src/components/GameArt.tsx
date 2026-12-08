// Ilustraciones planas de cada juego (estilo de las tarjetas de categoría).
import type { ReactElement } from 'react';

export type GameTab = 'PREGUNTAS' | 'MIMICA' | 'DIBUJO' | 'RULETA';

export const GAME_META: Record<GameTab, { name: string; tile: string; about: string; subtitle: string }> = {
  PREGUNTAS: {
    name: 'Preguntas',
    tile: 'bg-cat-red',
    subtitle: 'Trivia por turnos',
    about: 'Cada integrante contesta una pregunta desde el celular del equipo. Al terminar, tienen 10 segundos para pasarle el celular al siguiente. Ganan más puntos si contestan rápido.',
  },
  MIMICA: {
    name: 'Mímica',
    tile: 'bg-cat-purple',
    subtitle: 'Actúa sin hablar',
    about: 'Uno actúa la palabra que ve en el celular y su equipo adivina. El equipo anterior valida desde su celular. Después de cada acierto hay 5 segundos para cambiar de persona. Gana el equipo más rápido.',
  },
  DIBUJO: {
    name: 'Dibujo',
    tile: 'bg-cat-blue',
    subtitle: 'Dibuja en el celular',
    about: 'Uno dibuja en el celular y el dibujo sale en esta pantalla. Su equipo grita respuestas y el equipo anterior valida cuando lo adivinan. Hay 5 segundos para cambiar de persona. Gana el equipo más rápido.',
  },
  RULETA: {
    name: 'Ruleta',
    tile: 'bg-cat-amber',
    subtitle: 'Tragamonedas',
    about: 'Tragamonedas para jugar entre rondas.',
  },
};

export function PreguntasArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
      <path d="M22 18h66a14 14 0 0 1 14 14v38a14 14 0 0 1-14 14H54L32 102V84h-10A14 14 0 0 1 8 70V32a14 14 0 0 1 14-14Z" fill="#F8FAFC" />
      <path d="M88 18a14 14 0 0 1 14 14v38a14 14 0 0 1-14 14H54l-6 6V84h40a6 6 0 0 0 6-6V32a14 14 0 0 0-6-14Z" fill="#CBD5E1" />
      <path d="M44 42c0-8 7-13 15-13s15 5 15 13c0 10-12 10-12 19" stroke="#E84A27" strokeWidth="8" strokeLinecap="round" />
      <circle cx="62" cy="73" r="5" fill="#E84A27" />
      <path d="M104 6l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z" fill="#FBBF24" />
    </svg>
  );
}

export function MimicaArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
      <g transform="rotate(-12 60 60)">
        <path d="M22 22c24-8 52-8 76 0 2 30-6 64-38 76C28 86 20 52 22 22Z" fill="#F8FAFC" />
        <path d="M98 22c2 30-6 64-38 76V18c14 0 26 1 38 4Z" fill="#E2E8F0" />
        <path d="M36 46c5-5 13-5 18 0M66 46c5-5 13-5 18 0" stroke="#1E2052" strokeWidth="6" strokeLinecap="round" />
        <path d="M44 68c8 8 24 8 32 0" stroke="#6D28D9" strokeWidth="6" strokeLinecap="round" />
        <circle cx="38" cy="58" r="5" fill="#F9A8D4" /><circle cx="82" cy="58" r="5" fill="#F9A8D4" />
      </g>
      <path d="M100 92l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z" fill="#FBBF24" />
    </svg>
  );
}

export function DibujoArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
      <path d="M86 10l24 24-62 62-24-24 62-62Z" fill="#FBBF24" />
      <path d="M110 34L48 96l-8-8 62-62 8 8Z" fill="#D97706" />
      <path d="M86 10l24 24 6-6a8 8 0 0 0 0-12l-12-12a8 8 0 0 0-12 0l-6 6Z" fill="#F9A8D4" />
      <path d="M80 16l24 24" stroke="#94A3B8" strokeWidth="6" />
      <path d="M24 72l24 24-30 8 6-32Z" fill="#FDE68A" />
      <path d="M18 104l4-14 10 10-14 4Z" fill="#1E2052" />
      <path d="M10 22c10-10 24 6 34-4" stroke="#F8FAFC" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export function RuletaArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
      <rect x="14" y="40" width="52" height="52" rx="12" transform="rotate(-14 40 66)" fill="#F8FAFC" />
      <g fill="#1E2052" transform="rotate(-14 40 66)">
        <circle cx="28" cy="54" r="5" /><circle cx="40" cy="66" r="5" /><circle cx="52" cy="78" r="5" />
      </g>
      <rect x="58" y="22" width="48" height="48" rx="11" transform="rotate(12 82 46)" fill="#FEF3C7" />
      <g fill="#D97706" transform="rotate(12 82 46)">
        <circle cx="71" cy="35" r="4.5" /><circle cx="93" cy="35" r="4.5" /><circle cx="71" cy="57" r="4.5" /><circle cx="93" cy="57" r="4.5" />
      </g>
    </svg>
  );
}

export const GAME_ART: Record<GameTab, (p: { className?: string }) => ReactElement> = {
  PREGUNTAS: PreguntasArt,
  MIMICA: MimicaArt,
  DIBUJO: DibujoArt,
  RULETA: RuletaArt,
};

/** Logo: un regalo en morado, como el logo de la referencia. */
export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <rect x="6" y="16" width="28" height="20" rx="4" fill="#B94BFF" />
      <rect x="4" y="11" width="32" height="8" rx="3" fill="#E4B5FF" />
      <rect x="18" y="11" width="4" height="25" fill="#653087" />
      <path d="M20 11c-3-6-10-7-10-2 0 3 6 3 10 2Zm0 0c3-6 10-7 10-2 0 3-6 3-10 2Z" fill="#FCBB4C" />
    </svg>
  );
}
