# Releasing

`@djwirzz/pool-match`. Decisions: [ADR 0003](adr/0003-releases-with-changesets-and-npm-trusted-publishing.md). No npm token is stored anywhere. Copied in spirit from parts-bin's `docs/release.md`, which also records what its first publish was like.

**Status:** the first-release PR has removed `"private": true` and added a minor changeset; `0.1.0` is not on npm yet. Until it is, two things must hold:
- **Do not merge the "Version packages" PR until `0.1.0` is on npm and the trusted publisher is saved** (steps 3 and 4 below). Merging it first makes CI try to publish a package that does not exist, and the run fails.
- **Do not delete the changeset while `private` is gone.** With no changeset, the Release workflow runs `changeset publish` straight away and would try to publish `0.0.0`.

## Every release (after the first)
1. A PR that changes the package adds a note: `pnpm changeset` (patch, minor or major, one line).
2. Merging it to `main` opens or updates a "Version packages" PR.
3. Merging that publishes to npm from CI, with provenance.
4. Consumers pin exact versions before 1.0; Dependabot opens the bump PR in each.

## The first publish, once (by hand)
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
