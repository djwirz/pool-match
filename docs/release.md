# Releasing

`@djwirzz/pool-match`. Decisions: [ADR 0003](adr/0003-releases-with-changesets-and-npm-trusted-publishing.md). No npm token is stored anywhere. Copied in spirit from parts-bin's `docs/release.md`, which also records what its first publish was like.

**Status:** `0.1.0` is on npm (published by hand once) and the trusted publisher is registered for `djwirz/pool-match`, workflow `release.yml`. The registration expires unless a CI publish succeeds within two days of saving it, so the first CI release (`0.1.1`) is the proof; after that, everything comes from CI.

## Every release (after the first)
1. A PR that changes the package adds a note: `pnpm changeset` (patch, minor or major, one line).
2. Merging it to `main` opens or updates a "Version packages" PR.
3. Merging that publishes to npm from CI, with provenance.
4. Consumers pin exact versions before 1.0; Dependabot opens the bump PR in each.

## The first publish, once (by hand; done for 0.1.0)
Trusted publishing can only be set up for a package that exists, so `0.1.0` goes up from a laptop, with the npm account's second factor, which only Dan enters.

1. Done in the first-release PR: it removes `private`, bumps nothing by hand, and adds a minor changeset. Once it is merged, the Release workflow opens a "Version packages" PR that sets `0.1.0`. Do not merge it yet.
2. Check what ships with `npm pack --dry-run`: `dist`, the LICENSE, the README and `package.json`, nothing else.
3. From the PR's branch: `gh pr checkout <number> && pnpm install --frozen-lockfile && pnpm build && npm publish --access public`.
4. On npmjs.com, package Settings, Trusted publishing, GitHub Actions: user `djwirz`, repository `pool-match`, workflow file `release.yml`, allow `npm publish`. **It expires after two days without a successful CI publish.**
5. Merge the "Version packages" PR, then merge a small real change with a patch changeset; merging the next "Version packages" PR publishes from CI and proves the registration.
6. Optional: set publishing access to "Require two-factor authentication and disallow tokens".

## Things to know
- A published version is permanent. Check `npm pack --dry-run` first.
- The release workflow's file name is part of the npm registration; renaming it breaks publishing.
- `repository.url` in `package.json` must match the GitHub repository exactly.
- The "Version packages" PR runs no checks (the default token opens it), and the repository must allow Actions to create pull requests.
- After merging a "Version packages" PR, check the Release run and `npm view @djwirzz/pool-match version`: a failed run blocks nothing and is easy to miss.
