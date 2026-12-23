import { describe, expect, it } from 'vitest';
import { parseMatchEvent, parseMatchSetup } from './validate.ts';

const setup = {
  v: 1,
  id: 'm1',
  players: [
    { id: 'p1', name: 'Ada' },
    { id: 'p2', name: 'Bo' },
  ],
  raceTo: 5,
};
const rackWon = {
  v: 1,
  type: 'rackWon',
  id: 'e1',
  matchId: 'm1',
  by: 'p1',
  at: 0,
  rack: 1,
  winner: 'p1',
};

describe('parseMatchSetup', () => {
  it('accepts a valid setup and carries the break rule only when given', () => {
    expect(parseMatchSetup(setup)).toEqual({ ok: true, value: setup });
    const withRule = parseMatchSetup({ ...setup, breakRule: 'alternate' });
    expect(withRule.ok && withRule.value.breakRule).toBe('alternate');
  });

  it('refuses another version', () => {
    expect(parseMatchSetup({ ...setup, v: 2 })).toEqual({
      ok: false,
      errors: ['unsupportedVersion'],
    });
    expect(parseMatchSetup({ id: 'm1' })).toEqual({ ok: false, errors: ['unsupportedVersion'] });
  });

  it.each([
    ['not an object', 'text'],
    ['an array', []],
    ['one player', { ...setup, players: [setup.players[0]] }],
    ['three players', { ...setup, players: [...setup.players, { id: 'p3', name: 'Cy' }] }],
    ['same ids', { ...setup, players: [setup.players[0], { id: 'p1', name: 'Bo' }] }],
    ['a blank name', { ...setup, players: [setup.players[0], { id: 'p2', name: '  ' }] }],
    ['raceTo 0', { ...setup, raceTo: 0 }],
    ['raceTo 2.5', { ...setup, raceTo: 2.5 }],
    ['raceTo text', { ...setup, raceTo: '5' }],
    ['unknown break rule', { ...setup, breakRule: 'coinflip' }],
    ['no id', { ...setup, id: undefined }],
  ])('refuses %s', (_name, input) => {
    expect(parseMatchSetup(input).ok).toBe(false);
  });
});

describe('parseMatchEvent', () => {
  it('accepts each event type', () => {
    expect(parseMatchEvent(rackWon)).toEqual({ ok: true, value: rackWon });
    const voided = { v: 1, type: 'rackVoided', id: 'e2', matchId: 'm1', by: 'p1', at: 5, rack: 1 };
    expect(parseMatchEvent(voided)).toEqual({ ok: true, value: voided });
    const confirmed = { v: 1, type: 'resultConfirmed', id: 'e3', matchId: 'm1', by: 'p2', at: 9 };
    expect(parseMatchEvent(confirmed)).toEqual({ ok: true, value: confirmed });
  });

  it('drops fields it does not know', () => {
    const parsed = parseMatchEvent({ ...rackWon, extra: 'x' });
    expect(parsed).toEqual({ ok: true, value: rackWon });
  });

  it('refuses another version', () => {
    expect(parseMatchEvent({ ...rackWon, v: 2 })).toEqual({
      ok: false,
      errors: ['unsupportedVersion'],
    });
  });

  it.each([
    ['an unknown type', { ...rackWon, type: 'rackLost' }],
    ['rack 0', { ...rackWon, rack: 0 }],
    ['no winner', { ...rackWon, winner: undefined }],
    ['negative time', { ...rackWon, at: -1 }],
    ['fractional time', { ...rackWon, at: 1.5 }],
    ['no id', { ...rackWon, id: '' }],
    ['null', null],
  ])('refuses %s', (_name, input) => {
    expect(parseMatchEvent(input).ok).toBe(false);
  });
});
