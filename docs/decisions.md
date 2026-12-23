# Decisions

The short version of why pool-match is the way it is. Each decision that would be expensive to undo has a full record (an ADR) in [docs/adr](adr); this page is the map. An ADR is written when a decision is made and never rewritten; if the decision changes, a new ADR replaces it.

| ADR                                                                   | What was decided                                                                                                    | Why it matters                                                                                           |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| [0001](adr/0001-record-architecture-decisions.md)                     | Write decisions down in the repo, reviewed in pull requests.                                                        | Two other projects depend on this one, and they need to find out why it works as it does.                |
| [0002](adr/0002-package-shape.md)                                     | One small package: ESM only, no dependencies, no clock or randomness inside, every message versioned (`v`).        | The same events give the same result on a phone and a server. A rule change is a visible new version.    |
| [0003](adr/0003-releases-with-changesets-and-npm-trusted-publishing.md) | Releases go to npm from CI with no stored secret (Changesets and npm trusted publishing).                           | Nobody can leak a token that doesn't exist, and every release has a changelog and provenance.            |
| [0004](adr/0004-one-reporter-confirmed-by-the-other-player.md)        | One player reports a match; the other confirms it. No conflict state, no timers.                                    | Fewer states means a smaller contract and fewer ways for two apps to disagree.                           |
| [0005](adr/0005-demo-page-runs-the-real-package.md)                   | The demo is a static page that runs the real built package, deployed free on GitHub Pages.                          | What people click is the actual code, not a mock-up, and the link in the README stays stable.            |

## What I chose not to build

The guiding idea, from the project's owner: don't invent edge-case machinery. Handle things like a normal app would, and let a tournament director (who can fix anything) be the escape hatch, in the tournament app rather than here.

- **Who breaks.** A rule for it can be carried along as information, but nothing derives or enforces it. It would need answers for the first rack and for undone racks, and nobody wanted it controlled.
- **A "two phones disagree" state.** Instead there is one reporter per match, and the other player confirms. If they don't, the match stays open and the players talk.
- **Timers and automatic closing.** A package with no clock can't have them, and an unconfirmed match is the players' business.
- **Undo or disputes after confirmation.** Once confirmed it is final here; any later change is a director's override elsewhere.
- **A match link format.** A match can be typed in on the clock instead, and a link format is expensive to change once links exist.
- **Handicaps and 9-ball.** Later, if wanted; 9-ball would be a setting.
