import { describe, expect, it } from 'vitest';
import { CONTRACT_VERSION, contractFixtures, reduceMatch } from './index.ts';
import type { RejectReason } from './index.ts';

// A Record over the union: a new `RejectReason` missing here fails `pnpm typecheck`.
const everyReason: Record<RejectReason, true> = {
  wrongMatch: true,
  notAPlayer: true,
  notReporter: true,
  matchComplete: true,
  outOfOrder: true,
  rackTaken: true,
  noSuchRack: true,
  notComplete: true,
  alreadyConfirmed: true,
  invalidWinner: true,
};

describe('package entry point', () => {
  it('names the contract version', () => {
    expect(CONTRACT_VERSION).toBe(1);
  });

  it.each(contractFixtures.map((f) => [f.name, f] as const))('fixture: %s', (_name, f) => {
    const { state, rejected } = reduceMatch(f.setup, f.events);
    expect({
      status: state.status,
      score: state.score,
      winner: state.winner,
      reporter: state.reporter,
      rejected: rejected.map((r) => r.reason),
    }).toEqual(f.expected);
  });

  it('has a fixture for every reason an event can be refused', () => {
    const covered = new Set<string>(contractFixtures.flatMap((f) => f.expected.rejected));
    expect(Object.keys(everyReason).filter((reason) => !covered.has(reason))).toEqual([]);
  });
});
