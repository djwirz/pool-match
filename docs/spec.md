# pool-match spec

Status: version 1 of the contract, built in the second PR. Context: rack-clock `docs/spec.md` §12 and ADR 0010 there. Decisions that are expensive to reverse are in `docs/adr/`.

## 1. What the package is
The contract two apps share: the clock plays and scores a match on a phone; the tournament app stores matches and shows them to everyone. This package defines the facts (events), the state derived from them, and how they are checked. It is pure TypeScript with no dependencies (ADR 0002). It knows nothing about tournaments, brackets, directors, links or text messages.

## 2. The match
- **A match** is two players, a race length N ("race to N": the first to N racks wins, the same as best of 2N-1), and an optional `breakRule`. 8-ball singles; 9-ball later as a setting; no handicaps.
- **`breakRule`** (`alternate`, `winnerBreaks`, `loserBreaks`, `none`; default `none`) is information only. It is carried and shown, and no rule here reads it: nothing is derived from it, enforced, or done about it on a voided rack.
- **Racks** are recorded one at a time as `rackWon` events with a client-made id, in order from rack 1.
- **Score and completion are derived** from the racks, never stored. The match is complete when a player reaches N.
- **Reporter.** Whoever sends the first rack is the match's one reporter. Only the reporter sends racks. There is no conflict state: the other player cannot report a different winner.
- **Confirming.** When the match is complete the result is `provisional`. The player who did not report confirms it (`resultConfirmed`), and it becomes `confirmed` and final. There are no timers and no automatic close: an unconfirmed match stays provisional, and the two players sort it out in person.
- **Undo.** `rackVoided` removes the latest rack while the match is still being played. It is not allowed once a player has reached N.
- **After completion** every rack event is rejected. Anything later (a wrong final rack, a reopened match, a dispute) is a director override in the tournament layer, not here.
- **Idempotent.** The same event id twice changes nothing; the same rack and winner under a new id changes nothing. A different winner for a rack that has one is rejected.
- **Rejections** are returned, never thrown: `wrongMatch`, `notAPlayer`, `notReporter`, `matchComplete`, `outOfOrder`, `rackTaken`, `noSuchRack`, `notComplete`, `alreadyConfirmed`, `invalidWinner`.

## 3. Payloads and versions
Every payload that crosses a boundary carries `v` (1): `MatchSetup` and each `MatchEvent` (`rackWon`, `rackVoided`, `resultConfirmed`), each with an id, a match id, the sender's player id (`by`) and a time in milliseconds (`at`) passed in by the caller. `parseMatchSetup` and `parseMatchEvent` check untrusted input and refuse another `v`. Rules for changing a version are in `docs/migrations.md`. `reduceMatch(setup, events)` returns the state and the rejected events.

## 4. Decided by Dan on 2026-12-23
These were the open questions in the scaffold; each answer made the package simpler, and the guidance is to handle things like a normal app flow, with the director (who edits anything) living in the tournament layer.
1. Breaking: not controlled, and not worth UI. Optional information only (see `breakRule`).
2. A void and the break: nothing, because nothing is derived.
3. Two phones, different winners: no conflict state. One reporter; the other confirms.
4. Confirming: the other player; nothing long-lived.
5. Disputing a confirmed result: out of this package; final here.
6. A match link (`#m=`): not in version 1; a quick match is typed in on the clock.
7. A rack after completion: rejected.

Two small readings of those answers that I made, for Dan to correct if wrong: the reporter is claimed by sending the first rack (there is no separate "claim" event), and `rackVoided` undoes only the latest rack.

## 5. Tests
Examples for each rule; fast-check properties (no input makes it throw or reach an impossible state; a duplicate delivery changes nothing; a rack won then voided leaves no trace; a confirmed match never changes; state survives JSON); contract fixtures, exported as `contractFixtures`, for consumers to run in their own CI.
