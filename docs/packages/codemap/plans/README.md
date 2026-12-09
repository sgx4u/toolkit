<div align="center">
<h1 align="center">🗺️ Plans 🗺️</h1>

<h3 align="center">What each feature should do and why, agreed before anyone builds it.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/INTENT-2563eb?style=for-the-badge&labelColor=353535" alt="Intent" />
    <img src="https://img.shields.io/badge/SCOPE-ea580c?style=for-the-badge&labelColor=353535" alt="Scope" />
</p>
</div>

<br />

> [!NOTE]
> **How to use this folder:** copy [`_template.md`](_template.md) to the next number for each feature or milestone. A plan says **what** and **why**; [tasks](../tasks/README.md) say **how, in slices**. When the Owner agrees a plan, split it into tasks and list their ids in `tasks`.

<br />

<h2 id="index">🗂️ Index</h2>

| ID                                 | Plan                                 | Status      | Tasks                |
| ---------------------------------- | ------------------------------------ | ----------- | -------------------- |
| [CM-P-001](001-codemap-package.md) | The codemap package (@sgx4u/codemap) | ⬜ proposed | CM-T-001 to CM-T-029 |

<br />

<h2 id="lifecycle">🔄 Lifecycle</h2>

```text
proposed ──Owner agrees──► agreed ──last task merges (done inside its PR)──► done

proposed, agreed or done ──a newer plan replaces it──► superseded
proposed or agreed ──Owner drops it──► cancelled
```

- Agents may write a plan only as `proposed`. Only the Owner moves it to `agreed`.
- How far a plan has got shows from its tasks on the [task board](../tasks/README.md), not from its own status.
- The agent whose task completes the plan, meaning every task listed in it is `done`, sets the plan to `done` inside that task's own pull request.
- Only the Owner cancels a plan or replaces it with a newer one.
- If building reveals that the plan was wrong, do not quietly change its behaviour. Add the question to [open questions](../../../brain/open-questions.md) and keep to the plan until the Owner answers.
