import { describe, expect, it } from 'vitest';
import * as lib from './index.ts';
import { createDemo } from '../site/model.js';

const start = (raceTo = 3) => createDemo(lib, { raceTo, names: ['AJ', 'BK'] });

describe('the demo page model', () => {
  it('plays a whole match: racks, an undo, a win, a confirmation', () => {
    const d = start();
    d.rackWon(0, 0);
    d.rackWon(0, 1);
    d.undo(0);
    d.rackWon(0, 0);
    d.rackWon(0, 0);
    expect(d.view()).toMatchObject({ score: [3, 0], status: 'provisional', winner: 'AJ' });
    expect(d.view().summary).toContain('Provisional until BK confirms');
    d.confirm(1);
    expect(d.view()).toMatchObject({ status: 'confirmed', refusal: null });
    expect(d.view().summary).toBe('Final: AJ won, AJ 3 to 0 BK, confirmed by BK.');
  });

  it('records what was sent as real v1 events with ids and times from the page', () => {
    const d = start();
    d.rackWon(0, 1);
    expect(d.view().events).toEqual([
      {
        v: 1,
        id: 'e1',
        matchId: 'demo',
        by: 'p1',
        at: 1000,
        type: 'rackWon',
        rack: 1,
        winner: 'p2',
      },
    ]);
  });

  it("refuses the other player's report, with a reason in plain words, and logs nothing", () => {
    const d = start();
    d.rackWon(0, 0);
    d.rackWon(1, 1);
    const v = d.view();
    expect(v.refusal?.reason).toBe('notReporter');
    expect(v.refusal?.text).toContain('AJ reported the first rack');
    expect(v.events).toHaveLength(1);
    expect(v.score).toEqual([1, 0]);
  });

  it('refuses a self-confirmation, an early confirmation and an undo with nothing to undo', () => {
    const d = start(1);
    d.undo(0);
    expect(d.view().refusal?.reason).toBe('noSuchRack');
    d.confirm(1);
    expect(d.view().refusal?.reason).toBe('notComplete');
    d.rackWon(0, 0);
    d.confirm(0);
    expect(d.view().refusal?.reason).toBe('notReporter');
    expect(d.view().refusal?.text).toContain("can't confirm your own report");
    expect(d.view().status).toBe('provisional');
  });

  it('refuses racks and undo once the match is decided, and a second confirmation', () => {
    const d = start(1);
    d.rackWon(0, 0);
    d.rackWon(0, 1);
    expect(d.view().refusal?.reason).toBe('matchComplete');
    d.undo(0);
    expect(d.view().refusal?.reason).toBe('matchComplete');
    d.confirm(1);
    d.confirm(1);
    expect(d.view().refusal?.reason).toBe('alreadyConfirmed');
    expect(d.view().status).toBe('confirmed');
  });

  it('clears the refusal after the next accepted action', () => {
    const d = start();
    d.undo(0);
    expect(d.view().refusal).not.toBeNull();
    d.rackWon(0, 0);
    expect(d.view().refusal).toBeNull();
  });
});
