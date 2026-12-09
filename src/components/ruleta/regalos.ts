// Datos de la ruleta de regalos: invitados y regalos (12 y 12).

import { MODO_PRUEBA, llave } from '../../data/modo';
import { PRUEBA_INVITADOS, PRUEBA_REGALOS } from '../../data/prueba';

const INVITADOS_REALES: string[] = [
  'Daniel Uribe',
  'Claudia Uribe',
  'Rodrigo Calderon',
  'Rodrigo Uribe',
  'Veronica Ferreyra',
  'Diego Calderon',
  'Brayan Uribe',
  'Sergio Uribe',
  'Salvador Uribe',
  'Luz Maria Morales',
  'Adilene Salas',
  'Matías',
];

export type Regalo = { id: string; name: string; img: string };

const img = (f: string) => `/assets/regalos/${f}`;

const REGALOS_REALES: Regalo[] = [
  { id: 'alcancia-1', name: 'Alcancía', img: img('alcancia.jpg') },
  { id: 'alcancia-2', name: 'Alcancía', img: img('alcancia.jpg') },
  { id: 'alexa', name: 'Alexa Auto', img: img('alexa-auto.jpg') },
  { id: 'botella', name: 'Botella para gym', img: img('botella-gym.jpg') },
  { id: 'freidora', name: 'Freidora de aire', img: img('freidora.jpg') },
  { id: 'lonchera-1', name: 'Lonchera térmica', img: img('loncheras.jpg') },
  { id: 'lonchera-2', name: 'Lonchera térmica', img: img('loncheras.jpg') },
  { id: 'moyac', name: 'Guantes, bufanda y gorro MOYAC', img: img('moyac.jpg') },
  { id: 'raganet', name: 'Picador de verduras Raganet', img: img('raganet.jpg') },
  { id: 'termo', name: 'Termo', img: img('termo.jpg') },
  { id: 'galletas-1', name: 'Galletas', img: img('galletas.jpg') },
  { id: 'galletas-2', name: 'Galletas', img: img('galletas.jpg') },
];

export const INVITADOS: string[] = MODO_PRUEBA ? PRUEBA_INVITADOS : INVITADOS_REALES;
export const REGALOS: Regalo[] = MODO_PRUEBA ? PRUEBA_REGALOS : REGALOS_REALES;

/** giftId -> nombre del ganador, en el orden en que se sortearon. */
export type Asignaciones = { giftId: string; winner: string }[];

const KEY = llave('ruleta-regalos-v1');

// Cambiar este valor borra una vez los sorteos guardados (p. ej. después de hacer pruebas).
const RESET = '2026-12-09-pruebas';
const RESET_KEY = llave('ruleta-regalos-reset');

export function loadAsignaciones(): Asignaciones {
  try {
    if (localStorage.getItem(RESET_KEY) !== RESET) {
      localStorage.removeItem(KEY);
      localStorage.setItem(RESET_KEY, RESET);
      return [];
    }
    const raw = localStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter(a => REGALOS.some(r => r.id === a.giftId) && INVITADOS.includes(a.winner)) : [];
  } catch {
    return [];
  }
}

export function saveAsignaciones(a: Asignaciones) {
  try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* sin almacenamiento */ }
}

/** Entero al azar en [0, n) usando crypto. */
export function randomIndex(n: number) {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % n;
}
