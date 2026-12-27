import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { applyEvent, initialState, reduceMatch } from './reduce.ts';
import type { MatchEvent, MatchSetup } from './types.ts';
import { parseMatchEvent, parseMatchSetup, type Parsed } from './validate.ts';

const ids = ['p1', 'p2', 'zed'] as const;

const setupArb: fc.Arbitrary<MatchSetup> = fc.record(
  {
    v: fc.constant(1 as const),
    id: fc.constant('m1'),
    players: fc.constant([
      { id: 'p1', name: 'Ada' },
      { id: 'p2', name: 'Bo' },
    ] as const),
    raceTo: fc.integer({ min: 1, max: 9 }),
    breakRule: fc.constantFrom('alternate', 'winnerBreaks', 'loserBreaks', 'none' as const),
  },
  { requiredKeys: ['v', 'id', 'players', 'raceTo'] },
);

/** Any event, including ones no reporter would send: gaps, strangers, wrong racks. */
const eventArb: fc.Arbitrary<MatchEvent> = fc
  .record({
    n: fc.integer({ min: 0, max: 40 }),
    by: fc.constantFrom(...ids),
    winner: fc.constantFrom(...ids),
    rack: fc.integer({ min: -1, max: 12 }),
    at: fc.nat(),
    kind: fc.constantFrom('rackWon', 'rackVoided', 'resultConfirmed'),
    matchId: fc.constantFrom('m1', 'm1', 'm1', 'other'),
  })
  .map(({ n, kind, winner, rack, ...rest }): MatchEvent => {
    const base = { v: 1 as const, id: `e${String(n)}`, ...rest };
    if (kind === 'rackWon') return { ...base, type: kind, rack, winner };
    if (kind === 'rackVoided') return { ...base, type: kind, rack };
    return { ...base, type: kind };
  });

/** A sensible reporter: plays racks, sometimes undoes one, and the other player may confirm. */
const sensibleArb = fc.array(
  fc.oneof(
    { weight: 6, arbitrary: fc.constantFrom('p1', 'p2').map((w) => ({ do: 'win' as const, w })) },
    { weight: 1, arbitrary: fc.constant({ do: 'void' as const, w: 'p1' }) },
    { weight: 1, arbitrary: fc.constant({ do: 'confirm' as const, w: 'p1' }) },
  ),
  { maxLength: 30 },
);

function build(
  steps: readonly { do: 'win' | 'void' | 'confirm'; w: string }[],
  setup: MatchSetup,
): MatchEvent[] {
  const events: MatchEvent[] = [];
  let state = initialState(setup);
  steps.forEach((step, i) => {
    const base = { v: 1 as const, id: `e${String(i)}`, matchId: 'm1', at: i };
    const reporter = state.reporter ?? 'p1';
    const other = reporter === 'p1' ? 'p2' : 'p1';
    const event: MatchEvent =
      step.do === 'win'
        ? { ...base, type: 'rackWon', by: reporter, rack: state.racks.length + 1, winner: step.w }
        : step.do === 'void'
          ? { ...base, type: 'rackVoided', by: reporter, rack: state.racks.length }
          : { ...base, type: 'resultConfirmed', by: other };
    events.push(event);
    const r = applyEvent(state, event);
    if (r.ok) state = r.state;
  });
  return events;
}

// Untrusted input for the two parsers.

/** Values near the edges of what the parsers accept, mixed with any JSON value. */
const fieldArb: fc.Arbitrary<unknown> = fc.oneof(
  fc.jsonValue(),
  fc.constantFrom<unknown[]>(
    undefined,
    0,
    1,
    -1,
    1.5,
    Number.MAX_SAFE_INTEGER + 1,
    '',
    ' ',
    'p1',
    'p2',
    'x'.repeat(100),
    'x'.repeat(101),
    'rackWon',
    'rackVoided',
    'resultConfirmed',
    'none',
  ),
);

const validEventArb = eventArb.filter((e) => !('rack' in e) || e.rack >= 1);

type Path = readonly (string | number)[];

/** A copy of `value` with the field at `path` set to `to`; an object field set to undefined is removed. */
function damage(value: unknown, [key, ...rest]: Path, to: unknown): unknown {
  if (key === undefined) return to;
  if (Array.isArray(value)) {
    return (value as unknown[]).map((item, i) => (i === key ? damage(item, rest, to) : item));
  }
  const o = value as Readonly<Record<string, unknown>>;
  const next = damage(o[key], rest, to);
  const others = Object.entries(o).filter(([k]) => k !== key);
  return Object.fromEntries(next === undefined ? others : [...others, [key, next]]);
}

const damagedSetupArb: fc.Arbitrary<unknown> = fc
  .tuple(
    setupArb,
    fc.constantFrom<Path[]>(
      ['v'],
      ['id'],
      ['players'],
      ['players', 0],
      ['players', 1],
      ['players', 0, 'id'],
      ['players', 0, 'name'],
      ['players', 1, 'id'],
      ['players', 1, 'name'],
      ['raceTo'],
      ['breakRule'],
    ),
    fieldArb,
  )
  .map(([setup, path, to]) => damage(setup, path, to));

const damagedEventArb: fc.Arbitrary<unknown> = fc
  .tuple(
    validEventArb,
    fc.constantFrom('v', 'id', 'matchId', 'by', 'at', 'type', 'rack', 'winner'),
    fieldArb,
  )
  .map(([event, key, to]) => damage(event, [key], to));

/** Any JSON value, a damaged setup, or the right field names holding any values. */
const setupInputArb: fc.Arbitrary<unknown> = fc.oneof(
  fc.jsonValue(),
  damagedSetupArb,
  fc.record(
    {
      v: fc.constant(1),
      id: fieldArb,
      players: fc.oneof(
        fieldArb,
        fc.array(
          fc.oneof(fieldArb, fc.record({ id: fieldArb, name: fieldArb }, { requiredKeys: [] })),
          { maxLength: 3 },
        ),
      ),
      raceTo: fieldArb,
      breakRule: fieldArb,
    },
    { requiredKeys: ['v'] },
  ),
);

/** Any JSON value, a damaged event, or the right field names holding any values. */
const eventInputArb: fc.Arbitrary<unknown> = fc.oneof(
  fc.jsonValue(),
  damagedEventArb,
  fc.record(
    {
      v: fc.constant(1),
      id: fieldArb,
      matchId: fieldArb,
      by: fieldArb,
      at: fieldArb,
      type: fieldArb,
      rack: fieldArb,
      winner: fieldArb,
    },
    { requiredKeys: ['v'] },
  ),
);

/** The parser answers with a value or an error, and a second pass over a value changes nothing. */
function expectStable<T>(parse: (input: unknown) => Parsed<T>, input: unknown): void {
  const first = parse(input);
  if (first.ok) {
    expect(first.value).toBeDefined();
    expect(parse(first.value)).toStrictEqual(first);
  } else {
    expect(first.errors.length).toBeGreaterThan(0);
    for (const error of first.errors) expect(error).toMatch(/\S/);
  }
}

/** A valid payload or any object, given a `v` that is not 1, or none at all. */
function wrongVersionArb(valid: fc.Arbitrary<object>): fc.Arbitrary<unknown> {
  return fc
    .tuple(
      fc.oneof(valid, fc.dictionary(fc.string(), fc.jsonValue())),
      fieldArb.filter((v) => v !== 1),
    )
    .map(([payload, v]) => damage(payload, ['v'], v));
}

describe('properties', () => {
  it('never throws on any stream of events, and never ends in an impossible state', async () => {
    await fc.assert(
      fc.property(setupArb, fc.array(eventArb, { maxLength: 40 }), (setup, events) => {
        const { state } = reduceMatch(setup, events);
        const [a, b] = state.score;
        expect(a).toBeLessThanOrEqual(setup.raceTo);
        expect(b).toBeLessThanOrEqual(setup.raceTo);
        expect(a + b).toBe(state.racks.length);
        state.racks.forEach((r, i) => {
          expect(r.rack).toBe(i + 1);
        });
        const complete = a === setup.raceTo || b === setup.raceTo;
        expect(state.winner !== null).toBe(complete);
        expect(state.status === 'inProgress').toBe(!complete);
        if (state.racks.length > 0) expect(state.reporter).not.toBeNull();
      }),
    );
  });

  it('a duplicate delivery of any event, anywhere later, changes nothing', async () => {
    await fc.assert(
      fc.property(
        setupArb,
        sensibleArb,
        fc.array(fc.nat(), { maxLength: 10 }),
        (setup, steps, picks) => {
          const events = build(steps, setup);
          // Only accepted events are re-sent: a rejected one may fairly succeed on a later retry.
          const rejectedIds = new Set(reduceMatch(setup, events).rejected.map((r) => r.event.id));
          const accepted = events.filter((e) => !rejectedIds.has(e.id));
          const withDupes = [...events];
          for (const p of picks) {
            if (accepted.length === 0) break;
            const e = accepted[p % accepted.length] as MatchEvent;
            const at = withDupes.indexOf(e);
            withDupes.splice(at + 1 + (p % (withDupes.length - at)), 0, e);
          }
          const plain = reduceMatch(setup, events);
          const noisy = reduceMatch(setup, withDupes);
          expect(noisy.state).toEqual(plain.state);
        },
      ),
    );
  });

  it('a rack won and then voided leaves the racks and score as they were', async () => {
    await fc.assert(
      fc.property(setupArb, sensibleArb, fc.constantFrom('p1', 'p2'), (setup, steps, winner) => {
        const before = reduceMatch(setup, build(steps, setup)).state;
        fc.pre(before.status === 'inProgress');
        // The extra rack must not end the match: a complete match refuses a void.
        fc.pre(before.score[winner === 'p1' ? 0 : 1] + 1 < setup.raceTo);
        const by = before.reporter ?? 'p1';
        const rack = before.racks.length + 1;
        const events = [
          ...build(steps, setup),
          {
            v: 1 as const,
            type: 'rackWon' as const,
            id: 'x1',
            matchId: 'm1',
            by,
            at: 1,
            rack,
            winner,
          },
          { v: 1 as const, type: 'rackVoided' as const, id: 'x2', matchId: 'm1', by, at: 2, rack },
        ];
        const after = reduceMatch(setup, events).state;
        expect(after.racks).toEqual(before.racks);
        expect(after.score).toEqual(before.score);
        expect(after.status).toBe('inProgress');
      }),
    );
  });

  it('is deterministic and survives a JSON round trip', async () => {
    await fc.assert(
      fc.property(setupArb, sensibleArb, (setup, steps) => {
        const events = build(steps, setup);
        const first = reduceMatch(setup, events);
        expect(reduceMatch(setup, events)).toEqual(first);
        expect(JSON.parse(JSON.stringify(first.state))).toEqual(first.state);
      }),
    );
  });

  it('only the player who did not report can confirm, and a confirmed match never changes', async () => {
    await fc.assert(
      fc.property(
        setupArb,
        sensibleArb,
        fc.array(eventArb, { maxLength: 10 }),
        (setup, steps, more) => {
          const { state } = reduceMatch(setup, build(steps, setup));
          fc.pre(state.status === 'confirmed');
          const after = reduceMatch(setup, [
            ...build(steps, setup),
            ...more.map((e, i) => ({ ...e, id: `late${String(i)}` })),
          ]);
          expect(after.state).toEqual(state);
        },
      ),
    );
  });

  it('valid payloads round trip through parse', async () => {
    await fc.assert(
      fc.property(setupArb, eventArb, (setup, event) => {
        expect(parseMatchSetup(JSON.parse(JSON.stringify(setup)))).toEqual({
          ok: true,
          value: setup,
        });
        const parsed = parseMatchEvent(JSON.parse(JSON.stringify(event)));
        if (event.type === 'rackWon' || event.type === 'rackVoided') fc.pre(event.rack >= 1);
        if (parsed.ok) expect(parsed.value).toEqual(event);
        else
          expect(
            event.type === 'rackWon' || event.type === 'rackVoided' ? event.rack : 1,
          ).toBeLessThan(1);
      }),
    );
  });

  it('parseMatchSetup never throws, always answers, and is stable', async () => {
    await fc.assert(
      fc.property(setupInputArb, (input) => {
        expectStable(parseMatchSetup, input);
      }),
      { numRuns: 1000 },
    );
  });

  it('parseMatchEvent never throws, always answers, and is stable', async () => {
    await fc.assert(
      fc.property(eventInputArb, (input) => {
        expectStable(parseMatchEvent, input);
      }),
      { numRuns: 1000 },
    );
  });

  it('parseMatchSetup refuses any version but 1', async () => {
    await fc.assert(
      fc.property(wrongVersionArb(setupArb), (input) => {
        expect(parseMatchSetup(input)).toEqual({ ok: false, errors: ['unsupportedVersion'] });
      }),
    );
  });

  it('parseMatchEvent refuses any version but 1', async () => {
    await fc.assert(
      fc.property(wrongVersionArb(validEventArb), (input) => {
        expect(parseMatchEvent(input)).toEqual({ ok: false, errors: ['unsupportedVersion'] });
      }),
    );
  });
});
