# ADR-0004: One reporter per match, confirmed by the other player, and no break logic

- Status: accepted
- Date: 2026-12-23

## Context
Two phones can score one match, and a result must be agreed before it counts. Dan's steer, relayed from the rack-clock home session on 2026-12-23: don't invent edge-case machinery; handle things like a normal app flow; the director, who can edit anything, belongs to the tournament layer, not here. The scaffold's spec listed seven open questions; this records the answers that are expensive to reverse, because they set what the contract can express and consumers will build on it.

## Options considered
1. **One reporter, confirmed by the other player** (this).
2. **A conflict state** when two phones report different winners for a rack, shown to both and resolved by a director. Richer, and every consumer must then handle a state where the score is unknown.
3. **Derive and enforce who breaks** (alternate, winner breaks, loser breaks), including after a voided rack. Dan does not want it controlled and does not see it as worth UI; the derivation also needs a rule for rack 1 and for voids.
4. **Void after confirmation, disputes, timers and auto-close.** More complete, and each adds states and time into a package that has no clock.
5. **A match link format (`#m=`) in the package.** Useful for the clock, but a quick match can be typed in, and a link format is expensive to change once links exist.

## Decision
Option 1, with the others left out of version 1.
- The first rack sent claims the match: that player is its only reporter and the other player cannot send racks. There is no conflict state.
- A complete match is `provisional`; the player who did not report confirms it, and it is then `confirmed` and final. No timers, no auto-close: unconfirmed is not closed.
- `rackVoided` undoes the latest rack while the match is in progress, and is rejected once a player has reached the race length. Every rack event after completion is rejected. There is no void after confirmation and no dispute state.
- `breakRule` is carried as information, default `none`. No rule reads it.
- No link format in version 1.
- Rejections are values (`{ ok: false, reason }`), never exceptions, so a replayed log never breaks a consumer.
- Anything beyond this (reopening a match, fixing a wrong final rack, resolving a stuck confirmation) is a director override in the tournament layer.

Two readings of the answers are mine and cheap to change before release: the reporter is claimed implicitly by the first rack (no separate claim event), and a void is restricted to the latest rack.

## Why
Each omitted piece is machinery for a case that, in a friend group, people settle at the table, and the director is the escape hatch for the rest. Fewer states mean a smaller contract, fewer ways for the clock and the tournament app to disagree, and nothing to migrate later: adding a state is a new version, removing one is a breaking change.

## Consequences
- A wrong final rack cannot be undone by the players here. The reporter's phone must be right, or the other player does not confirm, and the director overrides.
- A reporter who stops reporting blocks the other player from reporting; the director can reassign. That control is in the tournament layer.
- If a break rule is ever enforced, it is a new version with its own ADR; the optional field is already in place for it.
- A match link, if wanted, is added later as a new feature, not a change.
- Nothing here depends on text messages or on any notification system.
