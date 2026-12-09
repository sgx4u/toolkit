<div align="center">
<h1 align="center">💡 Guide 💡</h1>

<h3 align="center">How every file in docs/ is named, shaped, linked and styled, so the folder still looks good in five years.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/NAMING-4f46e5?style=for-the-badge&labelColor=353535" alt="Naming" />
    <img src="https://img.shields.io/badge/FRONTMATTER-0d9488?style=for-the-badge&labelColor=353535" alt="Frontmatter" />
    <img src="https://img.shields.io/badge/STYLE-ea580c?style=for-the-badge&labelColor=353535" alt="Style" />
</p>
</div>

<br />

> [!TIP]
> **How to use this file:** keep it as it is in every project. Read it when you add or change a doc; it is not part of an agent's default context load. Change a rule here first, then apply it to the files.

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Naming and ids](#naming-and-ids)
- [Frontmatter](#frontmatter)
- [Statuses](#statuses)
- [Link, don't copy](#link-dont-copy)
- [Public-safe](#public-safe)
- [Writing voice](#writing-voice)
- [Look and feel](#look-and-feel)
    - [Header](#header)
    - [Badges](#badges)
    - [Status colours](#status-colours)
    - [Body](#body)
    - [Symbols](#symbols)
    - [Formatting](#formatting)

<br />

<h2 id="naming-and-ids">🏷️ Naming and ids</h2>

All file and folder names are lowercase kebab-case, with no spaces.

- **Manual chapter** — file name `<nn>-<title>.md`; `id` none; example `project/03-architecture.md`
- **Plan** — file name `<nnn>-<title>.md`; `id` `P-<nnn>` at the root, `<PKG>-P-<nnn>` in a package folder; example `packages/codemap/plans/001-codemap-package.md` → `CM-P-001`
- **Decision** — file name `<nnn>-<title>.md`; `id` `D-<nnn>` at the root, `<PKG>-D-<nnn>` in a package folder; example `decisions/006-one-map-per-repo-with-required-notes.md` → `D-006`
- **Task** — file name `<nnn>-<title>.md`; `id` `T-<nnn>` at the root, `<PKG>-T-<nnn>` in a package folder; example `packages/codemap/tasks/005-facts-files-and-update.md` → `CM-T-005`
- **Brain area** — file name `<area>.md`; `id` `area:<area>`; example `brain/areas/bookmarks.md` → `area:bookmarks`
- **Graph node** — file name (inside YAML); `id` `<path>#<Decl.path>`; example `src/bookmarks/bookmarks.service.ts#BookmarksService.create`

- `<PKG>` is the package's short upper-case prefix; codemap uses `CM`.
- The number is the order the file was added in its folder. The next file takes the next number, and numbers are never reused, even when a file is cancelled or superseded.
- For tasks, the number is also the **build order**: when two tasks are both ready, the lower number goes first.
- Chapter numbers are the **reading order**. Inserting a chapter renumbers the ones after it and updates the reading list in `project/README.md`.
- A title in a file name may be shortened, but it never changes after the file is created. The frontmatter `title` may be refined.

<br />

<h2 id="frontmatter">🧾 Frontmatter</h2>

Plans, decisions, tasks and brain area notes start with YAML frontmatter. READMEs, this guide, the glossary and manual chapters do not need it. Paths in `links` are relative to `docs/`.

<details>
<summary><b>Task</b></summary>

```yaml
---
id: CM-T-005
title: Search bookmarks by text and tag
type: task
status: todo # todo | done | cancelled
plan: CM-P-001
depends_on: [CM-T-003, CM-T-004]
links:
    - decisions/003-tags-are-normalised.md
    - brain/areas/tags-and-search.md
graph:
    - src/search/search.service.ts#SearchService.search
branch: null # set when work starts, e.g. task/CM-T-005-search
pr: null # set when the pull request is opened
created: 2026-12-02
updated: 2026-12-02
---
```

</details>

<details>
<summary><b>Plan</b></summary>

```yaml
---
id: CM-P-001
title: Save and organise bookmarks
type: plan
status: agreed # proposed | agreed | done | superseded | cancelled
tasks: [CM-T-001, CM-T-002, CM-T-003, CM-T-004, CM-T-005, CM-T-006]
links:
    - decisions/001-api-keys-instead-of-sessions.md
superseded_by: null
created: 2026-11-20
updated: 2026-12-04
---
```

</details>

<details>
<summary><b>Decision</b></summary>

```yaml
---
id: CM-D-003
title: Tags are normalised to lowercase kebab-case
type: decision
status: accepted # proposed | accepted | superseded
decided: 2026-11-28
supersedes: [CM-D-002]
superseded_by: null
links:
    - plans/001-save-and-organise-bookmarks.md
---
```

</details>

<details>
<summary><b>Brain area</b></summary>

```yaml
---
id: area:bookmarks
type: area
code: [src/bookmarks/]
plans: [CM-P-001]
decisions: [CM-D-001]
tasks: [CM-T-003, CM-T-004]
updated: 2026-12-04
---
```

</details>

- `updated` changes on every meaningful edit. `created` and `decided` never change.
- `links` holds every other doc the file leans on. Prefer a link over repeating the content.
- `graph` holds the code graph ids a task touches, so an agent can zoom from a task straight into the code notes.

<br />

<h2 id="statuses">🚦 Statuses</h2>

**Tasks.** Coding agents set these themselves, as described in [`AGENTS.md`](../AGENTS.md).

- `todo` — not started. Ready when every `depends_on` task is `done`.
- `done` — set by the coding agent in the task's own pull request, together with the ticked checklist, so it becomes `done` on `develop` exactly when that pull request merges.

- `cancelled` — will not be built. The task's progress log says why.

On `develop` a task is only ever `todo`, `done` or `cancelled`. **In progress** and **in review** are not written into the file: a `task/CM-T-xxx-…` branch with no pull request means in progress, and an open pull request means in review.

**Plans.** `proposed` → `agreed` → `done`, plus `superseded` when a newer plan replaces it and `cancelled` when the Owner drops it. Plans have no `in-progress`: how far a plan has got shows from its tasks. The agent whose task completes a plan sets it to `done` in that task's own pull request.

**Decisions.** `proposed` → `accepted`, or `superseded` when a newer decision replaces it. An accepted decision is never rewritten; a new decision supersedes it.

**Who decides.** Agents may write plans and decisions only as `proposed`. Only the Owner moves a plan to `agreed` or a decision to `accepted`; an agent never does, even when asked to "just accept it" without the Owner's word.

<br />

<h2 id="link-dont-copy">🔗 Link, don't copy</h2>

A fact lives in one file. A rule's reason lives in its decision, a feature's intent in its plan, the build steps in its task, and a word's meaning in the [glossary](glossary.md). Everything else links there. Copying a paragraph into a second file is how docs go stale.

Code is never copied into docs. Link to the file (and line, if it helps) instead; signatures and types live in the generated [graph facts](packages/codemap/plans/001-codemap-package.md#data-contract).

<br />

<h2 id="public-safe">🔓 Public-safe</h2>

`docs/` and the root agent files are committed, in public repositories too. Nothing in them may be a secret or sensitive: no keys, tokens, passwords, connection strings, private URLs or hostnames, email addresses, phone numbers, local paths or user names. Write "your local clone" instead of a path on one machine. Check the files you changed before every commit that touches docs.

<br />

<h2 id="writing-voice">🍁 Writing voice</h2>

- **Manual (`project/`):** warm, plain English for a newcomer. Short paragraphs, one idea each. Explain why before how. Define a word the first time with a link to the glossary.
- **Brain (`brain/`):** dense and terse. Key–value lines, lists of links and ids, no storytelling. Every line should save an agent a file read.
- **Plans, decisions, tasks:** behaviour, not code. Describe what a user or caller sees, not function names.
- **Glossary words** are used exactly as defined, everywhere, with the same capitalisation.

<br />

<h2 id="look-and-feel">✨ Look and feel</h2>

<h3 id="header">🎩 Header</h3>

Every file opens with a centred header, after the frontmatter if there is one:

```html
<div align="center">
    <h1 align="center">🧭 Title 🧭</h1>

    <h3 align="center">One-line tagline.</h3>

    <p align="center">
        <img
            src="https://img.shields.io/badge/WORD-2563eb?style=for-the-badge&labelColor=353535"
            alt="Word"
        />
    </p>
</div>

<br />
```

- The same icon goes before and after the title.
- The tagline is one sentence.
- The badge row has one to three badges. Plans, decisions and tasks put their status badge last.

<br />

<h3 id="badges">🛡️ Badges</h3>

Badges use the shields style:

```text
https://img.shields.io/badge/<TEXT>-<hex>?style=for-the-badge&labelColor=353535
```

- Upper-case text, spaces as `_`, and a literal hyphen as `--`, so `CM--T--005` reads CM-T-005.
- A single hyphen splits a badge into a grey label and a coloured message: `STATUS_-_DONE` shows **STATUS** on grey next to **DONE** in the status colour. Status and "next" badges use this form.
- In one file, no two badges share a word, and none only repeats the title.
- In one file, any two coloured badges are at least 30° apart in hue. At most one grey badge per file.
- Use badges sparingly: headers only, never inside body text.

<br />

<h3 id="status-colours">🎨 Status colours</h3>

Status badges always use these colours, so a status looks the same in every project.

| Status             | Colour           | Used by                 |
| ------------------ | ---------------- | ----------------------- |
| `todo`, `proposed` | `#6b7280` grey   | tasks, plans, decisions |
| `agreed`           | `#2563eb` blue   | plans                   |
| `done`, `accepted` | `#16a34a` green  | tasks, plans, decisions |
| `superseded`       | `#7c3aed` violet | plans, decisions        |
| `cancelled`        | `#57534e` stone  | tasks                   |

In index tables (the task board and the plan and decision indexes), statuses show as icons instead of badges: ⬜ todo or proposed · 🟢 agreed · 🟡 in progress · 🟠 in review (in-flight work, from the branch or open PR) · ✅ done or accepted · ⚜️ superseded · ⛔️ cancelled.

<br />

<h3 id="body">🧱 Body</h3>

- `h2` headings with an `id` and an icon that fits the section. Icons may vary between files; variety keeps pages lively.
- A `<br />` between `h2` sections.
- A table of contents on any file longer than about four sections.
- Bullet lists for steps and rules, tables for comparisons and indexes, `text` code blocks for trees and flows, `<details>` for long optional material.
- GitHub alerts (`> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`) for the one thing a reader must not miss. At most two per file.
- Leave a section out when it does not apply, rather than writing "N/A".

<br />

<h3 id="symbols">🔣 Symbols</h3>

Use these symbols for these meanings everywhere in `docs/`.

- **Page titles (`h1`):** 🌿 the docs home (`README.md`), 💡 the Guide, 📝 the glossary, 📘 the manual's contents, 🤖 agent rules, 🚀 repo root files, 🧠 the brain, ⚖️ decisions, 🗺️ plans, ✅ the task board, 🕸️ the code graph. Manual chapters and individual plans, decisions and tasks pick an icon that fits the topic.
- **Recurring sections:** 📑 table of contents · 🗂️ index · 📏 rules · 🧭 context · 🔀 options considered · 🌊 consequences · 🎯 problem or goal · 🧩 behaviour or modules · ☑️ acceptance · 📈 progress · 🤝 handoff · 🍁 writing voice and "using this template" notes.
- **Status, in index tables and diagrams:** ⬜ todo or proposed · 🟢 agreed · 🟡 in progress · 🟠 in review · ✅ done or accepted · ⚜️ superseded · ⛔️ cancelled.
- **Checklists:** `- [✔]` for a done item, `- [ ]` for an open one.

<br />

<h3 id="formatting">🧹 Formatting</h3>

- Every file in `docs/` is formatted with the toolkit's root Prettier preset (`@sgx4u/prettier-config`): width 80, double quotes, trailing commas. `docs/` has no Prettier or EditorConfig file of its own.
- Markdown tables are padded so every column lines up in the source. Prettier does this when the table fits in 80 characters.
- In the brain, a long list of rows with many fields may be a bullet list in the form `**item** — field value; field value`, as in the brain's Areas section.
- YAML files indent with spaces and quote strings with double quotes when quoting is needed.
