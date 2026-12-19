<div align="center">
<h1 align="center">⚙️ How @sgx4u/boolean Works ⚙️</h1>

<h3 align="center">The rules every function follows, with an example of each.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="table-of-contents">📑 Table of contents</h2>

- [Nothing is changed and nothing throws](#immutable)
- [The types are the contract](#types)
- [How you pass arguments](#arguments)
- [Reading a boolean](#parsing)
- [Words and languages](#words)
- [Writing a boolean](#formatting)
- [Lists of booleans](#lists)
- [Predicates](#predicates)
- [What you can import](#import)

<br />

<h2 id="immutable">🧊 Nothing is changed and nothing throws</h2>

No function changes a list or an object you pass in, and a list it returns is a new one. No function throws an error of its own. If a predicate you pass throws, that error reaches you.

<br />

<h2 id="types">📐 The types are the contract</h2>

A function takes what its types say and returns the plain result. TypeScript tells you about a wrong call; the function does not check at run time. `countTrue(["yes"])` does not compile.

`parseBoolean` is the exception by design. Its job is to read a value you have not checked, so it takes any value and gives `undefined`, or your `fallback`, for one it does not recognise.

<br />

<h2 id="arguments">🧾 How you pass arguments</h2>

- A function that needs one value takes it bare: `countTrue([true, false])`, `getBooleanWords("fr")`.
- `parseBoolean` and `formatBoolean` take the bare value, or one flat object when you set an option: `parseBoolean("yes")` and `parseBoolean({ value: "oui", locale: "fr" })`.

<br />

<h2 id="parsing">🔎 Reading a boolean</h2>

`parseBoolean` accepts a boolean, the numbers `1` and `0`, and a yes or no word. Text is trimmed and compared in lower case:

```ts
import { parseBoolean } from "@sgx4u/boolean";

parseBoolean(" YES "); // true
parseBoolean("off"); // false
parseBoolean(1); // true
parseBoolean("maybe"); // undefined
```

A value it does not recognise gives `undefined`. Pass `fallback` to get a boolean every time:

```ts
parseBoolean({ value: process.env.DEBUG, fallback: false });
// false when DEBUG is not set, or is not a word the package knows
```

`truthyWords` and `falsyWords` add your own words to the built-in ones. A word on both sides is `true`, because the truthy side is checked first.

```ts
parseBoolean({ value: "ok", truthyWords: ["ok"] }); // true
```

<br />

<h2 id="words">🌍 Words and languages</h2>

The English words are `true`, `t`, `yes`, `y`, `on`, `1`, `enable` and `enabled`, and `false`, `f`, `no`, `n`, `off`, `0`, `disable` and `disabled`. A `locale` adds the yes and no words of its language. Only the language part counts, so `"hi-IN"` reads Hindi:

```ts
import {
    getBooleanWords,
    listBooleanLocales,
    parseBoolean,
} from "@sgx4u/boolean";

parseBoolean({ value: "oui", locale: "fr" }); // true
parseBoolean({ value: "नहीं", locale: "hi-IN" }); // false

getBooleanWords("fr").truthy;
// ["true", "t", "yes", "y", "on", "1", "enable", "enabled", "oui"]

listBooleanLocales().includes("fr"); // true
```

A language the package does not know adds no words, and the English words still work.

<br />

<h2 id="formatting">✍️ Writing a boolean</h2>

`formatBoolean` writes a boolean in one of seven styles: `true-false` (the default), `yes-no`, `on-off`, `enabled-disabled`, `y-n`, `t-f` and `1-0`. `capitalization` is `lower` (the default), `sentence` or `upper`:

```ts
import { formatBoolean } from "@sgx4u/boolean";

formatBoolean(true); // "true"
formatBoolean({ value: false, style: "on-off", capitalization: "upper" });
// "OFF"
formatBoolean({ value: true, style: "yes-no", capitalization: "sentence" });
// "Yes"
```

A `locale` changes only the `yes-no` style, which then writes the main yes or no word of that language:

```ts
formatBoolean({ value: true, style: "yes-no", locale: "fr" }); // "oui"
```

<br />

<h2 id="lists">🧮 Lists of booleans</h2>

```ts
import {
    areEqual,
    countTrue,
    exactlyOne,
    isMajorityTrue,
} from "@sgx4u/boolean";

countTrue([true, false, true]); // 2
exactlyOne([false, true, false]); // true
areEqual([true, true, true]); // true
isMajorityTrue([true, true, false]); // true
```

An empty list gives `0` for `countTrue`, `true` for `areEqual`, and `false` for `exactlyOne` and `isMajorityTrue`. A tie is not a majority.

<br />

<h2 id="predicates">🧪 Predicates</h2>

`allPass`, `anyPass`, `nonePass` and `exactlyOnePass` take a list of predicates and return one predicate. It runs yours in order and stops as soon as the answer is known:

```ts
import { allPass } from "@sgx4u/boolean";

const isSmallEven = allPass([
    (value: number) => value % 2 === 0,
    (value: number) => value < 10,
]);

[2, 7, 12].filter(isSmallEven); // [2]
```

With an empty list, `allPass` and `nonePass` give a predicate that is always `true`, and `anyPass` and `exactlyOnePass` one that is always `false`. The list is read each time the returned predicate is called.

<br />

<h2 id="import">📦 What you can import</h2>

One entry point, `@sgx4u/boolean`. Every function is a named export, and the package has no side effects, so a bundler keeps only what you import. The package has no dependencies. Every function is listed in the [Functions section of the package README](../../../packages/boolean/README.md#functions); the JSDoc above each one documents it, and the arguments are described on the fields of its `.type.ts`.

<br />

<p align="center">
    <a href="./01-what-it-is.md">← Previous: What it is</a>
    &nbsp;&middot;&nbsp;
    <a href="./README.md">↑ Contents</a>
</p>
