---
id: open-questions
type: brain-note
updated: 2026-12-10
---

<div align="center">
<h1 align="center">❓ Open Questions ❓</h1>

<h3 align="center">Choices an agent hit that only the Owner can make, each with the default applied meanwhile.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/OWNER_INPUT-d97706?style=for-the-badge&labelColor=353535" alt="Owner input" />
</p>
</div>

<br />

<h2 id="open">🟠 Open</h2>

**Q-001 — How should `packages/codemap/src` be laid out?**

- The toolkit's convention is one folder per function (`src/<name>/<name>.ts`, `.type.ts`, `.test.ts`, `.md`) with every function exported from `src/index.ts`. A command line package has many internal functions that are not public API.
- Default applied: area folders (`cli`, `config`, `extract`, `facts`, `notes`, `check`, `graph`, `viewer`, `docs`, `init`), and inside each one a folder per function in the toolkit's layout. Only functions exported from `src/index.ts` get a `.md` guide. No `internal/` folder.
- Raised by: the plan, 2026-12-10
- Affects: [T-001](../tasks/001-package-skeleton.md) and every later task

**Q-002 — May the viewer's browser test use Playwright?**

- It adds a dev dependency and a Chromium download, but only in an optional script and an optional CI job.
- Default applied: yes. `pnpm test` and the required CI jobs never download a browser.
- Raised by: the plan, 2026-12-10
- Affects: [T-026](../tasks/026-viewer-browser-test.md)

**Q-003 — One `codemap` command with subcommands, or two commands?**

- Default applied: one `codemap` bin with subcommands `update`, `ack`, `check`, `build`, `init` and `docs-check`; the `docs:check` script calls `codemap docs-check`.
- Raised by: the plan, 2026-12-10
- Affects: [T-001](../tasks/001-package-skeleton.md), [T-021](../tasks/021-docs-check-frontmatter.md)

**Q-004 — When only a file's overall hash changed, is that an error or a warning?**

- A file note describes the whole file, so any change inside the file changes its hash. Treating that as an error would fail on every edit.
- Default applied: a stale file note follows the `staleness.body` setting (a warning by default).
- Raised by: the plan, 2026-12-10
- Affects: [T-010](../tasks/010-check-command.md)

**Q-005 — Does TypeScript 7.1 now have a stable API that ts-morph supports?**

- R&D could not confirm this on 10 December 2026. It decides whether the ts-morph pin in [D-002](../decisions/002-facts-come-from-ts-morph.md) is still the right base.
- Default applied: pin ts-morph 28 and re-check before [T-003](../tasks/003-fixture-and-discovery.md) starts. If something better exists, stop and ask instead of switching.
- Raised by: R&D report, 2026-12-10
- Affects: [D-002](../decisions/002-facts-come-from-ts-morph.md), [T-003](../tasks/003-fixture-and-discovery.md)

<br />

<h2 id="answered">✅ Answered</h2>

Nothing answered yet.
