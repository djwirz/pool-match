import type { MatchEvent, MatchSetup, MatchStatus, RejectReason } from './types.ts';

/**
 * Contract fixtures for version 1. Consumers run `reduceMatch(setup, events)` over each and
 * compare with `expected`, in their own CI, so a change to a rule shows up where it is used.
 * Synthetic names and ids only.
 */
export interface ContractFixture {
  readonly name: string;
  readonly setup: MatchSetup;
  readonly events: readonly MatchEvent[];
  readonly expected: {
    readonly status: MatchStatus;
    readonly score: readonly [number, number];
    readonly winner: string | null;
    readonly reporter: string | null;
    readonly rejected: readonly RejectReason[];
  };
}

const setup = (raceTo: number): MatchSetup => ({
  v: 1,
  id: 'm1',
  players: [
    { id: 'p1', name: 'Ada' },
    { id: 'p2', name: 'Bo' },
  ],
  raceTo,
});

const won = (n: number, rack: number, winner: string, by = 'p1'): MatchEvent => ({
  v: 1,
  type: 'rackWon',
  id: `e${String(n)}`,
  matchId: 'm1',
  by,
  at: 1000 * n,
  rack,
  winner,
});

const voided = (n: number, rack: number): MatchEvent => ({
  v: 1,
  type: 'rackVoided',
  id: `e${String(n)}`,
  matchId: 'm1',
  by: 'p1',
  at: 1000 * n,
  rack,
});

const confirm = (n: number, by: string): MatchEvent => ({
  v: 1,
  type: 'resultConfirmed',
  id: `e${String(n)}`,
  matchId: 'm1',
  by,
  at: 1000 * n,
});

/** The contract fixtures for consumers to run in their own CI. */
export const contractFixtures: readonly ContractFixture[] = [
  {
    name: 'a match in progress',
    setup: setup(3),
    events: [won(1, 1, 'p1'), won(2, 2, 'p2'), won(3, 3, 'p1')],
    expected: { status: 'inProgress', score: [2, 1], winner: null, reporter: 'p1', rejected: [] },
  },
  {
    name: 'race to 3 reached: provisional until the other player confirms',
    setup: setup(3),
    events: [won(1, 1, 'p1'), won(2, 2, 'p2'), won(3, 3, 'p1'), won(4, 4, 'p1')],
    expected: { status: 'provisional', score: [3, 1], winner: 'p1', reporter: 'p1', rejected: [] },
  },
  {
    name: 'the other player confirms and the result is final',
    setup: setup(2),
    events: [won(1, 1, 'p2'), won(2, 2, 'p2'), confirm(3, 'p2')],
    expected: { status: 'confirmed', score: [0, 2], winner: 'p2', reporter: 'p1', rejected: [] },
  },
  {
    name: 'a confirmation from the reporter is refused',
    setup: setup(1),
    events: [won(1, 1, 'p1'), confirm(2, 'p1'), confirm(3, 'p2')],
    expected: {
      status: 'confirmed',
      score: [1, 0],
      winner: 'p1',
      reporter: 'p1',
      rejected: ['notReporter'],
    },
  },
  {
    name: 'a duplicate event, a wrong reporter and a rack after the end',
    setup: setup(1),
    events: [won(1, 1, 'p1'), won(1, 1, 'p1'), won(2, 2, 'p1')],
    expected: {
      status: 'provisional',
      score: [1, 0],
      winner: 'p1',
      reporter: 'p1',
      rejected: ['matchComplete'],
    },
  },
  {
    name: 'a voided rack is undone, the other player cannot report',
    setup: setup(3),
    events: [
      won(1, 1, 'p1'),
      won(2, 2, 'p2'),
      { v: 1, type: 'rackVoided', id: 'e3', matchId: 'm1', by: 'p1', at: 3000, rack: 2 },
      won(4, 2, 'p1'),
      won(5, 3, 'p2', 'p2'),
    ],
    expected: {
      status: 'inProgress',
      score: [2, 0],
      winner: null,
      reporter: 'p1',
      rejected: ['notReporter'],
    },
  },
  {
    name: 'an event for another match is refused',
    setup: setup(3),
    events: [{ ...won(1, 1, 'p1'), matchId: 'm2' }],
    expected: {
      status: 'inProgress',
      score: [0, 0],
      winner: null,
      reporter: null,
      rejected: ['wrongMatch'],
    },
  },
  {
    name: 'an event from someone who is not playing is refused',
    setup: setup(3),
    events: [won(1, 1, 'p1', 'p3')],
    expected: {
      status: 'inProgress',
      score: [0, 0],
      winner: null,
      reporter: null,
      rejected: ['notAPlayer'],
    },
  },
  {
    name: 'a winner who is not playing is refused',
    setup: setup(3),
    events: [won(1, 1, 'p3')],
    expected: {
      status: 'inProgress',
      score: [0, 0],
      winner: null,
      reporter: null,
      rejected: ['invalidWinner'],
    },
  },
  {
    name: 'a rack that skips ahead is refused',
    setup: setup(3),
    events: [won(1, 1, 'p1'), won(2, 3, 'p1')],
    expected: {
      status: 'inProgress',
      score: [1, 0],
      winner: null,
      reporter: 'p1',
      rejected: ['outOfOrder'],
    },
  },
  {
    name: 'a different winner for a recorded rack is refused',
    setup: setup(3),
    events: [won(1, 1, 'p1'), won(2, 1, 'p2')],
    expected: {
      status: 'inProgress',
      score: [1, 0],
      winner: null,
      reporter: 'p1',
      rejected: ['rackTaken'],
    },
  },
  {
    name: 'only the latest rack can be voided',
    setup: setup(3),
    events: [won(1, 1, 'p1'), won(2, 2, 'p2'), voided(3, 1)],
    expected: {
      status: 'inProgress',
      score: [1, 1],
      winner: null,
      reporter: 'p1',
      rejected: ['noSuchRack'],
    },
  },
  {
    name: 'a confirmation before the race is won is refused',
    setup: setup(3),
    events: [won(1, 1, 'p1'), confirm(2, 'p2')],
    expected: {
      status: 'inProgress',
      score: [1, 0],
      winner: null,
      reporter: 'p1',
      rejected: ['notComplete'],
    },
  },
  {
    name: 'a second confirmation is refused',
    setup: setup(1),
    events: [won(1, 1, 'p1'), confirm(2, 'p2'), confirm(3, 'p2')],
    expected: {
      status: 'confirmed',
      score: [1, 0],
      winner: 'p1',
      reporter: 'p1',
      rejected: ['alreadyConfirmed'],
    },
  },
];
