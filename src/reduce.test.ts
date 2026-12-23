import { describe, expect, it } from 'vitest';
import { applyEvent, initialState, reduceMatch } from './reduce.ts';
import type { MatchEvent, MatchSetup, RejectReason } from './types.ts';

const setup = (raceTo: number, extra: Partial<MatchSetup> = {}): MatchSetup => ({
  v: 1,
  id: 'm1',
  players: [
    { id: 'p1', name: 'Ada' },
    { id: 'p2', name: 'Bo' },
  ],
  raceTo,
  ...extra,
});

let n = 0;
const base = (by: string) => ({ v: 1 as const, id: `e${String(++n)}`, matchId: 'm1', by, at: n });
const won = (rack: number, winner: string, by = 'p1'): MatchEvent => ({
  ...base(by),
  type: 'rackWon',
  rack,
  winner,
});
const voided = (rack: number, by = 'p1'): MatchEvent => ({ ...base(by), type: 'rackVoided', rack });
const confirm = (by: string): MatchEvent => ({ ...base(by), type: 'resultConfirmed' });

const reasons = (events: MatchEvent[], s = setup(3)): RejectReason[] =>
  reduceMatch(s, events).rejected.map((r) => r.reason);

describe('race to N', () => {
  it('starts empty and in progress', () => {
    const s = initialState(setup(3));
    expect(s).toMatchObject({ score: [0, 0], status: 'inProgress', winner: null, reporter: null });
  });

  it('derives the score from the racks', () => {
    const { state } = reduceMatch(setup(5), [won(1, 'p1'), won(2, 'p2'), won(3, 'p2')]);
    expect(state.score).toEqual([1, 2]);
    expect(state.status).toBe('inProgress');
  });

  it('completes when a player reaches N, and the first to N wins', () => {
    const { state } = reduceMatch(setup(2), [won(1, 'p2'), won(2, 'p1'), won(3, 'p2')]);
    expect(state).toMatchObject({ score: [1, 2], winner: 'p2', status: 'provisional' });
  });

  it('race to 1 ends on the first rack', () => {
    const { state } = reduceMatch(setup(1), [won(1, 'p1')]);
    expect(state).toMatchObject({ winner: 'p1', status: 'provisional' });
  });
});

describe('one reporter, confirmed by the other player', () => {
  it('the first rack claims the match; the other player cannot report', () => {
    expect(reasons([won(1, 'p1', 'p1'), won(2, 'p2', 'p2')])).toEqual(['notReporter']);
  });

  it('the other player cannot void either', () => {
    expect(reasons([won(1, 'p1'), voided(1, 'p2')])).toEqual(['notReporter']);
  });

  it('the reporter may be the second player', () => {
    const { state, rejected } = reduceMatch(setup(2), [won(1, 'p1', 'p2'), won(2, 'p1', 'p2')]);
    expect(rejected).toEqual([]);
    expect(state.reporter).toBe('p2');
  });

  it('confirmation by the other player makes the result final', () => {
    const { state } = reduceMatch(setup(1), [won(1, 'p1'), confirm('p2')]);
    expect(state.status).toBe('confirmed');
    expect(state.winner).toBe('p1');
  });

  it('the reporter cannot confirm their own report', () => {
    const r = reduceMatch(setup(1), [won(1, 'p1'), confirm('p1')]);
    expect(r.rejected.map((x) => x.reason)).toEqual(['notReporter']);
    expect(r.state.status).toBe('provisional');
  });

  it('cannot confirm before the match is complete', () => {
    expect(reasons([won(1, 'p1'), confirm('p2')])).toEqual(['notComplete']);
  });

  it('a second confirmation is refused and changes nothing', () => {
    const r = reduceMatch(setup(1), [won(1, 'p1'), confirm('p2'), confirm('p2')]);
    expect(r.rejected.map((x) => x.reason)).toEqual(['alreadyConfirmed']);
    expect(r.state.status).toBe('confirmed');
  });

  it('unconfirmed stays provisional: nothing closes it', () => {
    const { state } = reduceMatch(setup(1), [won(1, 'p1')]);
    expect(state.status).toBe('provisional');
  });

  it('a stranger cannot send anything', () => {
    expect(reasons([won(1, 'p1', 'zed')])).toEqual(['notAPlayer']);
  });
});

describe('after the match is complete', () => {
  it('rejects a rack event', () => {
    expect(reasons([won(1, 'p1'), won(2, 'p1'), won(3, 'p1'), won(4, 'p1')])).toEqual([
      'matchComplete',
    ]);
  });

  it('rejects a void: a wrong last rack is for the players and the director to sort out', () => {
    expect(reasons([won(1, 'p1'), won(2, 'p1'), won(3, 'p1'), voided(3)])).toEqual([
      'matchComplete',
    ]);
  });

  it('rejects rack events once confirmed', () => {
    expect(reasons([won(1, 'p1'), confirm('p2'), won(2, 'p1')], setup(1))).toEqual([
      'matchComplete',
    ]);
  });
});

describe('racks and voids', () => {
  it('voids the latest rack, and the number can be played again', () => {
    const { state, rejected } = reduceMatch(setup(3), [
      won(1, 'p1'),
      won(2, 'p1'),
      voided(2),
      won(2, 'p2'),
    ]);
    expect(rejected).toEqual([]);
    expect(state.score).toEqual([1, 1]);
  });

  it('a void can take a completed-looking score back before the match ends', () => {
    const { state } = reduceMatch(setup(3), [won(1, 'p1'), won(2, 'p1'), voided(2)]);
    expect(state.score).toEqual([1, 0]);
    expect(state.status).toBe('inProgress');
  });

  it('refuses to void a rack that is not the latest, or does not exist', () => {
    expect(reasons([won(1, 'p1'), won(2, 'p1'), voided(1)])).toEqual(['noSuchRack']);
    expect(reasons([voided(1)])).toEqual(['noSuchRack']);
    // Nothing recorded yet: a void for rack 0 must not slip through as a silent no-op.
    expect(reasons([voided(0)])).toEqual(['noSuchRack']);
  });

  it('refuses a gap', () => {
    expect(reasons([won(1, 'p1'), won(3, 'p1')])).toEqual(['outOfOrder']);
  });

  it('refuses a winner who is not in the match', () => {
    expect(reasons([won(1, 'zed')])).toEqual(['invalidWinner']);
  });

  it('refuses a different winner for a rack that already has one', () => {
    expect(reasons([won(1, 'p1'), won(1, 'p2')])).toEqual(['rackTaken']);
  });
});

describe('idempotency', () => {
  it('the same event twice is a no-op', () => {
    const e = won(1, 'p1');
    const first = applyEvent(initialState(setup(3)), e);
    if (!first.ok) throw new Error('rejected');
    const again = applyEvent(first.state, e);
    expect(again).toEqual({ ok: true, state: first.state, applied: false });
  });

  it('the same rack and winner under a new id is a no-op', () => {
    const r = reduceMatch(setup(3), [won(1, 'p1'), won(1, 'p1')]);
    expect(r.rejected).toEqual([]);
    expect(r.state.racks).toHaveLength(1);
  });

  it('a late duplicate of a voided rack cannot come back', () => {
    const e = won(1, 'p1');
    const { state } = reduceMatch(setup(3), [e, voided(1), e]);
    expect(state.racks).toEqual([]);
  });
});

describe('other inputs', () => {
  it('rejects an event for another match', () => {
    const e = { ...won(1, 'p1'), matchId: 'other' };
    expect(reasons([e])).toEqual(['wrongMatch']);
  });

  it('the break rule is carried but no rule reads it', () => {
    const events = [won(1, 'p1'), won(2, 'p2'), won(3, 'p1'), won(4, 'p1')];
    const plain = reduceMatch(setup(3), events).state;
    for (const rule of ['alternate', 'winnerBreaks', 'loserBreaks', 'none'] as const) {
      const s = reduceMatch(setup(3, { breakRule: rule }), events).state;
      expect({ ...s, setup: plain.setup }).toEqual(plain);
      expect(s.setup.breakRule).toBe(rule);
    }
  });

  it('does not change its inputs', () => {
    const s = setup(2);
    const events = [won(1, 'p1'), won(2, 'p1')];
    const copy = JSON.parse(JSON.stringify({ s, events })) as unknown;
    reduceMatch(s, events);
    expect({ s, events }).toEqual(copy);
  });
});
