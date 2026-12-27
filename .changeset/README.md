# Changesets

Published packages version independently, with plain [Changesets](https://github.com/changesets/changesets). `baseBranch` is `develop`, `access` is `public`, and `updateInternalDependencies` is `minor`, so a minor bump of a workspace dependency also bumps the published packages that depend on it.

The presets under `config/` are private workspace tooling. They are not published, get no changelog, and keep a fixed `version` of `1.0.0`. `privatePackages.version` and `privatePackages.tag` are both false, so Changesets leaves them alone.

A library gets changesets from its first release on. Before that release, pull requests to it add none: its `1.1.0` is published by hand and its changelog starts with that entry. Its first changeset is the `patch` that `release.yml` publishes as `1.1.1` ([First release of a library](../README.md#first-release-of-a-library)).

## When a changeset is required

Add one when a published package changes in a way a caller can notice: behavior, exports, types, runtime dependencies, or `engines`. Docs, comments, tests, internal refactors, CI and repository scripts need none.

## How to write one

`pnpm changeset` creates the file. Pick the bump: `patch`, `minor`, or `major`. Packages start at `1.1.0`, so a breaking change is `major`. Write one or two sentences that say what the caller sees, starting with the export in backticks.

```md
---
"@sgx4u/<name>": minor
---

Add `formatLabel`, which returns the label callers display.
```

For a breaking change, add the migration below the first line.

`changeset version` moves each note into the package's `CHANGELOG.md`, under Major, Minor or Patch Changes. The repository root `CHANGELOG.md` is only an index that links to each library's changelog.

## Release branches

`beta` publishes a snapshot and leaves the changeset in git. `production` and the `release/**` branch of an older major consume the changeset when they version the package. The release branch of the newest major follows `production` and takes no changeset. After `production` publishes, the workflow moves `develop` to the published commit, so the same changeset is released once. When `develop` cannot be fast-forwarded, the workflow opens the `sync/consumed-changesets-*` pull request instead; squash-merge it before the next promotion. The steps are in [Releases](../README.md#releases).
