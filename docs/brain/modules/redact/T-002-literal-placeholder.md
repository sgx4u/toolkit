---
id: redact/T-002
title: "Decide what a placeholder already in the text means"
type: task
status: todo
depends_on: [verification/T-003]
links:
    - brain/modules/redact/README.md
    - brain/modules/verification/T-003-behaviour-checks.md
graph: []
branch: null
pr: null
created: 2026-12-12
updated: 2026-12-12
---

<div align="center">
<h1 align="center">🏷️ Decide what a placeholder already in the text means 🏷️</h1>

<h3 align="center">A text that already holds a placeholder does not survive a second turn.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/T--002-0d9488?style=for-the-badge&labelColor=353535" alt="T-002" />
    <img src="https://img.shields.io/badge/REDACT-db2777?style=for-the-badge&labelColor=353535" alt="Module redact" />
    <img src="https://img.shields.io/badge/STATUS_-_TODO-6b7280?style=for-the-badge&labelColor=353535" alt="Status: todo" />
</p>
</div>

<br />

<h2 id="goal">🎯 Goal</h2>

A caller knows what happens to a text that already contains something like `<EMAIL_ADDRESS_1>`, and the property "restore puts back exactly the redacted text, across turns" states that rule and holds at 100 times its usual number of runs.

<br />

<h2 id="scope">📦 Scope</h2>

- **In:** two cases, both with the vault of turn 1 passed to turn 2.
    - The first text is `jane@example.com` and the second is the literal `<EMAIL_ADDRESS_1>`. `redact` leaves the second text as it is, and `restore` turns it into `jane@example.com`.
    - The first text is the literal `<EMAIL_ADDRESS_1>` and the second is `jane@example.com`. The new placeholder is `<EMAIL_ADDRESS_1>`, because the vault does not record that turn 1 held that text. Restoring turn 1 with the later vault gives `jane@example.com`.
- **Out:** the collision check inside one text, which works, and the stream's documented exception.

<br />

<h2 id="files">📁 Files</h2>

- `packages/redact/src/…`, its guides and `packages/redact/src/invariants.property.test.ts`

<br />

<h2 id="acceptance">☑️ Acceptance</h2>

Tick each box only when a test or check proves it.

- [ ] The Owner has chosen one of the options in the Handoff, and the guides of `redact` and `restore` state it.
- [ ] Both cases above are fixed test cases with the chosen result.
- [ ] `pnpm verify:package redact --fuzz` passes with both seeds (V-8).
- [ ] Full checks pass ([definition](../../../../AGENTS.md#commands)).

<br />

<h2 id="docs-to-update">📝 Docs to update</h2>

- [ ] Task status set to `done` in this task's own pull request, with every proven acceptance box ticked
- [ ] The module README's verification status no longer lists this gap

<br />

<h2 id="progress">📈 Progress</h2>

- 2026-12-12 — Found by the calibration run of [verification/T-003](../verification/T-003-behaviour-checks.md), with the committed seed and with seed 1949159967. Not started.
- 2026-12-12 — The Owner deferred this to the finalizing of the package. Do not start it before that. No option is chosen yet, so ask the Owner first.

<br />

<h2 id="handoff">🤝 Handoff</h2>

This needs the Owner's decision before any code:

- **Document it (recommended default).** A placeholder in a text means the vault's value, which is what a chat needs when a model or a user repeats a placeholder. The property then leaves out texts that hold a placeholder. A user who types a placeholder of the same vault gets that value back, so the guide has to say that a vault must not be shared between users.
- **Treat it as text.** `redact` gives a literal placeholder a placeholder of its own, so it round-trips. The vault grows, and a repeated placeholder no longer restores to the value.
