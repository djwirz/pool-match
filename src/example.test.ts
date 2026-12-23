import { describe, expect, it } from 'vitest';
import { reduceMatch } from './index.ts';
import type { MatchEvent, MatchSetup } from './index.ts';

// This is the worked example in README.md, run for real. If the README's code or its printed
// output changes, change both together; the expected values below are what the README prints.
describe('the README example', () => {
  const setup: MatchSetup = {
    v: 1,
    id: 'm1',
    raceTo: 3,
    players: [
      { id: 'aj', name: 'AJ' },
      { id: 'bk', name: 'BK' },
    ],
  };

  const rack = (n: number, winner: string, by = 'aj'): MatchEvent => ({
    v: 1,
    type: 'rackWon',
    id: `r${String(n)}`,
    matchId: 'm1',
    by,
    at: n * 1000,
    rack: n,
    winner,
  });

  const events = [rack(1, 'aj'), rack(2, 'bk'), rack(3, 'aj'), rack(4, 'aj')];

  it('a race to 3 ends 3 to 1, provisional until the other player confirms', () => {
    const { state } = reduceMatch(setup, events);
    expect([state.score, state.status, state.winner]).toEqual([[3, 1], 'provisional', 'aj']);
  });

  it('the other player confirms', () => {
    const confirm: MatchEvent = {
      v: 1,
      type: 'resultConfirmed',
      id: 'c1',
      matchId: 'm1',
      by: 'bk',
      at: 9000,
    };
    expect(reduceMatch(setup, [...events, confirm]).state.status).toBe('confirmed');
  });

  it("the other player can't report racks", () => {
    const { rejected } = reduceMatch(setup, [rack(1, 'aj'), rack(2, 'bk', 'bk')]);
    expect(rejected.map((r) => r.reason)).toEqual(['notReporter']);
  });
});
