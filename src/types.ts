/** The `v` that every payload crossing a repository boundary carries (ADR 0002). */
export const CONTRACT_VERSION = 1 as const;

/** The break order named for a match, carried as information only. */
export type BreakRule = 'alternate' | 'winnerBreaks' | 'loserBreaks' | 'none';

/** Every `BreakRule` value. */
export const BREAK_RULES: readonly BreakRule[] = [
  'alternate',
  'winnerBreaks',
  'loserBreaks',
  'none',
];

/** One of the two players in a match: an id and a name. */
export interface Player {
  readonly id: string;
  readonly name: string;
}

/**
 * Two players and a race length: the first to `raceTo` racks wins. `breakRule` is information
 * only (ADR 0004): it is carried and shown, and no rule here reads it.
 */
export interface MatchSetup {
  readonly v: typeof CONTRACT_VERSION;
  readonly id: string;
  readonly players: readonly [Player, Player];
  readonly raceTo: number;
  readonly breakRule?: BreakRule;
}

interface EventBase {
  readonly v: typeof CONTRACT_VERSION;
  /** Made by the client; sending the same event twice changes nothing. */
  readonly id: string;
  readonly matchId: string;
  /** The id of the player who sent it. */
  readonly by: string;
  /** Milliseconds, passed in by the caller; carried for the record, never read by a rule. */
  readonly at: number;
}

/** An event saying who won a rack. */
export interface RackWon extends EventBase {
  readonly type: 'rackWon';
  /** 1-based. */
  readonly rack: number;
  readonly winner: string;
}

/** Undoes the latest rack while the match is still being played. */
export interface RackVoided extends EventBase {
  readonly type: 'rackVoided';
  readonly rack: number;
}

/** The player who did not report the match agrees with the result. */
export interface ResultConfirmed extends EventBase {
  readonly type: 'resultConfirmed';
}

/** Any event that can be sent about a match. */
export type MatchEvent = RackWon | RackVoided | ResultConfirmed;

/** A recorded rack: its number, its winner and the id of the event that recorded it. */
export interface Rack {
  readonly rack: number;
  readonly winner: string;
  readonly eventId: string;
}

/** Whether a match is still being played, has a provisional result or has a confirmed one. */
export type MatchStatus = 'inProgress' | 'provisional' | 'confirmed';

/** Derived from the setup and the events; plain data, safe to JSON round-trip. */
export interface MatchState {
  readonly setup: MatchSetup;
  readonly racks: readonly Rack[];
  /** In the order of `setup.players`. */
  readonly score: readonly [number, number];
  /** The player who sent the first accepted rack; only they report. Null until then. */
  readonly reporter: string | null;
  readonly status: MatchStatus;
  /** Set once a player has reached `raceTo` (provisional or confirmed). */
  readonly winner: string | null;
  /** Every accepted event id, so a late duplicate of a voided rack cannot come back. */
  readonly seenEventIds: readonly string[];
}

/** Why an event was rejected. */
export type RejectReason =
  | 'wrongMatch'
  | 'notAPlayer'
  | 'notReporter'
  | 'matchComplete'
  | 'outOfOrder'
  | 'rackTaken'
  | 'noSuchRack'
  | 'notComplete'
  | 'alreadyConfirmed'
  | 'invalidWinner';

/** The result of applying one event: the state and whether it changed, or why the event was rejected. */
export type ApplyResult =
  | { readonly ok: true; readonly state: MatchState; readonly applied: boolean }
  | { readonly ok: false; readonly reason: RejectReason };

/** A rejected event together with the reason. */
export interface Rejected {
  readonly event: MatchEvent;
  readonly reason: RejectReason;
}

/** The state after a list of events, plus the events that were rejected. */
export interface ReduceResult {
  readonly state: MatchState;
  readonly rejected: readonly Rejected[];
}
