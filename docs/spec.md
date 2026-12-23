# pool-match spec

Status: draft for the second PR. Nothing here is built. Context: rack-clock `docs/spec.md` §12 and ADR 0010 there.

## 1. What the package is
The contract two apps share: the clock plays and scores a match on a phone; the tournament app stores matches and shows them to everyone. This package defines the facts (events), the state derived from them, and how they travel. It is pure TypeScript with no dependencies (ADR 0002).

## 2. Decided
- **A match** is two players, a race length N ("race to N": the first to N racks wins, the same as best of 2N-1), and an optional break rule: alternate, winner breaks, loser breaks, or none. The clock shows who breaks only when a rule is set. 8-ball singles; 9-ball later as a setting; no handicaps.
- **Rack events** carry a client-made id and are idempotent by match and rack number: sending one twice changes nothing. Ids and time are arguments, never made inside the package.
- **A correction is a `rackVoided` event**, not an edit. History is append-only.
- **`reduceMatch`** is pure. The score and "complete at race-to" are derived from the events, never stored.
- **Result states:** provisional until the other player or the director confirms; then confirmed.
- **Versioning:** every payload carries `v` (first value 1). A change of shape or rule bumps `v` and adds a migration note in `docs/migrations.md`, with fixtures.
- **Match link:** `#m=` in the fragment, so the clock can open a match with no backend. The fragment is never sent anywhere.
- **Two phones scoring one match:** two different winners for the same rack is a conflict that the director resolves; this package reports it and does not decide it.

## 3. Open questions (Dan's to answer; not guessed)
1. **Break order, rack 1.** Under "alternate", who breaks the first rack: decided by a lag, by the setup (a named player), or chosen on the clock? Is that choice part of the match setup or an event?
2. **Break order after a void.** When a rack is voided, who breaks the replayed rack? (Under "winner breaks" and "loser breaks", does the voided rack's winner still count for who breaks next?)
3. **Conflicts.** While a rack has two different winners reported, does the series state show a score at all, show both possibilities, or hold the last undisputed score? Can the match complete while a conflict is open?
4. **Confirming.** Who may confirm: only the other player, or either player's phone, and the director? Can the player who reported the final rack confirm their own match? What does a void after confirmation do: reopen the match, or need the director?
5. **Disputes.** Can a confirmed result be disputed, or does only the director change it afterwards?
6. **Match link.** Does `#m=` carry only the setup (names, N, break rule), or also progress so far? How long may it be, and may it carry an id for a tournament match? Player names: initials or a free name?
7. **Racks after completion.** If a rack event arrives after the match reached N, is it rejected, flagged, or kept and ignored?

## 4. Tests (planned)
Examples for each rule; fast-check properties (replaying events in any order with duplicates gives the same state; the score never exceeds N; a voided rack leaves no trace in the score); contract fixtures per `v` that consumers can run in their own CI.
