# pool-match

[![CI](https://github.com/djwirz/pool-match/actions/workflows/ci.yml/badge.svg)](https://github.com/djwirz/pool-match/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@djwirzz/pool-match)](https://www.npmjs.com/package/@djwirzz/pool-match)
![dependencies: none](https://img.shields.io/badge/dependencies-none-1f5c3a)
[![license: MIT](https://img.shields.io/badge/license-MIT-1f5c3a)](LICENSE)

**Two people play a race to 5. Someone keeps score on their phone, and the other player has to agree who won before the result counts.** pool-match is the small set of rules for that, written once so the scoreboard app and the tournament app can share one answer about a match.

**[Try it: click through a match in your browser](https://djwirz.github.io/pool-match/)** (it runs this package, nothing is sent anywhere).

## Why it exists

I'm building two apps for playing pool with friends: a [scoreboard you prop on the rail](https://github.com/djwirz/rack-clock) and, separately, an app that runs a tournament. Both need to answer the same questions: has someone won, who is allowed to report a rack, what happens when a rack is entered wrong, when does a result become final? If each app answered them its own way, a score on one phone could be a different score on the server. So the answers live here, in a small package with no dependencies that works the same on a phone, in a browser or on a server. There is a [friends' guide](https://djwirz.github.io/rack-clock/guide/) to the scoreboard if you want to see where this comes from.

![rack-clock uses pool-match today; rack-tournaments uses bracket-engine and plans to use pool-match (not yet); pool-match and bracket-engine use nothing](docs/media/where-it-sits.svg)

Today only rack-clock uses this package (pinned to an exact version). rack-tournaments does not depend on it yet: it is planned for when that app reports results.

## The rules, in plain words

- A match is two players and a race length. **The first to win N racks wins.**
- **One player reports.** Whoever sends the first rack is the reporter; the other player can't send racks. No arguments about whose phone is right.
- **The other player confirms.** When someone reaches N the result is _provisional_ until the other player confirms it, and then it is final. There are no timers: unconfirmed means not closed, and the two of you sort it out in person.
- **Undo** takes back the last rack while the match is still being played. Once it's decided, racks are refused; a wrong result is for a tournament director to fix, outside this package.
- Sending the same message twice does nothing, so a phone that retries on a bad signal can't double-count a rack.

## A worked example

```ts
import { reduceMatch } from '@djwirzz/pool-match';
import type { MatchEvent, MatchSetup } from '@djwirzz/pool-match';

const setup: MatchSetup = {
  v: 1,
  id: 'm1',
  raceTo: 3,
  players: [
    { id: 'aj', name: 'AJ' },
    { id: 'bk', name: 'BK' },
  ],
};

// You make the ids and the times; the package never does.
const rack = (n: number, winner: string, by = 'aj'): MatchEvent => ({
  v: 1,
  type: 'rackWon',
  id: `r${n}`,
  matchId: 'm1',
  by,
  at: n * 1000,
  rack: n,
  winner,
});

const events = [rack(1, 'aj'), rack(2, 'bk'), rack(3, 'aj'), rack(4, 'aj')];
const { state } = reduceMatch(setup, events);
console.log(state.score, state.status, state.winner);
// [ 3, 1 ] provisional aj

const confirm: MatchEvent = {
  v: 1,
  type: 'resultConfirmed',
  id: 'c1',
  matchId: 'm1',
  by: 'bk',
  at: 9000,
};
console.log(reduceMatch(setup, [...events, confirm]).state.status);
// confirmed

// BK's phone can't report racks: AJ reported first.
console.log(reduceMatch(setup, [rack(1, 'aj'), rack(2, 'bk', 'bk')]).rejected.map((r) => r.reason));
// [ 'notReporter' ]
```

The output shown is real, and it is checked: [`src/example.test.ts`](src/example.test.ts) runs this same example in CI.

## Install

```bash
pnpm add --save-exact @djwirzz/pool-match
```

Before 1.0 the contract may change between minor versions, so pin the exact version and update by a reviewed pull request. ESM only, no dependencies, and no DOM, clock or randomness inside, so the same events always give the same result.

You get `reduceMatch` and `applyEvent` (the rules), `parseMatchSetup` and `parseMatchEvent` (checking messages that arrive from elsewhere), and `contractFixtures` (worked examples a consumer can run in its own tests). Every message carries a version number (`v: 1`); how versions change is in [docs/migrations.md](docs/migrations.md).

## What it deliberately doesn't do

No rule about who breaks (a `breakRule` can be carried along as information, and nothing reads it), no "two phones disagree" state, no timers, no disputes after confirmation, no tournament or bracket ideas, no handicaps. 8-ball singles only for now. Why each was left out, and what was decided instead, is in [docs/decisions.md](docs/decisions.md).

## Learn more

- [Decisions](docs/decisions.md): the choices behind it, in plain words, with the full [ADRs](docs/adr).
- [Spec](docs/spec.md): the contract in detail.
- [Releasing](docs/release.md): how a version gets to npm (no stored token).
- Built in the open with Claude Code; every pull request says how.

## Develop

```bash
pnpm install
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build
pnpm site   # builds the package into site/ so you can open site/index.html from a local web server
```

## Licence

MIT.
