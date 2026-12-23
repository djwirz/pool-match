# ADR-0005: The demo is a static page that runs the real package, on GitHub Pages

- Status: accepted
- Date: 2026-12-23

## Context
The package is for other programs, so a visitor to the repository has nothing to see. A portfolio piece, and a friend wondering what this is, need something to click. It has to be free, have no server, and stay true to the code: a demo that reimplements the rules would show a different thing from what the package does.

## Options considered
1. **A static page that imports the built package, hosted on GitHub Pages** (this).
2. **A recorded GIF or screenshots in the README.** No hosting, but nothing to click and it goes stale silently.
3. **A hosted playground on a third-party site (StackBlitz and the like).** Interactive, but depends on another service and shows an editor, not a match.
4. **A demo with its own copy of the rules.** Easy to write, and it can drift from the package.

## Decision
Option 1. `site/` holds plain HTML, CSS and JavaScript with no framework and no dependencies. At build time the package's compiled `dist` is copied next to the page and the page imports it, so every click runs the real `reduceMatch`. The page's logic that has no DOM (`site/model.js`) takes the package as an argument and is tested with the source. A workflow deploys it to GitHub Pages on every push to `main`. The page uses made-up initials, makes its own ids and times (the package never does), and sends nothing anywhere.

## Why
It is free, needs no server, shows the actual behaviour (including refusals and why), and the same build keeps the demo and package in step. Pages gives a stable address that the repository's homepage field and the README can point to.

## Consequences
- The Pages address (`https://djwirz.github.io/pool-match/`) is now referenced from the README and the repository settings; moving it later means updating both.
- Changing the package's output shape breaks the demo build, and CI builds the demo, so a break is seen in the pull request.
- The page stays dependency-free; anything heavier needs a new ADR.
