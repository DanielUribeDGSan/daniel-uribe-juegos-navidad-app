import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../supabase';
import { ActionPayload, EV, HelloPayload, JoinPayload, channelName } from './protocol';
import {
  GameConfig, HostState, applyAction, initialState, joinTeam, randomSessionId, tick, toPublic,
} from './engine';

const storageKey = (cfg: GameConfig) => `tg_host_${cfg.game}`;

const load = (cfg: GameConfig): HostState => {
  try {
    const raw = localStorage.getItem(storageKey(cfg));
    if (raw) {
      const saved = JSON.parse(raw) as HostState;
      if (saved && saved.game === cfg.game && saved.sessionId && Array.isArray(saved.teams)) {
        return { ...saved, teams: saved.teams.map(t => ({ ...t, connected: false })) };
      }
    }
  } catch { /* sin almacenamiento */ }
  return initialState(cfg, randomSessionId());
};

/** Eventos extra (por ejemplo los trazos del dibujo). */
export type ExtraHandler = (event: string, payload: any) => void;

/**
 * Pantalla principal: dueña del estado del juego. Lo transmite cada segundo
 * por Supabase Realtime y recibe las acciones de los celulares.
 */
export function useTeamHost(cfg: GameConfig, extraEvents: string[] = [], onExtra?: ExtraHandler) {
  const [boot] = useState(() => load(cfg));
  const stateRef = useRef<HostState>(boot);
  const [state, setState] = useState<HostState>(boot);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const lastSeen = useRef<Record<number, number>>({});
  const onExtraRef = useRef(onExtra);
  onExtraRef.current = onExtra;

  const broadcast = useCallback((s: HostState) => {
    channelRef.current?.send({ type: 'broadcast', event: EV.STATE, payload: toPublic(s) });
  }, []);

  const commit = useCallback((next: HostState) => {
    if (next === stateRef.current) return;
    stateRef.current = next;
    setState(next);
    try { localStorage.setItem(storageKey(cfg), JSON.stringify(next)); } catch { /* ignore */ }
    broadcast(next);
  }, [broadcast, cfg]);

  const update = useCallback((fn: (s: HostState) => HostState) => commit(fn(stateRef.current)), [commit]);

  // Guardar la sesión desde el inicio: si cambias de juego y regresas, los QR siguen siendo los mismos
  useEffect(() => {
    try { localStorage.setItem(storageKey(cfg), JSON.stringify(stateRef.current)); } catch { /* ignore */ }
  }, [cfg, state.sessionId]);

  // Canal de Realtime de esta sesión
  useEffect(() => {
    const seen = (teamId: number) => { if (teamId) lastSeen.current[teamId] = Date.now(); };
    const ch = supabase.channel(channelName(cfg.game, state.sessionId), {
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
      commit(applyAction(cfg, stateRef.current, a));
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

  // Reloj: cuentas regresivas, estado de conexión y latido hacia los celulares
  useEffect(() => {
    const id = setInterval(() => {
      const cur = stateRef.current;
      const now = Date.now();
      let next = cur;
      const teams = cur.teams.map(t => ({ ...t, connected: now - (lastSeen.current[t.id] || 0) < 8000 }));
      if (teams.some((t, i) => t.connected !== cur.teams[i].connected)) next = { ...next, teams };
      next = tick(cfg, next);
      if (next !== cur) commit(next);
      else broadcast(cur);
    }, 1000);
    return () => clearInterval(id);
  }, [cfg, commit, broadcast]);

  const send = useCallback((event: string, payload: any) => {
    channelRef.current?.send({ type: 'broadcast', event, payload });
  }, []);

  /** Nueva sesión: nuevos QR, los celulares tienen que volver a escanear. */
  const newSession = useCallback(() => {
    lastSeen.current = {};
    commit(initialState(cfg, randomSessionId()));
  }, [cfg, commit]);

  return { state, update, send, newSession };
}
