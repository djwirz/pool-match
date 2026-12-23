# pool-match

The match contract between a pool scoreboard and a tournament app. Pure TypeScript, no dependencies, MIT.

> **Status:** version 1 of the contract is built and tested; nothing is published to npm yet. The first release comes later; see [docs/release.md](docs/release.md).

## What it is

A small, versioned package that two apps agree on, so that a match played on a phone can be reported to, and read back by, a tournament system. Ids and time come in as arguments, so the same events give the same state on a phone and on a server.

- **A match:** two players and a race length (race to N: the first to N racks wins), plus an optional `breakRule` that is carried as information only.
- **Rack events** with client-made ids, idempotent by id and by rack number. `rackVoided` undoes the latest rack while the match is being played.
- **`reduceMatch(setup, events)`**, a pure function to the state: a derived score, complete-at-race-to, and the events it rejected.
- **One reporter, confirmed by the other player:** whoever sends the first rack reports; a complete match is provisional until the other player confirms it, and then final. No timers, no conflict state. A director fixing anything later lives in the tournament layer.
- **Versioned payloads** (`v: 1`), checked by `parseMatchSetup` and `parseMatchEvent`, with migration rules in [docs/migrations.md](docs/migrations.md), and `contractFixtures` for consumers to run in their own CI.

```ts
import { reduceMatch } from '@djwirzz/pool-match';

const { state, rejected } = reduceMatch(setup, events);
// state.score, state.status ('inProgress' | 'provisional' | 'confirmed'), state.winner
```

8-ball singles first; 9-ball later as a setting; no handicaps.

## Where it sits

Four repositories, dependencies one way:

| Repository | Depends on |
|---|---|
| [rack-clock](https://github.com/djwirz/rack-clock) (the clock) | this package |
| rack-tournaments (the tournament app) | this package and bracket-engine |
| bracket-engine | nothing |
| **pool-match** (this) | nothing |

## Develop

```bash
pnpm install
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build
```

Decisions are in [docs/adr](docs/adr); the contract's spec, with its open questions, is [docs/spec.md](docs/spec.md). Instructions for Claude are in [CLAUDE.md](CLAUDE.md).

## Licence

MIT.
