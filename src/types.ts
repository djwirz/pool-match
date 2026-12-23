/** The `v` that every payload crossing a repository boundary carries (ADR 0002). */
export const CONTRACT_VERSION = 1 as const;

export type BreakRule = 'alternate' | 'winnerBreaks' | 'loserBreaks' | 'none';

export const BREAK_RULES: readonly BreakRule[] = [
  'alternate',
  'winnerBreaks',
  'loserBreaks',
  'none',
];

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

export type MatchEvent = RackWon | RackVoided | ResultConfirmed;

export interface Rack {
  readonly rack: number;
  readonly winner: string;
  readonly eventId: string;
}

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

export type ApplyResult =
  | { readonly ok: true; readonly state: MatchState; readonly applied: boolean }
  | { readonly ok: false; readonly reason: RejectReason };

export interface Rejected {
  readonly event: MatchEvent;
  readonly reason: RejectReason;
}

export interface ReduceResult {
  readonly state: MatchState;
  readonly rejected: readonly Rejected[];
}
