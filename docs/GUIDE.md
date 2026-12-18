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
> **How to use this file:** read it when you add or change a doc; it is not part of an agent's default context load. Change a rule here first, then apply it to the files.

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Which layout?](#which-layout)
- [Public-safe docs](#public-safe-docs)
- [Naming and ids](#naming-and-ids)
- [Frontmatter](#frontmatter)
- [Decisions and questions](#decisions-and-questions)
- [Statuses](#statuses)
- [Generated blocks](#generated-blocks)
- [Link, don't copy](#link-dont-copy)
- [Writing voice](#writing-voice)
- [Look and feel](#look-and-feel)
    - [Header](#header)
    - [Badges](#badges)
    - [Status colours](#status-colours)
    - [Body](#body)
    - [Symbols](#symbols)
    - [Formatting](#formatting)

<br />

<h2 id="which-layout">🧭 Which layout?</h2>

Pick one layout when the docs are set up. Both keep a single `docs/` at the repo root with the same two folders: `project/` (the manual) and `brain/` (`README.md`, `product.md` and `modules/`).

- 📦 **Single-package layout** — the repo holds one app or one package, or ships as a single deployable. **Modules are the app's own areas**, such as `api` and `bookmarks` in the Shelf example. The manual's chapters sit directly in `project/`.
- 🏢 **Monorepo layout** — the repo is a workspace with more than one package or app (`pnpm-workspace.yaml`, a `packages/` or `apps/` folder, Turborepo or Nx). **Each package is a top-level module** (`brain/modules/<pkg>/`), with its own sub-modules and task files. **Each package's manual** is its own numbered series in `project/<pkg>/`; chapters about the whole repo stay directly in `project/`. Everything repo-wide stays single: `product.md`, repo-wide decisions and the glossary.

```text
docs/                                   a monorepo
├── project/
│   ├── README.md                       repo-wide chapters, then a "Package manuals" list
│   ├── 01-how-the-repo-works.md
│   ├── api/                            the api package's manual: README.md, 01-….md
│   └── web/
├── brain/
│   ├── README.md
│   ├── product.md
│   └── modules/
│       ├── api/                        a package is a top-level module
│       │   ├── README.md
│       │   ├── T-001-….md
│       │   └── auth/                   a sub-module
│       └── web/
```

- A task that spans packages belongs to the module that owns most of the change. The other modules' work it needs goes in `depends_on`.
- A package's own `README.md` for npm stays in the package's code folder. Docs never live inside the code tree, so they are never published by accident.

**Quick check.** From the repo root, list every folder under `packages/` or `apps/` that holds its own `package.json`. The command works in PowerShell, cmd and bash:

```sh
node -e "const fs=require('fs');for(const r of['packages','apps'])if(fs.existsSync(r))for(const d of fs.readdirSync(r))if(fs.existsSync(r+'/'+d+'/package.json'))console.log(r+'/'+d)"
```

- **Two or more** such package or app folders → **monorepo layout**.
- The command reads `packages/` and `apps/` only. A workspace that keeps more packages in another folder, such as shared presets under `config/`, is a monorepo too; those tooling packages are not modules.
- **None or one**, and no other workspace package → **single-package layout**. A `pnpm-workspace.yaml` alone does not decide it: a single app can have one for pnpm settings.
- Still unclear? Ask the Owner before creating any docs folder.

**When a single-package repo becomes a monorepo:**

1. Finish or merge the open task pull requests first, because the move renames branches and ids.
2. Create `brain/modules/<pkg>/` for the existing package, move all its modules inside as sub-modules (`bookmarks` → `<pkg>/bookmarks`), and write the package's README, listing them in order.
3. Add the path prefix to every moved id and branch (`bookmarks/T-001` → `<pkg>/bookmarks/T-001`, `task/bookmarks-T-001` → `task/<pkg>-bookmarks-T-001`), in `depends_on`, `links`, READMEs, the manual and the glossary.
4. Move the manual's chapters into `project/<pkg>/`, keep the chapters about the whole repo in `project/`, and add a **Package manuals** list to `project/README.md`.
5. Add a module for each new package, and list every top-level module, in order, under **Modules** in `brain/README.md`.
6. Fix the links, run `pnpm tasks` to regenerate the generated blocks, then run the [checks](./README.md#checks).

<br />

<h2 id="public-safe-docs">🛡️ Public-safe docs</h2>

`docs/` and the root `AGENTS.md`, `CLAUDE.md` and `GEMINI.md` are always committed, in private repos and public repos alike. Because a private repo can become public, **no doc may contain secrets or sensitive information**. Everything in docs must be safe to publish.

**Not allowed in any doc** (including `AGENTS.md`, the brain, module READMEs, tasks, decisions and examples):

- 🔑 API keys, tokens, passwords, and any other credential, even an expired one.
- 🔌 Connection strings, private URLs and internal hostnames.
- 📧 Email addresses and phone numbers.
- 👥 Customer or user data, and private business figures such as revenue, costs or pricing that is not public.
- 📄 Anything copied from a `.env` file or from a secret store.

**What to do instead:**

- Refer to the **name** of an environment variable (`MONGODB_URI`), never its value.
- Use an obvious placeholder such as `<api-key>` or `https://example.com`.
- Describe the thing without values: "the staging database", "the Owner's email".

**Agents:** before every commit that touches docs or the agent files, read the changed lines and check them against this list. If something sensitive is there, replace it as above before committing. If you are not sure whether something is sensitive, leave it out and ask the Owner.

<br />

<h2 id="naming-and-ids">🏷️ Naming and ids</h2>

All file and folder names are lowercase kebab-case, with no spaces. The exceptions are `README.md`, `GUIDE.md` and the `T-<nnn>-` prefix of task files.

- **Manual chapter** — file name `<nn>-<title>.md`; `id` none; example `project/03-architecture.md`
- **Module** — folder `brain/modules/<module>/` holding a `README.md`; `id` is the module path; example `bookmarks/tags`
- **Task** — file name `T-<nnn>-<title>.md` in its module's folder; `id` `<module path>/T-<nnn>`; example `brain/modules/bookmarks/tags/T-001-tags-on-bookmarks.md` → `bookmarks/tags/T-001`
- **Decision** — a section of a module README, anchor `d-<nnn>`; `id` `<module path>/D-<nnn>`; example `bookmarks/tags/D-002`. A repo-wide decision is a section of `product.md`, with the bare id `D-<nnn>`.
- **Open question** — a bullet in a module README or in `product.md`; `id` `<module path>/Q-<nnn>`, or the bare `Q-<nnn>` in `product.md`
- **Invariant** — a bullet in `product.md`; `id` `I-<n>`

- Numbers count per module (per `product.md` for repo-wide ids). The next item takes the next number, and numbers are never reused, even when an item is cancelled or superseded.
- For tasks, the number is also the **build order**: when two tasks in a module are both ready, the lower number goes first. Module order is set under **Modules** in [`brain/README.md`](./brain/README.md#modules), and sub-module order in the parent module's README.
- Inside its own module a file may write the short id (`D-002`); anywhere else, write the full id (`bookmarks/tags/D-002`).
- A task's branch is `task/<module path, with - for each />-T-<nnn>`, such as `task/bookmarks-tags-T-001`. There is no slug, because the id is already unique.
- Chapter numbers are the **reading order**. Inserting a chapter renumbers the ones after it and updates the reading list in [`project/README.md`](./project/README.md).
- A title in a file name may be shortened, but it never changes after the file is created. The frontmatter `title` may be refined.

<br />

<h2 id="frontmatter">🧾 Frontmatter</h2>

Tasks, module READMEs, `product.md` and `brain/README.md` start with YAML frontmatter. The other READMEs, this guide, the glossary and manual chapters do not need it. Paths in `links` are relative to `docs/`.

<details>
<summary><b>Task</b></summary>

```yaml
---
id: bookmarks/tags/T-002
title: Search by text and tag
type: task
status: todo
depends_on: [bookmarks/T-001, bookmarks/tags/T-001]
links:
    - brain/modules/bookmarks/tags/README.md
    - brain/product.md
branch: null # set when work starts, e.g. task/bookmarks-tags-T-002
created: 2026-11-28
updated: 2026-11-28
---
```

</details>

<details>
<summary><b>Module</b></summary>

```yaml
---
id: bookmarks/tags
type: module
code: [src/bookmarks/tags.ts, src/search/]
updated: 2026-12-04
---
```

</details>

<details>
<summary><b>Product and brain entry</b></summary>

```yaml
---
id: product # brain for brain/README.md
type: product # brain-entry for brain/README.md
updated: 2026-12-04
---
```

</details>

- `updated` changes on every meaningful edit. `created` never changes.
- `links` holds every other doc the file leans on. Prefer a link over repeating the content.
- A task's `id` and its module path must match its file's place, and every `depends_on` id must be a task that exists.

<br />

<h2 id="decisions-and-questions">⚖️ Decisions and questions</h2>

A decision is a section, not a file. It lives in the README of the module it affects, or in `product.md` when it affects the whole repo. Every decision section has the same shape: a heading with an anchor id, a status line with its badge, and four short parts.

```html
<h3 id="d-002">🔡 D-002 · Tags are normalised to lowercase kebab-case</h3>

<img
    src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535"
    alt="Status: accepted"
/>
decided 2026-11-28 · supersedes [D-001](#d-001) **Context.** The situation and
the constraint that forces a choice. **Decision.** What we will do, as a rule
someone can follow. **Options.** What was chosen and what lost, each with the
reason. **Consequences.** What becomes easier or harder, and which tasks it
changes.
```

- The badge text and its `alt` carry the status: `proposed`, `accepted`, `superseded` or `cancelled`. The line after the badge says when it was decided (or proposed) and what it supersedes or is superseded by.
- A superseded decision keeps its section and its text; only its status line changes.
- An open question is one bullet in **Open questions**: `🟠 **Q-001 — the question?** raised by, date, default applied`. When the Owner answers, it becomes `✅` with the answer and where it is recorded.

<br />

<h2 id="statuses">🚦 Statuses</h2>

**Tasks.** Coding agents set these themselves, as described in [`AGENTS.md`](../AGENTS.md).

- `todo` — not started. Ready when every `depends_on` task is `done`.
- `done` — set by the coding agent in the task's own pull request, together with the ticked checklist, so it becomes `done` on `develop` exactly when that pull request merges.
- `cancelled` — will not be built. The task's progress log says why.

On `develop` a task is only ever `todo`, `done` or `cancelled`. **In progress** and **in review** are not written into the file: a `task/<module>-T-nnn` branch with no pull request means in progress, and an open pull request means in review.

**Decisions.** `proposed` → `accepted`, or `superseded` when a newer decision replaces it, or `cancelled` when the Owner drops it. An accepted decision is never rewritten; a new decision supersedes it.

**Modules have no status.** How far a module has got shows from its task table: it is finished when every task in it is `done` or `cancelled`.

**Who decides.** Only the Owner accepts a decision; an agent never accepts one on its own, and "do this task" is not acceptance. When the Owner already agreed to a decision in the conversation, the agent writes it `accepted`, and its status line carries the date and a short quote of the Owner's words: `decided YYYY-MM-DD, accepted by the Owner: "…"`. Only a choice the Owner has not agreed to is written `proposed`, `waiting for the Owner`. An `accepted` decision is final: build on it without asking again. Only the Owner moves a decision to `cancelled` and answers an open question.

<br />

<h2 id="generated-blocks">🤖 Generated blocks</h2>

The **Next up** list in `brain/README.md` and the task table in every module README are generated from the task files by `pnpm tasks`. Each sits between two markers, and the first line inside says not to edit it:

```md
<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm tasks` -->

> 🤖 Generated from the task files by `pnpm tasks`. Do not edit by hand.

…

<!-- END GENERATED tasks -->
```

- The names are `next-up` and `tasks`. Never rename a marker, and never write outside them.
- The task files are the source of truth. Agents change a task's frontmatter, run the generator, and commit both; they never maintain a board by hand.
- A project without the generator yet leaves the blocks as they are. Nobody patches them by hand.

<br />

<h2 id="link-dont-copy">🔗 Link, don't copy</h2>

A fact lives in one place. A rule's reason lives in its decision section, a module's intent in its Goal, the build steps in its task, and a word's meaning in the [glossary](./glossary.md). Everything else links there. Copying a paragraph into a second file is how docs go stale.

Code is never copied into docs. Link to the file (and line, if it helps) instead; signatures and types live in the source and in each function's JSDoc.

<br />

<h2 id="writing-voice">🍁 Writing voice</h2>

- **Manual (`project/`):** warm, plain English for a newcomer. Short paragraphs, one idea each. Explain why before how. Define a word the first time with a link to the glossary.
- **Brain (`brain/`):** dense and terse. Key–value lines, lists of links and ids, no storytelling. Every line should save an agent a file read.
- **Module goals, decisions, tasks:** behaviour, not code. Describe what a user or caller sees, not function names.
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
- The badge row has one to three badges. Tasks put their status badge last.

<br />

<h3 id="badges">🛡️ Badges</h3>

Badges use the shields style:

```text
https://img.shields.io/badge/<TEXT>-<hex>?style=for-the-badge&labelColor=353535
```

- Upper-case text, spaces as `_`, and a literal hyphen as `--`, so `T--005` reads T-005. A module's path is written with `_` for the slash (`BOOKMARKS_TAGS`).
- A single hyphen splits a badge into a grey label and a coloured message: `STATUS_-_DONE` shows **STATUS** on grey next to **DONE** in the status colour. Status and "next" badges use this form.
- In one file, no two badges share a word, and none only repeats the title.
- In one file, any two coloured badges are at least 30° apart in hue. At most one grey badge per file.
- Use badges sparingly: headers only, plus the one status badge under each decision heading. Never inside other body text.

<br />

<h3 id="status-colours">🎨 Status colours</h3>

Status badges always use these colours, so a status looks the same in every project.

| Status             | Colour           | Used by          |
| ------------------ | ---------------- | ---------------- |
| `todo`, `proposed` | `#6b7280` grey   | tasks, decisions |
| `done`, `accepted` | `#16a34a` green  | tasks, decisions |
| `superseded`       | `#7c3aed` violet | decisions        |
| `cancelled`        | `#57534e` stone  | tasks, decisions |

In the generated tables and the Next up list, a task's status shows as an icon instead of a badge: ⬜ todo · 🟢 ready (a `todo` task whose dependencies are all `done`) · ✅ done · ⛔️ cancelled. Work in flight has no icon there, because the board is written from the task files and a branch or an open pull request is not in them. In hand-written lists and diagrams, ⬜ also marks a proposed decision, ✅ an accepted one, ⚜️ a superseded one, 🟡 work in progress and 🟠 work in review or an open question.

<br />

<h3 id="body">🧱 Body</h3>

- `h2` headings with an `id` and an icon that fits the section. Icons may vary between files; variety keeps pages lively.
- A `<br />` between `h2` sections.
- A table of contents on any file longer than about four sections.
- A table has at most three columns. Data that needs more is a list with one item per row, a heading per item, or two smaller tables, because wide tables are hard to read on the website and in the editor.
- Bullet lists for steps and rules, tables for comparisons and indexes, `text` code blocks for trees and flows, `<details>` for long optional material.
- GitHub alerts (`> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`) for the one thing a reader must not miss. At most two per file.
- Leave a section out when it does not apply, rather than writing "N/A".

<br />

<h3 id="symbols">🔣 Symbols</h3>

Use these symbols for these meanings everywhere in `docs/`.

- **Page titles (`h1`):** 🌿 the docs home (`README.md`), 💡 the Guide, 📝 the glossary, 📘 the manual's contents, 🤖 agent rules, 🚀 repo root files, 🧠 the brain, 🧩 the product and 📦 every module and sub-module. Manual chapters and individual tasks pick an icon that fits the topic.
- **Recurring sections:** 📑 table of contents · 🗂️ index · 📏 rules · 🛡️ invariants · ⚖️ decisions · ❓ open questions · 📦 sub-modules and scope · 🎯 goal · 🧩 code or behaviour · 📁 files · ☑️ acceptance · ✅ the generated task table · 🔎 reading order · 📈 progress · 🤝 handoff · 🍁 writing voice and "using this template" notes.
- **Status:** ⬜ todo or proposed · 🟢 ready · ✅ done or accepted · ⚜️ superseded · ⛔️ cancelled in generated tables; diagrams and hand-written lists also use 🟡 in progress and 🟠 in review or an open question.
- **Checklists:** tick a done item as `- [✔]` (U+2714, a heavy check mark), and leave an open one as `- [ ]`. Never write `- [x]` or `- [X]`, which GitHub also renders as ticked.

<br />

<h3 id="formatting">🧹 Formatting</h3>

- Every file in `docs/` is formatted with the toolkit's root Prettier preset (`@sgx4u/prettier-config`): width 80, double quotes. `docs/` has no Prettier or EditorConfig file of its own; never add one, because a duplicate drifts.
- Markdown tables are padded so every column lines up in the source. Prettier does this when the table fits in the configured print width.
- A long list of rows with many fields may be a bullet list in the form `**item** — field value; field value`, as in the Sub-modules and Open questions sections.
