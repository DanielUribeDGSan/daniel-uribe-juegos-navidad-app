import { useNarrator } from './narrator';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../supabase';
import { llave } from '../data/modo';
import { ActionPayload, EV, GameKind, HelloPayload, JoinPayload, PublicState, channelName } from './protocol';
import {
  GameConfig, HostState, applyAction, initialState, joinTeam, migrate, randomSessionId, tick, toPublic,
} from './engine';
import { clearDraws, drawPrize, prizePending, prizeView, subscribePrizes } from './prizes';

/** Reglas de un juego para la pantalla principal (funciones puras). */
export interface HostLogic<S extends PublicState> {
  game: GameKind;
  initial: (sessionId: string) => S;
  migrate: (saved: S) => S;
  tick: (s: S) => S;
  apply: (s: S, a: ActionPayload) => S;
  toPublic: (s: S) => PublicState;
}

/** Adaptador para los juegos por turnos (preguntas, mímica, dibujo, precio). */
const engineCache = new WeakMap<GameConfig, HostLogic<HostState>>();
const engineLogic = (cfg: GameConfig): HostLogic<HostState> => {
  let l = engineCache.get(cfg);
  if (!l) {
    l = {
      game: cfg.game,
      initial: id => initialState(cfg, id),
      migrate: saved => migrate(cfg, saved),
      tick: s => tick(cfg, s),
      apply: (s, a) => applyAction(cfg, s, a),
      toPublic,
    };
    engineCache.set(cfg, l);
  }
  return l;
};

const storageKey = (game: GameKind) => llave(`tg_host_${game}`);

function load<S extends PublicState>(logic: HostLogic<S>): S {
  try {
    const raw = localStorage.getItem(storageKey(logic.game));
    if (raw) {
      const saved = JSON.parse(raw) as S;
      if (saved && saved.game === logic.game && saved.sessionId && Array.isArray(saved.teams)) {
        const m = logic.migrate(saved);
        return { ...m, teams: m.teams.map(t => ({ ...t, connected: false })) };
      }
    }
  } catch { /* sin almacenamiento */ }
  return logic.initial(randomSessionId());
}

/** Eventos extra (por ejemplo los trazos del dibujo). */
export type ExtraHandler = (event: string, payload: any) => void;

/**
 * Pantalla principal: dueña del estado del juego. Lo transmite cada segundo
 * por Supabase Realtime y recibe las acciones de los celulares.
 */
export function useHost<S extends PublicState>(logic: HostLogic<S>, extraEvents: string[] = [], onExtra?: ExtraHandler) {
  const [boot] = useState(() => load(logic));
  const stateRef = useRef<S>(boot);
  const [state, setState] = useState<S>(boot);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const lastSeen = useRef<Record<number, number>>({});
  const onExtraRef = useRef(onExtra);
  onExtraRef.current = onExtra;

  const broadcast = useCallback((s: S) => {
    channelRef.current?.send({ type: 'broadcast', event: EV.STATE, payload: { ...logic.toPublic(s), prize: prizeView(s) } });
  }, [logic]);

  const commit = useCallback((next: S) => {
    if (next === stateRef.current) return;
    stateRef.current = next;
    setState(next);
    try { localStorage.setItem(storageKey(logic.game), JSON.stringify(next)); } catch { /* ignore */ }
    broadcast(next);
  }, [broadcast, logic]);

  const update = useCallback((fn: (s: S) => S) => commit(fn(stateRef.current)), [commit]);

  // Guardar la sesión desde el inicio: si cambias de juego y regresas, los QR siguen siendo los mismos
  useEffect(() => {
    try { localStorage.setItem(storageKey(logic.game), JSON.stringify(stateRef.current)); } catch { /* ignore */ }
  }, [logic, state.sessionId]);

  // Canal de Realtime de esta sesión
  useEffect(() => {
    const seen = (teamId: number) => { if (teamId) lastSeen.current[teamId] = Date.now(); };
    const ch = supabase.channel(channelName(logic.game, state.sessionId), {
      config: { broadcast: { self: false } },
    });
    ch.on('broadcast', { event: EV.HELLO }, ({ payload }) => {
      seen((payload as HelloPayload)?.teamId);
      broadcast(stateRef.current);
    });
    ch.on('broadcast', { event: EV.JOIN }, ({ payload }) => {
      const p = payload as JoinPayload;
      seen(p?.teamId);
      commit(joinTeam(stateRef.current, p));
      broadcast(stateRef.current);
    });
    ch.on('broadcast', { event: EV.ACTION }, ({ payload }) => {
      const a = payload as ActionPayload;
      seen(a?.teamId);
      // El sorteo del premio es igual en todos los juegos (no cambia el estado del juego)
      if (a?.type === 'draw') { drawPrize(stateRef.current, a.teamId); return; }
      commit(logic.apply(stateRef.current, a));
    });
    extraEvents.forEach(ev => {
      ch.on('broadcast', { event: ev }, ({ payload }) => onExtraRef.current?.(ev, payload));
    });
    ch.subscribe(status => {
      if (status === 'SUBSCRIBED') broadcast(stateRef.current);
    });
    channelRef.current = ch;
    return () => {
      channelRef.current = null;
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.sessionId]);

  // Cuando cambian los premios (alguien sorteó), avisar a los celulares
  useEffect(() => subscribePrizes(() => broadcast(stateRef.current)), [broadcast]);

  // Partida nueva: se olvidan los sorteos de la anterior (los paquetes entregados siguen entregados)
  useEffect(() => { if (state.phase === 'lobby') clearDraws(logic.game); }, [logic, state.phase]);

  // Reloj: cuentas regresivas, estado de conexión y latido hacia los celulares
  useEffect(() => {
    const id = setInterval(() => {
      const cur = stateRef.current;
      const now = Date.now();
      let next = cur;
      const teams = cur.teams.map(t => ({ ...t, connected: now - (lastSeen.current[t.id] || 0) < 8000 }));
      if (teams.some((t, i) => t.connected !== cur.teams[i].connected)) next = { ...next, teams };
      // Mientras un ganador no sortea su premio, la subasta no pasa sola al siguiente almacén
      if (!(next.phase === 'feedback' && prizePending(next))) next = logic.tick(next);
      if (next !== cur) commit(next);
      else broadcast(cur);
    }, 1000);
    return () => clearInterval(id);
  }, [logic, commit, broadcast]);

  const send = useCallback((event: string, payload: any) => {
    channelRef.current?.send({ type: 'broadcast', event, payload });
  }, []);

  /** Nueva sesión: nuevos QR, los celulares tienen que volver a escanear. */
  const newSession = useCallback(() => {
    lastSeen.current = {};
    commit(logic.initial(randomSessionId()));
  }, [logic, commit]);

  useNarrator(state);

  return { state, update, send, newSession };
}

/** Juegos por turnos. */
export function useTeamHost(cfg: GameConfig, extraEvents: string[] = [], onExtra?: ExtraHandler) {
  return useHost(engineLogic(cfg), extraEvents, onExtra);
}
