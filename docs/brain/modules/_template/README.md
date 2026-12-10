---
id: module-name
type: module
code: [src/module-name/]
graph: [dir:src/module-name]
updated: YYYY-MM-DD
---

<div align="center">
<h1 align="center">📦 Module Name 📦</h1>

<h3 align="center">One sentence: what this part of the product does.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **Template file.** Copy this folder to `brain/modules/<module>/` (or into a parent module's folder for a sub-module), rename `id` to the module path (`module-name`, or `parent/module-name`), keep the sections that apply, and delete the ones that do not. Sub-modules use the badge `SUB--MODULE` in green (`16a34a`). Folders that start with `_` are skipped by tools.

<br />

<h2 id="goal">🎯 Goal</h2>

One or two sentences: what someone can do once this module is built, and why it matters.

1. A behaviour someone could test, as a numbered statement. Tasks cite these numbers.
2. Another behaviour.

**Out of scope:** what this module deliberately does not cover.
**Done when:** the proof, such as end-to-end tests and the manual chapters that describe it.

<br />

<h2 id="sub-modules">📦 Sub-modules</h2>

In the order the next-task rule searches them, after this module's own tasks:

- `module-name/sub-module` — what it covers. Once its README exists, link the name to `./sub-module/README.md`.

<br />

<h2 id="code">🧩 Code</h2>

```text
src/module-name/module-name.service.ts    #ModuleNameService.method   what it does
```

<br />

<h2 id="rules">📏 Rules</h2>

- A rule an agent needs before touching this module's code.
- Invariants that apply here: I-n → [product](../../product.md#invariants).
- ⚠️ A gotcha that costs time when missed.

<br />

<h2 id="decisions">⚖️ Decisions</h2>

Decisions only this module is affected by. A repo-wide decision goes in [`product.md`](../../product.md#decisions). A decision the Owner already agreed to is written `accepted`, with the date and a short quote of the Owner's words; only an undecided choice is written `proposed`. Only the Owner accepts.

<h3 id="d-001">⚖️ D-001 · The decision as a short statement</h3>

<img src="https://img.shields.io/badge/STATUS_-_PROPOSED-6b7280?style=for-the-badge&labelColor=353535" alt="Status: proposed" /> proposed YYYY-MM-DD, waiting for the Owner

**Context.** The situation and the constraint that forces a choice, in two or three sentences.

**Decision.** What we will do, stated as a rule someone can follow.

**Options.**

- **Option A** — chosen. Why it wins.
- **Option B** — rejected. Why it loses.

**Consequences.**

- What becomes easier, what becomes harder, and which tasks this changes.

<br />

<h2 id="open-questions">❓ Open questions</h2>

- 🟠 **Q-001 — The question only the Owner can answer?** Raised by `module-name/T-001` on YYYY-MM-DD. Default applied: the safest choice, until the Owner answers.

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->
<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/`
