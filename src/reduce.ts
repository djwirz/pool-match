import type {
  ApplyResult,
  MatchEvent,
  MatchSetup,
  MatchState,
  Rack,
  ReduceResult,
  Rejected,
} from './types.ts';

/** Returns the state of a match before any events. */
export function initialState(setup: MatchSetup): MatchState {
  return {
    setup,
    racks: [],
    score: [0, 0],
    reporter: null,
    status: 'inProgress',
    winner: null,
    seenEventIds: [],
  };
}

function scoreOf(setup: MatchSetup, racks: readonly Rack[]): readonly [number, number] {
  const first = setup.players[0].id;
  const a = racks.filter((r) => r.winner === first).length;
  return [a, racks.length - a];
}

/** Rebuilds everything derived from the racks; the one place score and completion come from. */
function withRacks(state: MatchState, racks: readonly Rack[], eventId: string): MatchState {
  const score = scoreOf(state.setup, racks);
  const [p1, p2] = state.setup.players;
  const winner =
    score[0] >= state.setup.raceTo ? p1.id : score[1] >= state.setup.raceTo ? p2.id : null;
  return {
    ...state,
    racks,
    score,
    winner,
    status: winner === null ? 'inProgress' : 'provisional',
    seenEventIds: [...state.seenEventIds, eventId],
  };
}

const noop = (state: MatchState): ApplyResult => ({ ok: true, state, applied: false });
const reject = (reason: Extract<ApplyResult, { ok: false }>['reason']): ApplyResult => ({
  ok: false,
  reason,
});

/**
 * Applies one event. Pure: the same state and event always give the same result, and the inputs
 * are never changed. A duplicate is a no-op (`applied: false`), not an error.
 */
export function applyEvent(state: MatchState, event: MatchEvent): ApplyResult {
  if (event.matchId !== state.setup.id) return reject('wrongMatch');
  if (state.seenEventIds.includes(event.id)) return noop(state);
  const [p1, p2] = state.setup.players;
  if (event.by !== p1.id && event.by !== p2.id) return reject('notAPlayer');

  if (event.type === 'resultConfirmed') {
    if (state.status === 'confirmed') return reject('alreadyConfirmed');
    if (state.status !== 'provisional') return reject('notComplete');
    if (event.by === state.reporter) return reject('notReporter');
    return {
      ok: true,
      applied: true,
      state: { ...state, status: 'confirmed', seenEventIds: [...state.seenEventIds, event.id] },
    };
  }

  if (state.status !== 'inProgress') return reject('matchComplete');
  if (state.reporter !== null && event.by !== state.reporter) return reject('notReporter');
  const last = state.racks.length;

  if (event.type === 'rackVoided') {
    if (last === 0 || event.rack !== last) return reject('noSuchRack');
    const next = withRacks(state, state.racks.slice(0, -1), event.id);
    return { ok: true, applied: true, state: next };
  }

  if (event.winner !== p1.id && event.winner !== p2.id) return reject('invalidWinner');
  if (event.rack <= last) {
    const existing = state.racks[event.rack - 1];
    return existing?.winner === event.winner ? noop(state) : reject('rackTaken');
  }
  if (event.rack !== last + 1) return reject('outOfOrder');
  const racks = [...state.racks, { rack: event.rack, winner: event.winner, eventId: event.id }];
  const next = withRacks({ ...state, reporter: state.reporter ?? event.by }, racks, event.id);
  return { ok: true, applied: true, state: next };
}

/** Folds the events in order. Never throws; rejected events are listed and skipped. */
export function reduceMatch(setup: MatchSetup, events: readonly MatchEvent[]): ReduceResult {
  let state = initialState(setup);
  const rejected: Rejected[] = [];
  for (const event of events) {
    const result = applyEvent(state, event);
    if (result.ok) state = result.state;
    else rejected.push({ event, reason: result.reason });
  }
  return { state, rejected };
}
