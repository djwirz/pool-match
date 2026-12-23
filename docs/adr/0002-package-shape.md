# ADR-0002: One pure, dependency-free, ESM package with versioned payloads

- Status: accepted
- Date: 2026-12-23

## Context
The clock (`rack-clock`) and the tournament app (`rack-tournaments`) must agree on what a match is: rack events, the series state derived from them, who has confirmed, and the link that opens a match. The two apps are separate repositories that will be iterated separately (rack-clock ADR 0010), so the agreement has to be a small, versioned package that depends on nothing. It runs on a phone, in a browser and on a server, and the same events must give the same state everywhere.

## Options considered
1. **A separate repo and npm package, pure TypeScript, no dependencies** (this).
2. **A package inside a monorepo with the other repos.** Easier to change together, which is the coupling Dan chose to avoid.
3. **No package: each app keeps its own copy of the rules.** Quick, and the two copies drift apart.
4. **A validation library (zod or similar) for payloads.** Convenient, but a runtime dependency in a contract meant to depend on nothing; validators here are a few small functions.
5. **A dual CommonJS and ESM build.** Wider reach that no consumer here needs: a Vite app and a modern server.
6. **Publish the TypeScript source unbuilt.** Fewer steps, but every consumer's toolchain then compiles our files and their strictness settings leak into ours.

## Decision
Option 1, shaped as follows.
- **One package at the repository root**, not a workspace. `@djwirzz/pool-match`, public, scoped.
- **ESM only, one entry point (`"."`).** A subpath export needs a later ADR.
- **Zero runtime dependencies.** Dev tools only.
- **Built with `tsc` to `dist/`** with declaration files; `files` ships `dist` only; `sideEffects: false`.
- **Pure:** no DOM, no Node APIs, no `Date`, no `Math.random`, no I/O. Time and ids come in as arguments (as in rack-clock ADR 0004). The tsconfig has `types: []` and no DOM lib, so a slip fails the typecheck, and lint bans `Date.now`, `new Date` and `Math.random` in `src`.
- **Every payload that crosses a repository boundary carries `v`**, first value 1. Changing a shape or a rule means a new `v`, a migration written as a pure function, a note in `docs/migrations.md`, and updated fixtures.
- **Tests:** examples for each rule; fast-check properties on random event sequences; contract fixtures per `v` that consumers run in their own CI.
- **Pre-1.0, consumers pin exact versions** and update through a reviewed bump.
- **Scope:** 8-ball singles. 9-ball later as a setting; no handicaps. No tournament or bracket concepts: a match is two players, a race length and racks.

## Why
The part that can be wrong in a way that matters is the agreement between two codebases: a rule applied differently on the phone and on the server gives a score nobody can explain. One pure package, tested directly and versioned, is the cheapest place for it to live. Having no dependencies and no environment makes the same code run anywhere, and keeps the contract small enough to read.

## Consequences
- A rule change needs a release and a bump in each consumer; the cost of separate repositories, paid on purpose. Each consumer's CI should also test the next version (a canary job), and local work can use `pnpm link`.
- Validation of untrusted payloads (a link, a request) is written by hand and tested with fixtures and properties.
- No CommonJS consumers. If one appears, a new ADR adds a build.
- Revisit the split into repositories if the contract changes more often than it can be released.
