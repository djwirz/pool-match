# pool-match: instructions for Claude

`@djwirzz/pool-match` is the match contract between the clock app (`rack-clock`) and the tournament app (`rack-tournaments`): rack events, series state (`reduceMatch`), race-to-N, an optional break rule (information only), provisional and confirmed result states, a versioned payload. Pure TypeScript, no dependencies. 8-ball singles only for now (9-ball later, as a setting; no handicaps). Use they/them for Dan.

## Status
Version 1 of the contract is built (`reduceMatch`, `applyEvent`, parsers, `contractFixtures`) on top of the scaffold (checks, CI, ADRs 0001 to 0005, release plumbing). On npm (latest `0.1.2`; `0.1.0` was published by hand, `0.1.1` and `0.1.2` came from CI with provenance); releases come from CI (`docs/release.md`). `rack-clock` uses it (exact pin); `rack-tournaments` does not yet. Read `docs/spec.md` first.

**Checks:** `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

## What is deliberately not here (Dan's steer, 2026-12-23: no invented edge-case machinery)
No break logic (`breakRule` is information only, nothing reads it), no conflict state, no timers or auto-close, no void or dispute after confirmation, no match link, nothing about texting. The director, who can edit anything, lives in the tournament layer, not in this package. If one of these seems needed, ask Dan; don't add it.

## Where this sits
Four repos, dependencies one way: `rack-clock` depends only on this package; `rack-tournaments` depends on `bracket-engine` and is planned to depend on this (not yet); the two packages depend on nothing. This package must never need the clock, the tournament app or the bracket engine, and uses no tournament or bracket words: a match is two players, a race length, and racks.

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
