/**
 * pool-match: the match contract between a pool scoreboard and a tournament app.
 *
 * Pure TypeScript with no dependencies (ADR 0002). Ids and time come in as arguments.
 */
export { BREAK_RULES, CONTRACT_VERSION } from './types.ts';
export type {
  ApplyResult,
  BreakRule,
  MatchEvent,
  MatchSetup,
  MatchState,
  MatchStatus,
  Player,
  Rack,
  RackVoided,
  RackWon,
  ReduceResult,
  Rejected,
  RejectReason,
  ResultConfirmed,
} from './types.ts';
export { applyEvent, initialState, reduceMatch } from './reduce.ts';
export { parseMatchEvent, parseMatchSetup } from './validate.ts';
export type { Parsed } from './validate.ts';
export { contractFixtures } from './fixtures.ts';
export type { ContractFixture } from './fixtures.ts';
