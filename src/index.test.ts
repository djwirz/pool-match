import { describe, expect, it } from 'vitest';
import { CONTRACT_VERSION, contractFixtures, reduceMatch } from './index.ts';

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
});
