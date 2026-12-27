// Pins the runtime exports of the single entry point. A published version is permanent (pre-1.0,
// consumers pin exact versions), so a name must not be added or dropped unnoticed. A subpath
// export needs an ADR (ADR 0002).
import { describe, expect, it } from 'vitest';
import * as lib from './index.ts';

describe('the public surface', () => {
  it('exports exactly these runtime names and contract constants', () => {
    expect(Object.keys(lib).sort()).toEqual([
      'BREAK_RULES',
      'CONTRACT_VERSION',
      'applyEvent',
      'contractFixtures',
      'initialState',
      'parseMatchEvent',
      'parseMatchSetup',
      'reduceMatch',
    ]);
    expect(lib.BREAK_RULES).toEqual(['alternate', 'winnerBreaks', 'loserBreaks', 'none']);
    expect(lib.CONTRACT_VERSION).toBe(1);
  });
});
