---
id: codemap/viewer/T-006
title: A real browser opens the view
type: task
status: todo
depends_on: [codemap/viewer/T-005, codemap/cli/T-003]
links:
    - brain/modules/codemap/viewer/README.md
graph: []
branch: null
pr: null
created: 2026-12-10
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🌐 A Real Browser Opens the View 🌐</h1>

<h3 align="center">A headless browser opens `index.html` from disk and proves the drill-down, search and dialogs work, with no network.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--006-0d9488?style=for-the-badge&labelColor=353535" alt="T-006" />
    <img src="https://img.shields.io/badge/CODEMAP_VIEWER-db2777?style=for-the-badge&labelColor=353535" alt="Module codemap/viewer" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

[codemap/viewer Goal](./README.md#goal) 6. Unit tests prove the pieces; this proves they work together in a browser, from `file://`. The tool is Playwright, settled in [codemap/viewer/Q-001](README.md#open-questions).

<br />

<h2 id="scope">📦 Scope</h2>

- **In:**
    - A `test:e2e` script (not part of `pnpm test`) that builds the fixture view and drives it with Playwright's Chromium.
    - Checks: the page loads with no failed or external requests and no console errors; the root layer shows the expected nodes; double-click opens a folder, then a file, then a function; the breadcrumb and Back go up; search finds a rule's word; the callers dialog opens and closes with Escape.
    - A screenshot of the fixture's file layer saved as a CI artifact.
    - An optional CI job `codemap-viewer` (not a required check) that installs Chromium and runs the script.
- **Out:** Visual regression testing; screenshots are for people to look at.

<br />

<h2 id="files">📁 Files</h2>

Expected files and folders. Names may change inside the source layout settled in [codemap/Q-001](../README.md#open-questions); the scope may not.

- `packages/codemap/e2e/` (the Playwright test and its helper), `packages/codemap/playwright.config.ts`
- `packages/codemap/package.json` (a dev dependency and the `test:e2e` script), `.github/workflows/ci.yml` (the optional job), `pnpm-workspace.yaml`, `pnpm-lock.yaml`

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] `pnpm --filter @sgx4u/codemap test:e2e` passes locally and in the optional CI job.
- [ ] The test fails when `index.html` makes any network request (a deliberately injected `fetch` is caught in a throwaway run).
- [ ] The run leaves a screenshot in the CI artifacts.
- [ ] `pnpm test` and the required CI jobs do not download a browser.
- [ ] The workflow change follows the repository's existing rules: action versions pinned by commit like the other jobs, and minimum permissions.
- [ ] Full checks pass ([definition](../../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked, and the module README if its goal, rules or decisions changed
- [ ] Generated blocks refreshed with `pnpm codemap`, never edited by hand (skip until codemap/T-001 wires it)
- [ ] Package README: how the viewer is tested
- [ ] Graph notes for every id `pnpm codemap` lists (from codemap/T-001 on; skip before then)
- [ ] Glossary, or a decision written as `proposed`, if this task touched them

<br />

<h2 id="progress">📈 Progress</h2>

Not started yet.

<br />

<h2 id="handoff">🤝 Handoff</h2>

Nothing yet.
