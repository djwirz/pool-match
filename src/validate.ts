import {
  BREAK_RULES,
  CONTRACT_VERSION,
  type BreakRule,
  type MatchEvent,
  type MatchSetup,
  type Player,
} from './types.ts';

/** The result of parsing input: the value, or a list of errors. */
export type Parsed<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly errors: readonly string[] };

const MAX_TEXT = 100;

type Obj = Readonly<Record<string, unknown>>;

const isObject = (u: unknown): u is Obj => typeof u === 'object' && u !== null && !Array.isArray(u);
const isText = (u: unknown): u is string =>
  typeof u === 'string' && u.trim().length > 0 && u.length <= MAX_TEXT;
const isCount = (u: unknown, min: number): u is number =>
  typeof u === 'number' && Number.isSafeInteger(u) && u >= min;

/** Checks `v` first. Anything but the current version is refused: see docs/migrations.md. */
function checkVersion(o: Obj, errors: string[]): boolean {
  if (o['v'] === CONTRACT_VERSION) return true;
  errors.push('unsupportedVersion');
  return false;
}

function parsePlayer(u: unknown, where: string, errors: string[]): Player | null {
  if (!isObject(u) || !isText(u['id']) || !isText(u['name'])) {
    errors.push(`${where}: needs a text id and a text name`);
    return null;
  }
  return { id: u['id'], name: u['name'] };
}

/** Checks untrusted input and returns it as a `MatchSetup`, or the errors found. */
export function parseMatchSetup(input: unknown): Parsed<MatchSetup> {
  const errors: string[] = [];
  if (!isObject(input)) return { ok: false, errors: ['not an object'] };
  if (!checkVersion(input, errors)) return { ok: false, errors };
  if (!isText(input['id'])) errors.push('id: needs text');
  const players = input['players'];
  const parsed: (Player | null)[] = Array.isArray(players)
    ? (players as unknown[]).map((p, i) => parsePlayer(p, `players[${String(i)}]`, errors))
    : [];
  if (!Array.isArray(players) || players.length !== 2) errors.push('players: needs exactly two');
  const [p1, p2] = parsed;
  if (p1 && p2 && p1.id === p2.id) errors.push('players: ids must differ');
  if (!isCount(input['raceTo'], 1)) errors.push('raceTo: needs a whole number of at least 1');
  const rule = input['breakRule'];
  if (rule !== undefined && !BREAK_RULES.includes(rule as BreakRule)) {
    errors.push('breakRule: unknown value');
  }
  if (errors.length > 0 || !p1 || !p2) return { ok: false, errors };
  const setup: MatchSetup = {
    v: CONTRACT_VERSION,
    id: input['id'] as string,
    players: [p1, p2],
    raceTo: input['raceTo'] as number,
    ...(rule === undefined ? {} : { breakRule: rule as BreakRule }),
  };
  return { ok: true, value: setup };
}

/** Checks untrusted input and returns it as a `MatchEvent`, or the errors found. */
export function parseMatchEvent(input: unknown): Parsed<MatchEvent> {
  const errors: string[] = [];
  if (!isObject(input)) return { ok: false, errors: ['not an object'] };
  if (!checkVersion(input, errors)) return { ok: false, errors };
  const id = input['id'];
  const matchId = input['matchId'];
  const by = input['by'];
  const at = input['at'];
  if (!isText(id)) errors.push('id: needs text');
  if (!isText(matchId)) errors.push('matchId: needs text');
  if (!isText(by)) errors.push('by: needs text');
  if (!isCount(at, 0)) errors.push('at: needs whole milliseconds, 0 or more');
  const type = input['type'];
  const rack = input['rack'];
  const winner = input['winner'];
  if (type === 'rackWon') {
    if (!isCount(rack, 1)) errors.push('rack: needs a whole number of at least 1');
    if (!isText(winner)) errors.push('winner: needs text');
  } else if (type === 'rackVoided') {
    if (!isCount(rack, 1)) errors.push('rack: needs a whole number of at least 1');
  } else if (type !== 'resultConfirmed') {
    errors.push('type: unknown');
  }
  if (errors.length > 0) return { ok: false, errors };
  const base = {
    v: CONTRACT_VERSION,
    id: id as string,
    matchId: matchId as string,
    by: by as string,
    at: at as number,
  };
  const value: MatchEvent =
    type === 'rackWon'
      ? { ...base, type, rack: rack as number, winner: winner as string }
      : type === 'rackVoided'
        ? { ...base, type, rack: rack as number }
        : { ...base, type: 'resultConfirmed' };
  return { ok: true, value };
}
