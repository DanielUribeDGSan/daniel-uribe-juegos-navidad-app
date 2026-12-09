import { useCallback, useEffect, useRef, useState } from 'react';
import { FaArrowRight, FaBolt, FaCheck, FaKeyboard, FaMagic, FaMicrophone, FaRobot, FaTimes } from 'react-icons/fa';
import { BOARDS, BoardRow } from '../../data/encuesta_boards';
import { useHost } from '../../teamgame/useTeamHost';
import {
  FinishedScreen, Ring, RoundEndScreen, StatusFn, Stepper, TeamBadge, TeamJoinPanel, useReportStatus,
} from '../../teamgame/HostScreens';
import { AudioPayload, EV, FeudView, PublicState, TEAM_COLORS } from '../../teamgame/protocol';
import {
  ENCUESTA, ENCUESTA_LOGIC, EncuestaState, backToLobbyEncuesta, backToPlay, buzz, canAnswer, currentBoard, decide,
  hostReveal, hostStrike, multiplierLabel, nextBoard, nextRoundEncuesta, resolveAnswer, showBuzzer, startEncuesta, startJudging,
} from '../../teamgame/encuesta';
import { AI_MODEL, generateBoards, hasAI, judgeAnswer, transcribe } from '../../teamgame/encuestaAI';
import { sfx } from '../../teamgame/sfx';
import { Img3D } from '../GameArt';

/* ---------- Lobby ---------- */

function Lobby({ s, onStart, onNewSession }: {
  s: EncuestaState;
  onStart: (st: { totalRounds: number; boardsPerRound: number; answerTime: number; useAI: boolean; theme: string }) => Promise<void>;
  onNewSession: () => void;
}) {
  const [rounds, setRounds] = useState(2);
  const [perRound, setPerRound] = useState(4);
  const [answerTime, setAnswerTime] = useState(s.answerTime || ENCUESTA.answerTime);
  const [useAI, setUseAI] = useState(false);
  const [theme, setTheme] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const total = rounds * perRound;

  const start = async () => {
    setBusy(true);
    setError('');
    try {
      await onStart({ totalRounds: rounds, boardsPerRound: perRound, answerTime, useAI: useAI && hasAI(), theme });
    } catch (e) {
      setError(`No se pudieron crear tableros con IA (${(e as Error).message}). Desactiva "Nuevos con IA" para usar el banco.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Stepper label="Rondas" value={rounds} set={setRounds} min={1} max={3} />
        <Stepper label="Tableros por ronda" value={perRound} set={setPerRound} min={1} max={6} />
        <div className="flex items-center gap-2 bg-surface-high rounded-full pl-5 pr-2 py-2">
          <span className="text-sm font-semibold text-muted">Para contestar</span>
          {[15, 20, 30].map(t => (
            <button key={t} onClick={() => setAnswerTime(t)}
              className={`px-3 py-1 rounded-full text-sm font-mono font-bold ${answerTime === t ? 'bg-accent text-white' : 'bg-surface-highest text-muted hover:text-on-surface'}`}>
              {t}s
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 bg-surface-high rounded-full pl-5 pr-2 py-2">
          <span className="text-sm font-semibold text-muted">Tableros</span>
          <button onClick={() => setUseAI(false)} className={`px-3 py-1 rounded-full text-sm font-semibold ${!useAI ? 'bg-accent text-white' : 'bg-surface-highest text-muted hover:text-on-surface'}`}>
            Del banco ({BOARDS.length})
          </button>
          <button onClick={() => setUseAI(true)} disabled={!hasAI()} className={`px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1.5 disabled:opacity-40 ${useAI ? 'bg-accent text-white' : 'bg-surface-highest text-muted hover:text-on-surface'}`}>
            <FaMagic /> Nuevos con IA
          </button>
        </div>
        {useAI && (
          <input value={theme} onChange={e => setTheme(e.target.value)} placeholder="Tema (opcional): Navidad, futbol, la oficina…"
            className="flex-1 min-w-64 bg-surface-high rounded-full px-5 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-accent placeholder:text-muted" />
        )}
        <span className={`text-xs font-semibold flex items-center gap-1.5 px-3 py-1.5 rounded-full ${hasAI() ? 'bg-ok/15 text-ok' : 'bg-bad/15 text-bad'}`}>
          <FaRobot /> {hasAI() ? `IA lista · ${AI_MODEL}` : 'Falta OPEN_IA en el .env (sin IA solo se aceptan respuestas casi exactas)'}
        </span>
      </div>

      <p className="text-sm text-muted font-semibold leading-relaxed">
        2 equipos · {rounds} {rounds === 1 ? 'ronda' : 'rondas'} de {perRound} tableros ({total} en total) · la ronda 2 vale doble{rounds > 2 ? ' y la 3 triple' : ''}.
        Al empezar cada tablero pasa uno de cada equipo y el primero que toque el botón en su celular contesta. El equipo que gane el
        mano a mano decide si juega o pasa. Contestan uno por uno manteniendo presionado el botón del celular y diciendo su respuesta;
        la IA revisa si está en el tablero. Con 3 tachas el otro equipo puede robarse los puntos.
      </p>

      {error && <p className="text-sm font-semibold text-bad">{error}</p>}

      {busy ? (
        <div className="flex flex-col items-center gap-3 py-6">
          <Img3D name="sparkles" float className="w-20 h-20" />
          <p className="font-display font-semibold text-xl">La IA está armando {total} tableros…</p>
          <p className="text-sm text-muted font-semibold">Tarda unos segundos.</p>
        </div>
      ) : (
        <TeamJoinPanel s={s} numTeams={2} onNewSession={onNewSession} onStart={start} />
      )}
    </div>
  );
}

/* ---------- Tablero ---------- */

function AnswerTile({ n, a, delay, canPick, onPick }: {
  n: number; a: FeudView['answers'][number]; delay: number; canPick: boolean; onPick: () => void;
}) {
  const open = a.text !== null;
  const c = a.team ? TEAM_COLORS[a.team] : null;
  return (
    <button
      type="button"
      disabled={open || !canPick}
      onClick={onPick}
      title={!open && canPick ? 'Destapar (el conductor la da por buena)' : undefined}
      className={`feud-tile ${open ? 'is-open' : ''} ${!open && canPick ? 'can-pick' : ''}`}
      style={{ ['--d' as string]: `${delay}s` }}
    >
      <span className="feud-face feud-front">
        <span className="feud-num">{n}</span>
      </span>
      <span className={`feud-face feud-back ${a.team ? '' : 'is-unclaimed'}`} style={c ? { boxShadow: `inset 8px 0 0 ${c.hex}` } : undefined}>
        <span className="flex-1 min-w-0 text-left">{a.text}</span>
        <span className="feud-points">{a.points}</span>
      </span>
    </button>
  );
}

function ScoreBox({ s, team, f }: { s: PublicState; team: number; f: FeudView }) {
  const t = s.teams.find(x => x.id === team);
  const c = TEAM_COLORS[team];
  const hasControl = f.control === team && f.stage !== 'reveal';
  const answering = f.turnTeam === team && f.stage !== 'decide';
  return (
    <div className={`flex-1 min-w-0 rounded-xl p-4 flex items-center gap-4 transition-all ${c.bg} ${answering ? 'ring-4 ring-gold scale-[1.02]' : hasControl ? 'ring-2 ring-white/60' : 'opacity-90'}`}>
      <div className="flex-1 min-w-0 text-white">
        <p className="font-display font-bold text-xl truncate">{t?.name}</p>
        <p className="text-xs font-semibold opacity-90 truncate">
          {answering ? `Contesta: ${f.speaker}` : hasControl ? 'Tiene el tablero' : `Al frente: ${f.reps[team] ?? ''}`}
        </p>
      </div>
      <span className="font-mono font-bold text-4xl text-white tabular-nums">{t?.score ?? 0}</span>
    </div>
  );
}

function Strikes({ count, flashKey }: { count: number; flashKey: number }) {
  if (count <= 0) return null;
  return (
    <div key={flashKey} className="strike-overlay" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <span key={i} className="strike-x"><FaTimes /></span>)}
    </div>
  );
}

function Board({ s, f, canPick, onPick }: { s: PublicState; f: FeudView; canPick: boolean; onPick: (i: number) => void }) {
  const last = f.last;
  const wrongNow = last && last.verdict !== 'correct' && last.verdict !== 'retry';
  // Tachas grandes: en el mano a mano solo una X; jugando, las que llevan
  const strikeCount = wrongNow ? (f.stage === 'faceoff' || f.stage === 'buzz' || f.stage === 'decide' ? 1 : Math.max(1, f.strikes)) : 0;
  const unclaimedOrder = f.answers.map((a, i) => (a.team === 0 && a.text !== null ? i : -1)).filter(i => i >= 0);
  const half = Math.ceil(f.answers.length / 2);
  const tiles = f.answers.map((a, i) => (
    <AnswerTile key={`${f.question}-${i}`} n={i + 1} a={a} canPick={canPick} onPick={() => onPick(i)}
      delay={f.stage === 'reveal' && a.team === 0 ? 0.4 + unclaimedOrder.indexOf(i) * 0.45 : 0} />
  ));
  return (
    <div className="feud-board relative">
      <div className="flex items-center justify-between gap-3 mb-4">
        <span className="text-sm font-semibold text-gold">{multiplierLabel(f.multiplier)} · Tablero {f.board}/{f.boardsPerRound} · Ronda {s.round}/{s.totalRounds}</span>
        <div className="flex items-center gap-2">
          {Array.from({ length: ENCUESTA.strikes }, (_, i) => (
            <span key={i} className={`w-8 h-8 rounded-md flex items-center justify-center text-lg ${i < f.strikes ? 'bg-bad text-white' : 'bg-white/10 text-white/25'}`}><FaTimes /></span>
          ))}
        </div>
      </div>
      <h2 className="font-display font-bold text-3xl text-center leading-tight mb-5 px-4">{f.question}</h2>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-3">{tiles.slice(0, half)}</div>
        <div className="flex flex-col gap-3">{tiles.slice(half)}</div>
      </div>
      {wrongNow && <Strikes count={strikeCount} flashKey={last!.key} />}
    </div>
  );
}

/* ---------- Panel del conductor ---------- */

function LastAnswer({ s, f }: { s: PublicState; f: FeudView }) {
  const l = f.last;
  if (!l) return null;
  const ok = l.verdict === 'correct';
  const label = ok ? '¡Está en el tablero!' : l.verdict === 'repeat' ? 'Esa ya salió' : l.verdict === 'timeout' ? 'Se acabó el tiempo' : l.verdict === 'retry' ? 'Repitan, por favor' : 'No está en el tablero';
  return (
    <div key={l.key} className={`rounded-lg p-4 flex flex-col gap-1 pop-in ${ok ? 'bg-ok/15' : 'bg-bad/15'}`}>
      <p className="text-xs text-muted font-semibold"><TeamBadge s={s} teamId={l.team} className="!text-xs" /> · {l.speaker}</p>
      {l.heard && <p className="font-semibold">Dijo: “{l.heard}”</p>}
      <p className={`font-display font-bold text-xl flex items-center gap-2 ${ok ? 'text-ok' : 'text-bad'}`}>{ok ? <FaCheck /> : <FaTimes />} {label}</p>
      {l.reason && <p className="text-xs text-muted font-semibold">{l.reason}</p>}
    </div>
  );
}

function TypeAnswer({ disabled, onSend }: { disabled: boolean; onSend: (text: string) => void }) {
  const [text, setText] = useState('');
  return (
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (text.trim()) { onSend(text.trim()); setText(''); } }}>
      <input value={text} onChange={e => setText(e.target.value)} disabled={disabled} placeholder="Escribir lo que dijeron…"
        className="flex-1 min-w-0 bg-surface-highest rounded-full px-4 py-2 text-sm font-semibold outline-none focus:ring-2 focus:ring-accent placeholder:text-muted disabled:opacity-40" />
      <button disabled={disabled || !text.trim()} className="btn btn-ghost !py-2 !px-3 text-sm" title="Revisar con la IA"><FaKeyboard /></button>
    </form>
  );
}

function SidePanel({ s, f, onAnswerText, update, aiError }: {
  s: EncuestaState; f: FeudView; onAnswerText: (team: number, text: string) => void;
  update: (fn: (s: EncuestaState) => EncuestaState) => void; aiError: string;
}) {
  const teamName = (id: number) => s.teams.find(t => t.id === id)?.name ?? `Equipo ${id}`;
  const answering = s.phase === 'turn' && (f.stage === 'faceoff' || f.stage === 'play' || f.stage === 'steal');
  const max = f.stage === 'steal' ? ENCUESTA.stealTime : f.stage === 'decide' ? ENCUESTA.decideTime : f.answerTime;

  return (
    <aside className="w-80 shrink-0 flex flex-col gap-4 min-h-0">
      <div className="tile bg-cat-red p-5 text-white flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold opacity-90">Puntos en juego</p>
          <p className="font-mono font-bold text-5xl tabular-nums">{f.pot}</p>
          {f.multiplier > 1 && <p className="text-sm font-semibold opacity-90">× {f.multiplier} = {f.pot * f.multiplier}</p>}
        </div>
        <Img3D name="star" float className="w-16 h-16" />
      </div>

      {s.phase === 'prep' && (
        <div className="bg-surface-high rounded-lg p-5 flex flex-col items-center gap-3 text-center">
          <p className="font-display font-bold text-2xl">¡Nuevo tablero!</p>
          <p className="text-muted font-semibold">Pasan al frente <b className={TEAM_COLORS[1].text}>{f.reps[1]}</b> y <b className={TEAM_COLORS[2].text}>{f.reps[2]}</b></p>
          <Ring value={s.countdown} max={ENCUESTA.introTime} size={96} />
          <button onClick={() => update(showBuzzer)} className="btn btn-primary">Mostrar el botón <FaArrowRight /></button>
        </div>
      )}

      {s.phase === 'turn' && f.stage === 'buzz' && (
        <div className="bg-surface-high rounded-lg p-5 flex flex-col gap-3 text-center">
          <Img3D name="bell" float className="w-16 h-16 self-center" />
          <p className="font-display font-bold text-3xl">¡Al botón!</p>
          <p className="text-muted font-semibold">El primero que toque el botón en su celular contesta.</p>
          <p className="text-xs text-muted font-semibold mt-2">Si un celular falla, el conductor marca quién ganó:</p>
          <div className="grid grid-cols-2 gap-2">
            {[1, 2].map(t => (
              <button key={t} onClick={() => update(cur => buzz(cur, t))} className={`btn !py-2 !px-3 text-sm text-white ${TEAM_COLORS[t].bg}`}>
                <FaBolt /> {f.reps[t] || teamName(t)}
              </button>
            ))}
          </div>
        </div>
      )}

      {s.phase === 'turn' && f.stage === 'decide' && (
        <div className="bg-surface-high rounded-lg p-5 flex flex-col gap-3 text-center">
          <p className="font-display font-bold text-2xl"><TeamBadge s={s} teamId={f.control} /> ganó el botón</p>
          <p className="text-muted font-semibold">¿Juegan el tablero o se lo pasan al otro equipo? Lo eligen en su celular.</p>
          <div className="self-center"><Ring value={s.countdown} max={max} size={84} /></div>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => update(cur => decide(cur, true))} className="btn btn-ok !py-2 text-sm">Juegan</button>
            <button onClick={() => update(cur => decide(cur, false))} className="btn btn-ghost !py-2 text-sm">Pasan</button>
          </div>
        </div>
      )}

      {answering && (
        <div className={`rounded-lg p-5 flex flex-col gap-3 ${f.stage === 'steal' ? 'bg-accent-deep' : 'bg-surface-high'}`}>
          {f.stage === 'steal' && <p className="font-display font-bold text-2xl text-gold">¡Oportunidad de robar!</p>}
          <div className="flex items-center gap-4">
            <Ring value={f.judging ? 0 : s.countdown} label={f.judging ? '…' : undefined} max={max} size={84} stroke={s.countdown <= 5 ? '#FF7A6B' : '#F6C453'} />
            <div className="min-w-0">
              <p className="text-xs text-muted font-semibold">{f.stage === 'faceoff' ? 'Mano a mano' : f.stage === 'steal' ? 'Se ponen de acuerdo y contesta' : 'Contesta'}</p>
              <p className="font-display font-bold text-2xl truncate">{f.speaker}</p>
              <TeamBadge s={s} teamId={f.turnTeam} className="text-sm" />
            </div>
          </div>
          {f.judging ? (
            <p className="font-semibold text-gold flex items-center gap-2 animate-pulse"><FaRobot /> La IA está revisando…</p>
          ) : (
            <p className="text-sm text-muted font-semibold flex items-center gap-2"><FaMicrophone className="text-accent-soft shrink-0" /> Mantengan presionado el botón del celular y digan su respuesta.</p>
          )}
          <TypeAnswer disabled={f.judging} onSend={text => onAnswerText(f.turnTeam, text)} />
          <button onClick={() => update(hostStrike)} disabled={f.judging} className="btn btn-danger !py-2 text-sm"><FaTimes /> Tacha</button>
          <p className="text-xs text-muted font-semibold">Si la IA se equivoca, toquen la respuesta en el tablero para destaparla.</p>
        </div>
      )}

      {s.phase === 'switch' && (
        <div className="bg-surface-high rounded-lg p-5 flex flex-col items-center gap-3 text-center">
          <Img3D name="phone" float className="w-16 h-16" />
          <p className="font-display font-bold text-2xl">Cambio de jugador</p>
          <p className="text-muted font-semibold">Pásale el celular a <b className="text-on-surface">{f.speaker}</b></p>
          <Ring value={s.countdown} max={ENCUESTA.switchTime} size={84} />
          <button onClick={() => update(backToPlay)} className="btn btn-ghost !py-2 text-sm">Continuar ya <FaArrowRight /></button>
        </div>
      )}

      {f.stage === 'reveal' && s.phase === 'feedback' && (
        <div className="bg-surface-high rounded-lg p-5 flex flex-col gap-2 text-center pop-in">
          <Img3D name="trophy" float className="w-16 h-16 self-center" />
          {f.winner ? (
            <>
              <p className="font-display font-bold text-2xl"><TeamBadge s={s} teamId={f.winner} /></p>
              <p className="font-display font-bold text-4xl text-gold">+{f.won} puntos</p>
              <p className="text-sm text-muted font-semibold">
                {f.strikes >= ENCUESTA.strikes ? (f.winner === f.control ? 'No pudieron robar' : '¡Se robaron los puntos!') : '¡Destaparon todo el tablero!'}
              </p>
            </>
          ) : <p className="font-display font-bold text-2xl">Nadie se llevó los puntos</p>}
          <p className="text-xs text-muted font-semibold mt-2">Sigue solo en {s.countdown} s</p>
          <button onClick={() => update(nextBoard)} className="btn btn-primary">
            {f.board < f.boardsPerRound ? 'Siguiente tablero' : s.round < s.totalRounds ? 'Terminar ronda' : 'Ver quién ganó'} <FaArrowRight />
          </button>
        </div>
      )}

      <LastAnswer s={s} f={f} />
      {aiError && <p className="text-xs font-semibold text-bad">{aiError}</p>}
    </aside>
  );
}

/* ---------- Pantalla principal ---------- */

export default function EncuestaDashboard({ onStatus }: { onStatus?: StatusFn }) {
  const updateRef = useRef<(fn: (s: EncuestaState) => EncuestaState) => void>(() => {});
  const [aiError, setAiError] = useState('');

  /** Una respuesta (audio del celular o texto) → transcribir → revisar con la IA → resultado. */
  const handleAnswer = useCallback(async (p: AudioPayload, checkSeq: boolean) => {
    const update = updateRef.current;
    let token = 0;
    let question = '';
    let rows: BoardRow[] = [];
    update(cur => {
      if (!canAnswer(cur, p.teamId) || (checkSeq && p.seq !== cur.seq)) return cur;
      const board = currentBoard(cur);
      if (!board) return cur;
      const n = startJudging(cur);
      token = n.seq;
      question = board.q;
      rows = board.a;
      return n;
    });
    if (!token) return;
    const finish = (idx: number, heard: string, reason: string, force?: 'retry') =>
      update(cur => (cur.seq === token ? resolveAnswer(cur, p.teamId, idx, heard, reason, force) : cur));
    try {
      const heard = p.text?.trim() || (p.data ? await transcribe(p.data, p.mime || 'audio/webm', question) : '');
      if (!heard) { finish(-1, '', 'No se escuchó nada', 'retry'); return; }
      const j = await judgeAnswer(question, rows, heard);
      setAiError('');
      finish(j.idx, heard, j.reason);
    } catch (e) {
      console.error(e);
      setAiError(`Error de la IA: ${(e as Error).message}`);
      finish(-1, p.text || '', 'No se pudo revisar, repitan', 'retry');
    }
  }, []);

  const onExtra = useCallback((event: string, payload: unknown) => {
    if (event === EV.AUDIO) handleAnswer(payload as AudioPayload, true);
  }, [handleAnswer]);

  const { state: s, update, newSession } = useHost(ENCUESTA_LOGIC, [EV.AUDIO], onExtra);
  updateRef.current = update;
  useReportStatus(s, onStatus);

  // Sonidos
  const f = s.feud;
  const lastKey = f?.last?.key ?? 0;
  useEffect(() => {
    const v = f?.last?.verdict;
    if (!v || v === 'retry') return;
    if (v === 'correct') sfx.correct(); else sfx.wrong();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastKey]);
  const buzzKey = f?.stage === 'faceoff' && f.faceoff.length === 0 ? `${s.itemCounter}-${f.buzzTeam}` : '';
  useEffect(() => { if (buzzKey) sfx.buzz(); }, [buzzKey]);
  const boardKey = s.phase === 'prep' ? s.itemCounter : 0;
  useEffect(() => { if (boardKey) sfx.fanfare(); }, [boardKey]);
  const revealKey = f?.stage === 'reveal' ? s.itemCounter : 0;
  useEffect(() => {
    if (!revealKey || !f) return;
    if (f.winner) sfx.fanfare();
    const timers = f.answers.filter(a => a.team === 0).map((_, i) => setTimeout(() => sfx.flip(), 400 + i * 450 + 600));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealKey]);

  if (s.phase === 'lobby') {
    return (
      <Lobby s={s} onNewSession={newSession} onStart={async st => {
        sfx.flip(); // desbloquea el audio con el clic
        const boards = st.useAI ? await generateBoards(st.totalRounds * st.boardsPerRound, st.theme, BOARDS.map(b => b.q)) : undefined;
        update(cur => {
          const n = startEncuesta(cur, { totalRounds: st.totalRounds, boardsPerRound: st.boardsPerRound, answerTime: st.answerTime, boards });
          return { ...n, roundCategories: Array.from({ length: n.totalRounds }, (_, i) => multiplierLabel(ENCUESTA.multipliers[Math.min(i, 2)])) };
        });
      }} />
    );
  }
  if (s.phase === 'finished') return <FinishedScreen s={s} onAgain={() => update(backToLobbyEncuesta)} onNewSession={newSession} />;
  if (s.phase === 'round_end') return <RoundEndScreen s={s} onNext={() => update(nextRoundEncuesta)} />;
  if (!f) return null;

  const canPick = s.phase === 'turn' && (f.stage === 'faceoff' || f.stage === 'play' || f.stage === 'steal');

  return (
    <div className="flex-1 flex flex-col gap-4 min-h-0">
      <div className="flex items-center gap-4">
        <ScoreBox s={s} team={1} f={f} />
        <button onClick={() => update(backToLobbyEncuesta)} className="btn btn-danger !py-2 !px-4 text-sm shrink-0">Terminar</button>
        <ScoreBox s={s} team={2} f={f} />
      </div>
      <div className="flex-1 flex gap-5 min-h-0">
        <div className="flex-1 min-w-0 flex flex-col">
          <Board s={s} f={f} canPick={canPick && !f.judging} onPick={i => update(cur => hostReveal(cur, i))} />
        </div>
        <SidePanel s={s} f={f} update={update} aiError={aiError} onAnswerText={(team, text) => handleAnswer({ teamId: team, seq: 0, text }, false)} />
      </div>
    </div>
  );
}
