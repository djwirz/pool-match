# ADR-0003: Releases with Changesets and npm trusted publishing

- Status: accepted
- Date: 2026-12-23

## Context
Consumers need versions they can pin, and a change to the contract should reach them as a visible release with a changelog. This repository follows parts-bin's ADR 0008 (Changesets, npm trusted publishing through GitHub OIDC, no stored token), which is the reference for the reasoning and for what its first releases taught. The decision is recorded here too, because this repository's release workflow is its own npm registration.

## Options considered
1. **Changesets with trusted publishing** (as parts-bin ADR 0008).
2. **Publish on a version tag pushed by hand:** less machinery; no review step and no changelog.
3. **Staged publishing with a maintainer's approval:** the strongest posture; Changesets does not publish that way.

## Decision
Option 1. `.github/workflows/release.yml` opens a "Version packages" PR when changesets exist and publishes when it is merged. The package stays `"private": true` until a first-release PR, because `changeset publish` would otherwise try to publish an unpublished package. The first version is published by hand once (trusted publishing needs an existing package), then every release comes from CI. `docs/release.md` has the steps. No release is part of the scaffold.

## Why
It reuses a path already proven in parts-bin, keeps tokens out of GitHub, and gives each version a provenance attestation.

## Consequences
- The workflow's file name is part of the npm registration; renaming breaks publishing until the registration is redone.
- The "Version packages" PR runs no checks, and the repository must allow Actions to create pull requests (a setting Dan applies).
- `repository.url` must match the GitHub repository exactly.
- A published version is permanent; check `npm pack --dry-run` before every first publish.
