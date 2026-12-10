<div align="center">
<h1 align="center">📘 The Toolkit Manuals 📘</h1>

<h3 align="center">One manual per package, each a numbered series you read in order.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/START_HERE-2563eb?style=for-the-badge&labelColor=353535" alt="Start here" />
    <img src="https://img.shields.io/badge/16_PACKAGE_MANUALS-16a34a?style=for-the-badge&labelColor=353535" alt="16 package manuals" />
</p>
</div>

<br />

> [!NOTE]
> **How to use this folder:** keep this file's list of package manuals in step with the folders. The manual describes each package **as it is today**; the task files in [`brain/modules/`](../brain/README.md) keep the history. Chapters about the whole repository would sit directly here, under a reading order; there are none yet.

<br />

<h2 id="welcome">👋 Welcome</h2>

The toolkit is a monorepo of small typed packages. Each package gets its own manual in `project/<pkg>/`, written for a newcomer and in plain words. The package READMEs have the install steps and the full function lists, and [CONTRIBUTING.md](../../CONTRIBUTING.md) has the rules for contributors.

<br />

<h2 id="package-manuals">📦 Package manuals</h2>

- [`@sgx4u/codemap`](./codemap/README.md) — a drill-down map of a repository that stays honest in CI, and a check for the docs folder. No chapters yet; they are written while the package is built.
- [`@sgx4u/array`](./array/README.md) — Immutable array helpers for everyday data work.
- [`@sgx4u/boolean`](./boolean/README.md) — Parses, formats, and combines boolean values.
- [`@sgx4u/chunk`](./chunk/README.md) — Splits text and Markdown into token-bounded chunks and trims Markdown to a token budget.
- [`@sgx4u/contrast`](./contrast/README.md) — WCAG 2.2 contrast ratios between two CSS colors.
- [`@sgx4u/date-time`](./date-time/README.md) — Dates, durations, intervals, business time, holidays, time zones, recurrence, cron, and English date phrases.
- [`@sgx4u/india`](./india/README.md) — Validates and parses Indian identifiers and formats.
- [`@sgx4u/llm-json`](./llm-json/README.md) — Pulls JSON out of LLM output, repairs it, parses truncated JSON, and validates it.
- [`@sgx4u/number`](./number/README.md) — Checks, parses, rounds, formats, and compares numbers.
- [`@sgx4u/object`](./object/README.md) — Immutable object utilities for paths, merge, clone, equality, and safe JSON.
- [`@sgx4u/redact`](./redact/README.md) — Finds personal data and secrets in text and swaps them for reversible placeholders.
- [`@sgx4u/retry`](./retry/README.md) — Retries async work with backoff, honors Retry-After, and limits call rate.
- [`@sgx4u/sanitize`](./sanitize/README.md) — Removes everything but an allowlist from untrusted HTML, without a DOM.
- [`@sgx4u/string`](./string/README.md) — Grapheme-safe string helpers with no runtime dependencies.
- [`@sgx4u/to-markdown`](./to-markdown/README.md) — Converts HTML to clean Markdown for LLM prompts and RAG.
- [`@sgx4u/tool-schema`](./tool-schema/README.md) — Turns one JSON Schema into one a model provider will accept for tools.
- [`@sgx4u/unicode-guard`](./unicode-guard/README.md) — Finds, reveals, and strips hidden Unicode, and detects confusable and mixed-script text.

<br />

<h2 id="after-the-manual">🔭 After the manual</h2>

- The [glossary](../glossary.md) defines every word with a special meaning.
- The [brain](../brain/README.md#next-up) shows what is being built now and what comes next, module by module.
