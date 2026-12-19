---
id: boolean
type: module
code: [packages/boolean/]
updated: 2026-12-19
---

<div align="center">
<h1 align="center">📦 Boolean 📦</h1>

<h3 align="center">Reads a boolean from text, writes one as a word, and answers questions about lists of booleans and predicates.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/MODULE-2563eb?style=for-the-badge&labelColor=353535" alt="Module" />
</p>
</div>

<br />

> [!NOTE]
> **12 functions, version 1.0.0, not published.** The package's own README lists every function, and its `FUNCTIONS.md` lists them with their summaries; this page says what the package is for, where its code is and what an agent must know before editing it. The reader's version is the manual in [`project/boolean`](../../../project/boolean/README.md).

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Goal](#goal)
- [Code](#code)
- [Rules](#rules)
- [Decisions](#decisions)
- [Open questions](#open-questions)
- [Tasks](#tasks)
- [Zoom](#zoom)

<br />

<h2 id="goal">🎯 Goal</h2>

Callers read a boolean from the text people and programs write, write one back as a word, and ask plain questions about a list of booleans or of predicates, and trust the types to say what a call takes and returns.

1. `parseBoolean` reads a boolean, the numbers `1` and `0`, and a yes or no word after trimming and lower-casing. Any other value gives `fallback`, which is `undefined` when it is not passed.
2. The words are the English ones (`true`, `t`, `yes`, `y`, `on`, `1`, `enable`, `enabled` and their opposites), the yes and no words of the `locale`'s language, and the caller's `truthyWords` and `falsyWords`. The truthy side is checked first.
3. `formatBoolean` writes a boolean in one of seven styles and three capitalizations. A `locale` changes only the `yes-no` style.
4. `countTrue`, `exactlyOne`, `areEqual` and `isMajorityTrue` take a list of booleans and return the plain answer. `allPass`, `anyPass`, `nonePass` and `exactlyOnePass` take a list of predicates and return one predicate.
5. No function mutates an input, and no function throws an error of its own.
6. A function that needs one value takes it bare. `parseBoolean` and `formatBoolean` take the bare value or one flat object with options.
7. One entry point, `@sgx4u/boolean`, with tree-shakeable named exports that take their options on each call, and no dependencies.

**Out of scope:** a function that only wraps one built-in, such as a `typeof` check, `!value`, `every` or `some` ([D-002](#d-002)); typo matching, case-sensitive matching and Unicode folding in `parseBoolean` ([D-003](#d-003)).
**Done when:** the package passes `pnpm check` and its docs match the code.

<br />

<h2 id="code">🧩 Code</h2>

```text
packages/boolean/package.json      name @sgx4u/boolean, one export ".", scripts
packages/boolean/src/              one folder per function: <name>.ts, <name>.test.ts, and <name>.type.ts when it has a public type
packages/boolean/src/constants/    the English truthy and falsy words
packages/boolean/src/data/         the yes and no words of each language
packages/boolean/src/utils/        readLocaleWords: the words of a locale's language
packages/boolean/src/types/        PredicateType
packages/boolean/src/input-sweep.test.ts   the input sweep: every export called with awkward in-type values
packages/boolean/FUNCTIONS.md      one row per export: the name linked to its source and the JSDoc summary
packages/boolean/README.md         what it is, install, usage, conventions and the list of exports
```

<br />

<h2 id="rules">📏 Rules</h2>

- Follow the toolkit's package rules in [AGENTS.md](../../../../AGENTS.md#project-rules) and the `sgx4u-package-development` skill: one folder per function with its `.ts` and `.test.ts`, and `.type.ts` when it has a public type, JSDoc on every function written to the [Function documentation](../../../../CONTRIBUTING.md#function-documentation) standard, a row in `FUNCTIONS.md` (`pnpm functions` writes it), declarations in top-down order.
- Names and types follow [verification/D-001](../verification/README.md#d-001) and [D-002](../verification/README.md#d-002): abbreviations are ordinary words, public shapes are `type`. Size limits are fitted under [verification/D-005](../verification/README.md#d-005).
- The package is not published. Until its first release a change carries no changeset. Do not bump the version, publish, tag or edit `release.yml`.
- A function trusts its types ([D-001](#d-001)): no `typeof` or `Array.isArray` guard on a typed argument, and no error for a wrong option. The only places a function looks at the kind of its argument are `parseBoolean`, whose job is to read a value of any kind, and the bare form of `parseBoolean` and `formatBoolean`.
- No function throws an error of its own, and no function mutates an input. An error from a predicate the caller passed reaches the caller.
- No function handles exotic input: Unicode forms that differ only in composition, letters whose case depends on the language, boxed `Boolean` objects, or a locale named after an `Object` property.
- Text is compared after `trim()` and `toLowerCase()`, on both sides. The word lists in `constants/` and `data/` are stored in lower case.
- A locale is read by its language: the part before the first `-`, in lower case, through `readLocaleWords`. A language's first word is its main word, which `formatBoolean` writes. Norwegian is listed as `nb` and as `no`.
- The returned predicate of a combinator reads its list on every call and stops as soon as the answer is known.
- Every export has one ordinary argument in `src/input-sweep.test.ts`. The sweep calls it with an emptied list, a list of one, an empty string, spaces, an unknown word, an unknown language, and each option left out, on frozen input, and accepts only a returned result. Every review runs this same sweep, so two reviews probe the same inputs.
- A choice about one function is a `@decision` line in that function's JSDoc ([Function documentation](../../../../CONTRIBUTING.md#function-documentation)), not a Rule here. A Rule and a `@decision` line are decided: only the Owner changes one.

<br />

<h2 id="decisions">⚖️ Decisions</h2>

The repo-wide decisions that govern this package live in [verification](../verification/README.md#decisions).

<h3 id="d-001">⚖️ boolean/D-001 · The package follows the same rules as array</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-19, accepted by the Owner: "the process of migrating the boolean module will be exactly the same as the array module" and "remove unnecessary guards and checks"

**Source.** The Owner asked for the boolean package to be rebuilt the way the array package was.

**Context.** The array package settled four things: a function takes what its types say and returns the plain result ([array/D-001](../array/README.md#d-001)), a function belongs only when it adds something over the language ([array/D-002](../array/README.md#d-002)), there is one entry point with plain named functions and no configuration factory ([array/D-003](../array/README.md#d-003)), and a behaviour stays only when an ordinary caller relies on it ([array/D-004](../array/README.md#d-004)).

**Decision.** Those four decisions govern `@sgx4u/boolean` too. A function takes what its types say and returns the plain result, with no run-time check of a typed argument and no `undefined` for a value outside its type. There is no `createBoolean` factory.

**Options.**

- **The array rules** — chosen. One set of rules across the toolkit.
- **Check every argument at run time and return `undefined` for a non-boolean** — rejected: the types and the runtime would be two sets of rules.

**Consequences.**

- A caller with unchecked data narrows it first, or passes it to `parseBoolean`, which reads any value.

<h3 id="d-002">⚖️ boolean/D-002 · The package holds twelve functions</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-19, accepted by the Owner: "Keep the 4 counting ones", "Keep 4 list combinators" and "Drop all 4"

**Source.** The Owner chose which functions stay when asked about the logic functions, the predicate combinators and the small checks.

**Context.** Most of the earlier exports did what one built-in or one expression does: `not` and `toggle` are `!value`, `all` is `every`, `any` is `some`, `isBoolean` is a `typeof` check.

**Decision.** The package exports `parseBoolean`, `formatBoolean`, `getBooleanWords`, `listBooleanLocales`, `countTrue`, `exactlyOne`, `areEqual`, `isMajorityTrue`, `allPass`, `anyPass`, `nonePass` and `exactlyOnePass`.

**Options.**

- **Twelve functions that add something** — chosen.
- **Also `xor`, `xnor` and `implies`** — rejected by the Owner: rarely needed.
- **Also the wrappers of one built-in** (`not`, `toggle`, `all`, `any`, `none`, `nand`, `nor`, `negate`, `isBoolean`, `isTruthy`, `isFalsy`) — rejected under [array/D-002](../array/README.md#d-002).
- **Also `isParseableBoolean` and `impliesPass`** — rejected by the Owner: one expression each.

**Consequences.**

- A new function says in its JSDoc what the built-ins cannot do.

<h3 id="d-003">⚖️ boolean/D-003 · parseBoolean has four options and one way to compare text</h3>

<img src="https://img.shields.io/badge/STATUS_-_ACCEPTED-16a34a?style=for-the-badge&labelColor=353535" alt="Status: accepted" /> decided 2026-12-19, accepted by the Owner: "Keep 4 core options"

**Source.** The Owner chose to keep `locale`, `truthyWords`, `falsyWords` and `fallback`.

**Context.** `parseBoolean` could also switch off trimming, match case-sensitively, replace the built-in words, accept a typo of `yes` or `no`, and fold Unicode forms. Each option multiplied the cases of every other one.

**Decision.** `parseBoolean` takes `value`, `locale`, `truthyWords`, `falsyWords` and `fallback`. Text is always trimmed and lower-cased, and custom words always add to the built-in ones.

**Options.**

- **Four options** — chosen.
- **Also `wordListMode`, `caseSensitive` and `trim`** — rejected by the Owner.
- **Also `lenient` typo matching and Unicode folding** — rejected by the Owner.

**Consequences.**

- A caller who needs a stricter match compares the text before calling.

<br />

<h2 id="open-questions">❓ Open questions</h2>

- ✅ **Q-001 — Should `getBooleanWords` keep a `category` option?** Raised 2026-12-19. Answered by the Owner on 2026-12-19: "Keep all the defaults you applied". It takes a bare `locale` and a caller reads `.truthy` or `.falsy`. Recorded as a `@decision` line on `getBooleanWords`.
- ✅ **Q-002 — Should `formatBoolean` use the locale for the `y-n` style and for upper-casing?** Raised 2026-12-19. Answered by the Owner on 2026-12-19: "Keep all the defaults you applied". `y-n` is always `y` and `n`, and upper-casing is plain `toUpperCase()`. Recorded as two `@decision` lines on `formatBoolean`.
- ✅ **Q-003 — What should a custom word on both sides do?** Raised 2026-12-19. Answered by the Owner on 2026-12-19: "Keep all the defaults you applied". Nothing throws; the truthy side is checked first, so the word is `true`. Recorded as a `@decision` line on `parseBoolean`.

<br />

<h2 id="tasks">✅ Tasks</h2>

<!-- BEGIN GENERATED tasks: do not edit by hand, run `pnpm tasks` -->

> 🤖 Generated from the task files by `pnpm tasks`. Do not edit by hand.

No tasks yet.

<!-- END GENERATED tasks -->

<br />

<h2 id="zoom">🔭 Zoom</h2>

- Up: [brain](../../README.md) · [product](../../product.md)
- Manual: the chapters of [`project/boolean`](../../../project/boolean/README.md) that describe this module
