<div align="center">
<h1 align="center">🚀 Branches and Releases 🚀</h1>

<h3 align="center">Where work lands, how a version reaches npm, and the GitHub settings the workflows rely on.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_3/3-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 3 of 3" />
    <img src="https://img.shields.io/badge/REPOSITORY-16a34a?style=for-the-badge&labelColor=353535" alt="Repository" />
</p>
</div>

<br />

> [!IMPORTANT]
> **`@sgx4u/array` is published.** The first `1.0.0` of each library is published by the Owner from a laptop, and every later version goes through `release.yml`. Agents never publish, tag, bump a version or edit `release.yml`.

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Branches](#branches)
- [Versions](#versions)
- [Changesets](#changesets)
- [How a release publishes](#publishing)
- [GitHub settings](#github-settings)

<br />

<h2 id="branches">🌿 Branches</h2>

- **`develop`** — the default branch and stable integration line; it never publishes.
    - Pull requests are squash-merged.
- **`beta`** — experiments; it may run ahead of `develop`.
    - Features are squash-merged, syncs use a merge commit.
    - Publishes the `beta` dist-tag, as uncommitted snapshots.
- **`production`** — stable releases, promoted from `develop` with a rebase merge.
    - Publishes `latest`.
- **`release/<package>/v<major>`** — the release branch of one major of one library, such as `release/array/v1`.
    - While that major is the newest, the branch follows `production`: it holds the newest release of the major and takes no pull request.
    - Once a newer major is out, it takes patch and minor fixes for its own major. Pull requests are squash-merged.
    - Publishes `latest-v<major>`, such as `latest-v1`.

- **Linear history** is required on `develop`, `production` and `release/**`, and left off `beta` so a sync merge commit can land.
- **Keeping `beta` in sync:** merge `develop` into `beta` with a merge commit after a security fix and on a regular cadence. A squash would drop `develop` from `beta`'s ancestry, and the next sync would replay the same commits. On a conflict, keep the `develop` side. The commands are in the [README](../../README.md#keeping-beta-in-sync).
- **Graduating an experiment:** squash it into `beta` for a snapshot, then rebase the feature branch onto `develop` and open a pull request from it. Never graduate from `beta` itself, because `beta` also holds unfinished experiments.

<br />

<h2 id="versions">🔢 Versions</h2>

- Packages follow semantic versioning, so a breaking change needs a new major.
- A **beta snapshot** is made by `changeset version --snapshot beta`: the next version the pending changesets would produce, then `beta` and a timestamp, such as `1.1.0-beta-1797033600000`. It is never committed.
- **Changesets pre mode is not used.** It commits `.changeset/pre.json` and prerelease versions on `beta`, and a graduation or a mistaken merge would carry them through `develop` into `production`, which would then publish a prerelease as `latest`.

<br />

<h2 id="changesets">📝 Changesets</h2>

A pull request that changes what a caller of a released library can notice adds a changeset with `pnpm changeset`. A library before its first release gets none, and the generator writes none for a new package. The format is in [`.changeset/README.md`](../../.changeset/README.md).

<br />

<h2 id="publishing">📦 How a release publishes</h2>

Pushes to `beta`, `production` and `release/**` run `.github/workflows/release.yml`. Only libraries under `packages/` publish.

1. **`production`:** the release GitHub App opens a **Version Packages** pull request (`changeset version`). Merging it runs `changeset publish`, which publishes `latest` from the `release` environment with npm trusted publishing (OIDC) and provenance, and creates GitHub releases and tags.
2. Then the workflow opens `sync/consumed-changesets-<sha>` into `develop`, which only deletes the changesets `production` consumed. Squash-merge it before the next promotion, so a changeset is released once. Its head is a new branch, not `production`, because `develop` squash-merges and never records `production` as an ancestor.
3. Then the `sync-release-branches` job moves the release branch of every published library to the published commit, with a fast-forward push by the release GitHub App. A library's first version of a new major creates `release/<package>/v<major>`, and the branch of the major before it stays at that major's last release.
4. **`release/<package>/v<major>`** of an older major works like `production`: a pull request with a changeset lands, the Version Packages pull request follows, and merging it publishes with the dist-tag `latest-v<major>`. npm allows any unused version at any time, so `1.x` and `2.x` fixes can ship after `3.0.0`. A dist-tag cannot be a version range, and `v1` is one, which is why the tag is `latest-v1`.
5. **`beta`** publishes snapshots from its own job with `contents: read`.

`scripts/release-line.mjs` holds the branch and dist-tag names. The package README links to the library's files on its release branch, so the npm page of a version shows the code of that major; `pnpm functions` writes those links, and the Version Packages pull request rewrites them when the major changes (`pnpm version-packages`).

Rules that keep this safe:

- **No `NPM_TOKEN` and no `registry-url`.** Either writes an empty `_authToken`, and npm then skips the trusted publisher.
- **No `provenance` in a library's `publishConfig`.** npm refuses `--provenance` outside a supported CI provider, which would break the first publish from a laptop; the workflow gets provenance through trusted publishing.
- **Never rename `release.yml`**; the npm trusted publisher is bound to that file name and the `release` environment.
- **A release branch that follows `production` never versions or publishes, and takes no changeset.** A changeset there would publish the newest major from the wrong branch and split the two, and the next sync would be refused. On such a branch the `select-mode` job selects nothing, and it fails a push that brings a changeset ([D-002](../brain/product.md#d-002)).
- Versioning and publishing are separate jobs, so the App token and the npm OIDC token never share a job. Release jobs cannot be cancelled by a later push.
- **The first `1.0.0`** of each library is published from a laptop with npm 11.5.1 or newer, then `npm trust github` attaches the trusted publisher for later versions, and the Owner pushes its tag and its `release/<package>/v1` branch. The steps are in the [README](../../README.md#first-release-of-a-library).

<br />

<h2 id="github-settings">⚙️ GitHub settings</h2>

These settings live in GitHub, not in git, and the workflows depend on them:

- **Repository name** `sgx4u/toolkit`: every release job checks it, and the npm trusted publishers name it.
- **Rulesets** on `develop`, `production`, `beta` and `release/**`, requiring `ci / lint-and-typecheck`, `ci / test` and `ci / build-and-check-packages`, with linear history on all but `beta`; squash merge for pull requests and rebase for the promotion. On `production` and `release/**` the checks are not required on the commit a branch is created at. On `release/**` the release GitHub App is a bypass actor, so the sync can push without a pull request. The App has the Contents, Pull requests and Workflows permissions; the last one lets the sync move a release branch to a commit that changes a workflow file.
- **Environment** `release`, the release GitHub App (variable `RELEASE_APP_ID`, secret `RELEASE_APP_PRIVATE_KEY`), and for the optional Turborepo remote cache the secrets `TURBO_TOKEN` and `TURBO_REMOTE_CACHE_SIGNATURE_KEY` and the variable `TURBO_TEAM` (CI runs without it).
- **Code scanning** (CodeQL default setup off, the workflow on) and Dependabot.

<br />

<p align="center">
    <a href="./02-checks-and-ci.md">← Previous: Checks and CI</a>
    &nbsp;&middot;&nbsp;
    <a href="./README.md">↑ Contents</a>
</p>
