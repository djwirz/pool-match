# pool-match

The match contract between a pool scoreboard and a tournament app. Pure TypeScript, no dependencies, MIT.

> **Status:** scaffold. There is no match logic yet and nothing is published to npm. The first release comes later; see [docs/release.md](docs/release.md).

## What it will be

A small, versioned package that two apps agree on, so that a match played on a phone can be reported to, and read back by, a tournament system:

- **Rack events** with client-made ids, idempotent by match and rack number. A correction is a `rackVoided` event, not an edit.
- **`reduceMatch`**, a pure function from a match and its events to series state: race to N (first to N racks wins), a derived score, complete-at-race-to, and an optional break-order rule (alternate, winner breaks, loser breaks, or none).
- **Provisional and confirmed** result states: the other player, or the director, confirms.
- **A versioned payload** (`v: 1`) with migration notes.
- **The match link** (`#m=`), so a clock can open a match with no backend.

8-ball singles first; 9-ball later as a setting; no handicaps. Ids and time come in as arguments, so the same events give the same state on a phone and on a server.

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
