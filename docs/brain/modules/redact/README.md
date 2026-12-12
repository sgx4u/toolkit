---
id: redact
type: module
code: [packages/redact/]
graph: [dir:packages/redact]
updated: 2026-12-10
---

<div align="center">
<h1 align="center">🕶️ Redact 🕶️</h1>

<h3 align="center">Finds personal data and secrets in text and swaps them for reversible placeholders.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
    <img src="https://img.shields.io/badge/VERIFIED-16a34a?style=for-the-badge&labelColor=353535" alt="Verified" />
</p>
</div>

<br />

> [!NOTE]
> **Written from the code, the README and `FUNCTIONS.md` on 2026-12-10.** Published as a library; nothing is released yet (version 0.0.0). The package's own README and `FUNCTIONS.md` list every function; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/redact`](../../../project/redact/README.md).

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Goal](#goal)
- [Code](#code)
- [Rules](#rules)
- [Decisions](#decisions)
- [Verification status](#verification)
- [History](#history)
- [Tasks](#tasks)
- [Zoom](#zoom)

<br />

<h2 id="goal">🎯 Goal</h2>

Callers keep personal data and secrets out of prompts and logs, then put the originals back into the model's reply.

1. `redact` swaps each detected value for a placeholder such as `<EMAIL_ADDRESS_1>` and returns a vault; `restore` puts the originals back; `style: "mask"` is one-way and records nothing.
2. Each detector pairs a pattern with a validator from the toolkit's own packages (Luhn from `@sgx4u/string`, Verhoeff from `@sgx4u/india`), so a number that fails its check digit is not redacted.
3. Detection is deterministic and runs in linear time; there is no model, and no name or address detection unless a custom detector adds it.
4. `./stream` redacts and restores across chunk boundaries, holding back no more than `maximumHeldLength` characters.
5. The vault holds the original values: callers store, expire and delete it with the same care, and never send it to a model.

**Out of scope:** Name and address detection; machine-learning detection.
**Done when:** the checklist in [verification](../verification/README.md#checklist) passed on 2026-12-03, and the manual in [`project/redact`](../../../project/redact/README.md) matches the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/redact/package.json      name @sgx4u/redact, exports, scripts
packages/redact/src/              one folder per function: <name>.ts, <name>.type.ts, <name>.test.ts, <name>.md
packages/redact/FUNCTIONS.md      one row per export, with a link to its guide
packages/redact/README.md         what it is, install, usage and the full list of exports
packages/redact/vitest.config.ts  tests and the coverage threshold
packages/redact/tsdown.config.ts  the build
```

Entry points (`exports` in `package.json`):

- `@sgx4u/redact` — `redact`, `restore`, `createRedactor` and the detectors (email, card, Aadhaar, PAN, UPI, IP address, phone numbers by country, API keys and tokens, private keys).
- `@sgx4u/redact/stream` — `createRedactionStream` and `createRestorationStream`.

Areas of the code, as they appear in the README: Redact and restore, Streams, Detectors, Custom detectors.

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: universal runtime, one folder per function with `.ts`, `.type.ts`, `.test.ts` and `.md`, a row in `FUNCTIONS.md`, declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`.
- Do not add a changeset, bump the version or edit `release.yml`: changesets start with the first public release.
- Reuses `@sgx4u/india`, `@sgx4u/string` rather than copying its code (V-12 in the [checklist](../verification/README.md#checklist)).
- Invariants that apply here: I-12, I-13 → [product](../../product.md#invariants).

<br />

<h2 id="decisions">⚖️ Decisions</h2>

None are recorded for this package alone. The decisions that govern it are repo-wide and live in [verification](../verification/README.md#decisions): [D-001](../verification/README.md#d-001) names, [D-002](../verification/README.md#d-002) types, [D-003](../verification/README.md#d-003) the stop rule and [D-004](../verification/README.md#d-004) CI. Design facts the code already shows (for example the behaviours in the Goal) are not written as decisions here, because the sources do not show that the Owner decided them; the Owner may accept them later.

<br />

<h2 id="verification">🔍 Verification status</h2>

✅ **Verified on 2026-12-03** ([#201](https://github.com/sgx4u/toolkit/pull/201)), by the Owner's seven review phases and the final gate on `develop`: 369 tests, 100% coverage. The full record is in [T-001](./T-001-verify-redact.md). Do not review this package again from the start: the verification harness ([verification/T-003](../verification/T-003-behaviour-checks.md)) re-runs the checks that exist now, and a failure there opens a **new** task in this module.

Known gaps:

- the property "restore puts back exactly the redacted text, across turns" fails at 100 times its usual number of runs, for a text that already holds a placeholder ([T-002](./T-002-literal-placeholder.md))

<br />

<h2 id="history">📜 History</h2>

What merged into `develop` for this package, from the pull request titles (4 pull requests). Read it for the story; the code and the decisions above are the truth.

| Date       | Pull request                                      | Title                                                                                          |
| ---------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 2026-11-30 | [#101](https://github.com/sgx4u/toolkit/pull/101) | feat(redact): add @sgx4u/redact                                                                |
| 2026-12-03 | [#172](https://github.com/sgx4u/toolkit/pull/172) | fix(redact): second review pass, secrets the gitleaks boundaries missed                        |
| 2026-12-03 | [#173](https://github.com/sgx4u/toolkit/pull/173) | refactor(redact): move-only reorder of redaction-settings.util.ts                              |
| 2026-12-03 | [#201](https://github.com/sgx4u/toolkit/pull/201) | Reject an array as the redact arguments object, reach 100% coverage, and align types and names |

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm codemap` -->

> 🤖 Generated from the task files by `pnpm codemap`. Do not edit by hand.

| ID                                       | Task                 | Depends on | Status  |
| ---------------------------------------- | -------------------- | ---------- | ------- |
| [redact/T-001](./T-001-verify-redact.md) | Verify @sgx4u/redact | —          | ✅ done |

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/`](../../../project/README.md) that describe this module
- Graph: the `dir:` node of this module's folder in `docs/graph/` once codemap maps it
