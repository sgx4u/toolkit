<div align="center">
<h1 align="center">⚖️ Decisions ⚖️</h1>

<h3 align="center">One file per repo-wide choice that shapes the project: what was chosen, what lost, and what it changes.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/WHY_LOG-7c3aed?style=for-the-badge&labelColor=353535" alt="Why log" />
    <img src="https://img.shields.io/badge/HISTORY-16a34a?style=for-the-badge&labelColor=353535" alt="History" />
</p>
</div>

<br />

> [!NOTE]
> **Repo-wide only.** This folder holds decisions that shape more than one package, such as D-006. A decision that concerns one package lives in that package's folder, `docs/packages/<pkg>/decisions/`; see [codemap](../packages/codemap/decisions/README.md).
>
> **How to use this folder:** copy [`_template.md`](_template.md) to the next number, fill it in, and add a row below. Record only choices that would be expensive to reverse or that someone would otherwise question later.

<br />

<h2 id="index">🗂️ Index</h2>

| ID                                                   | Decision                                                                                 | Status      | Decided |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------- | ----------- | ------- |
| [D-006](006-one-map-per-repo-with-required-notes.md) | One map per repo, with notes required for exports, routes, components, files and folders | ⬜ proposed | —       |

<br />

<h2 id="rules">📏 Rules</h2>

- A decision starts as `proposed` and becomes `accepted` when the Owner agrees. Agents may write a decision only as `proposed`; only the Owner accepts it.
- An accepted decision is never rewritten. When a choice changes, write a new decision with `supersedes: [D-xxx]`, and set `status: superseded` and `superseded_by` on the old one.
- Plans, tasks and manual chapters link to decisions; they do not repeat the reasoning.
