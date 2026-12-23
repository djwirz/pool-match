# pool-match: instructions for Claude

`@djwirzz/pool-match` is the match contract between the clock app (`rack-clock`) and the tournament app (`rack-tournaments`): rack events, series state (`reduceMatch`), race-to-N, an optional break-order rule, provisional and confirmed result states, a versioned payload and the `#m=` match link. Pure TypeScript, no dependencies. 8-ball singles only for now (9-ball later, as a setting; no handicaps). Use they/them for Dan.

## Status
Scaffold only (checks, CI, ADRs 0001 to 0003, release plumbing). No match logic yet beyond a placeholder export; the logic is the next PR, and it starts with the open questions in `docs/spec.md`, which are Dan's to answer. Not published: `package.json` is `private` until a first-release PR removes it (`docs/release.md`).

**Checks:** `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

## Where this sits
Four repos, dependencies one way: `rack-clock` depends only on this package; `rack-tournaments` depends on this and on `bracket-engine`; the two packages depend on nothing. This package must never need the clock, the tournament app or the bracket engine, and uses no tournament or bracket words: a match is two players, a race length, and racks.

## How we work
- Pull requests only; never push to `main`. Merged PRs are the project's record.
- Spec first, then one thin slice per PR. Start each slice in plan mode.
- Every decision that would be expensive to reverse gets an ADR in `docs/adr/` (format: ADR 0001). Don't decide quietly in code. ADRs are `Accepted` in the PR that adds them; supersede, never rewrite.
- When the spec and the code disagree, stop and ask; update the spec in the same PR if the decision changes.
- Game-rule questions are Dan's to answer. Never settle one by analogy to another app or a rulebook; ask.
- Built with Claude Code in the open. Every PR has a "How AI was used" section: what Claude did and anything it got wrong that Dan caught.
- Commits end with the Co-Authored-By line and PR bodies with the Generated-with line from the session's attribution instructions.

## Architecture rules
- Everything in `src/` is pure TypeScript: no DOM, no Node APIs, no `Date`, no `Math.random`, no I/O, no dependencies. Time and ids come in as arguments. The tsconfig has no DOM or Node types and lint bans `Date` and `Math.random`, so a slip fails a check (ADR 0002).
- Every payload that crosses a repository boundary carries `v`. Changing a shape or a rule means a new `v`, a migration note in `docs/migrations.md` and updated contract fixtures, in the same PR.
- A correction is a new event (`rackVoided`), never an edit. Rack events are idempotent by match and rack number. Score and completion are derived, never stored.
- Single entry point (`"."`). A subpath export needs an ADR.
- Every rule change starts with a failing test: examples for the rule, fast-check properties for the invariants, fixtures for the contract.

## Constraints
- Synthetic data only: no real names, no phone numbers (use fake ones), nothing from an employer.
- Free tiers only; secrets never in the repo, logs or PR text. There should be none; releases use npm trusted publishing (ADR 0003), so no token is stored.
- Numbers in docs: honest estimates in words, never false precision.
- Pre-1.0: consumers pin exact versions. A published version is permanent.
- Write only inside this repo. Read the other repos freely.
