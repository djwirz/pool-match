# @djwirzz/pool-match

## 0.1.3

### Patch Changes

- f31b181: `contractFixtures` now covers every reason an event can be refused. No rule or payload changes.

## 0.1.2

### Patch Changes

- 9d0606d: Fix: `applyEvent` now rejects `rackVoided` (as `noSuchRack`) when no rack has been recorded, instead of accepting it as a silent no-op. The README is rewritten for people new to the project, with a tested worked example and a live demo.

## 0.1.1

### Patch Changes

- 8c087f7: The README now says the package is published and shows how to install it (pinned exactly, ESM only).

## 0.1.0

### Minor Changes

- afbddc6: First release. Contract version 1: match setup and events (`rackWon`, `rackVoided`, `resultConfirmed`), `reduceMatch` and `applyEvent` (race to N, one reporter, confirmed by the other player), `parseMatchSetup` and `parseMatchEvent`, and `contractFixtures` for consumers' tests.
