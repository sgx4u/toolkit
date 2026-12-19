<div align="center">
<h1 align="center">📝 Glossary 📝</h1>

<h3 align="center">The words this project uses, and exactly what each one means.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/WORDS-0891b2?style=for-the-badge&labelColor=353535" alt="Words" />
    <img src="https://img.shields.io/badge/MEANINGS-db2777?style=for-the-badge&labelColor=353535" alt="Meanings" />
</p>
</div>

<br />

> [!NOTE]
> **How to use this file:** list every word with a precise meaning, alphabetically within each group, in one or two sentences. Use the words exactly as written. When a task introduces a word, it adds it here in the same pull request.

<br />

<h2 id="chunk-words">✂️ Chunk words</h2>

- **Chunk** — one piece of a text that fits a token limit, with its `start` and `end` offsets in the input. See [chunk](./brain/modules/chunk/README.md).
- **Heading path** — the titles of the headings a chunk of Markdown starts under, outermost first.
- **Overlap** — the end of one chunk repeated at the start of the next, at most `overlapTokens` tokens.
- **Token** — the unit a language model counts text in. The caller's `countTokens` says how many a text holds.

<br />

<h2 id="contrast-words">🎨 Contrast words</h2>

- **Background** — the color behind the foreground. It must be fully opaque to have a contrast ratio.
- **Contrast ratio** — the WCAG 2.2 number from 1 to 21 that says how far apart two colors are in luminance. See [contrast](./brain/modules/contrast/README.md).
- **Foreground** — the color drawn on top, such as the text. One that is partly see-through is first blended over the background.
- **Level** — a WCAG 2.2 conformance level: `AA` is the minimum contrast and `AAA` the enhanced one.
- **Relative luminance** — how bright a color is by the WCAG 2.2 formula, from 0 for black to 1 for white.
- **Threshold** — the lowest contrast ratio that meets a level for a usage, such as 4.5 for `AA` normal text.
- **Usage** — what the two colors are used for: `normal-text`, `large-text` (at least 18pt, or at least 14pt and bold) or `non-text`.

<br />

<h2 id="verification-words">✅ Verification words</h2>

- **Bar** — what [verification D-003](./brain/modules/verification/README.md#d-003) says a review must meet; a review is done when the bar is met.
- **Checklist** — the short list in [verification](./brain/modules/verification/README.md#checklist) of what "verified" means for a package.
- **Decision line** — a `@decision` line in a function's JSDoc: one sentence that states a deliberate choice about that function. Only the Owner changes one. See [Function documentation](../CONTRIBUTING.md#function-documentation).
- **Declared range** — the inputs a function says it accepts, in its types and JSDoc. It is enforced and never widened without a real caller.
- **Fitted limit** — the size limit of a package entry that [verification D-005](./brain/modules/verification/README.md#d-005) requires: the smallest step of 0.01 kB that leaves at least 2% **Size headroom** over the built size. `pnpm size:fit` writes it, and `check:package` fails on any other limit.
- **Size headroom** — the share of a size limit an entry does not use: (limit − size) ÷ limit.
- **Verified** — a package that meets the [checklist](./brain/modules/verification/README.md#checklist).

<br />

<h2 id="docs-words">🧭 Docs and workflow words</h2>

- **Full checks** — `pnpm tasks`, then `pnpm check`. A task's acceptance line "full checks pass" means both. See [`AGENTS.md`](../AGENTS.md#commands).
- **Generated block** — the **Next up** list or a module's task table, written by `pnpm tasks` (`scripts/task-board.mjs`) between `BEGIN GENERATED` and `END GENERATED` markers. Never edited by hand. See [Generated blocks](./GUIDE.md#generated-blocks).
- **In flight** — a task that has a `task/<module>-T-nnn` branch or an open pull request. In progress means the branch exists with no pull request yet; in review means the pull request is open. See [`AGENTS.md`](../AGENTS.md).
- **Invariant** — a rule no change may break, listed in [`product.md`](./brain/product.md#invariants).
- **Module** — one area of the product, as a folder under `brain/modules/` with a README and its task files. Each library under `packages/` is a top-level module. See [Which layout?](./GUIDE.md#which-layout).
- **Module path** — a module's id: its folder names under `brain/modules/` joined with `/`, such as `array`.
- **Next task** — the Ready task with the lowest number in the first module, in the order the brain lists them, that has one, unless the Owner names a different one. See [the next-task rule](./brain/README.md#next-task-rule).
- **Owner** — the person who makes product decisions and merges pull requests. Agents never decide for the Owner.
- **Public-safe** — free of secrets and of anything sensitive, so safe to publish. Every doc must be. See [Public-safe docs](./GUIDE.md#public-safe-docs).
- **Ready task** — a task with status `todo` whose `depends_on` tasks are all `done`.
- **Sub-module** — a module nested inside another module's folder, listed in the parent's README.
- **Task** — one small piece of work, sized for one session, as a `T-nnn-<slug>.md` file in its module's folder. Its id is `<module path>/T-nnn`. A module's task list is its plan.
