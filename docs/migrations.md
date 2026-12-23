# Versions and migrations

Every payload carries `v`. The first version is **1**.

## Rules
- A change to the shape of a payload, or to a rule that changes the state the same events produce, gets a new `v`, an entry below, and updated `contractFixtures`, in the same PR (and an ADR if it is expensive to reverse).
- Parsers (`parseMatchSetup`, `parseMatchEvent`) accept only versions they know and report `unsupportedVersion` for anything else. A migration is a pure function from the old shape to the new one, added next to the parser; stored events are never rewritten in place.
- Adding an optional field that no rule reads is not a new version.
- Before 1.0 of the package, consumers pin an exact version and update by a reviewed pull request.

## Versions
- **1** (package 0.1.0, unreleased): `MatchSetup`, `rackWon`, `rackVoided`, `resultConfirmed`. No migrations yet.
