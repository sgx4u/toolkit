<div align="center">
<h1 align="center">⚙️ @sgx4u/search ⚙️</h1>

<h3 align="center">Searches lists of text and objects: typo-tolerant search, query filters, facet counts, quote finding, fuzzy matches, BM25 ranking and rank fusion.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/search/v1/packages/search/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/search` is 12 functions for finding the right text or item in a list: a search box over objects that allows typos, a filter for a search query, facet filters with counts, finding a quoted passage in its source, the closest match to a typed word, fuzzy matches for a command palette, BM25 ranking, fusing rankings, measuring a ranking, and the cosine similarity of two embeddings. Every function is a named export of one entry point, so a bundler keeps only the ones you import. It depends only on [`@sgx4u/string`](https://github.com/sgx4u/toolkit/tree/production/packages/string#readme), which measures how close two texts are and splits words.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/search       # pnpm
npm install @sgx4u/search    # npm
yarn add @sgx4u/search       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    findClosestMatch,
    findFuzzyMatches,
    findQuote,
    fuseRankings,
    getCosineSimilarity,
    getFacets,
    getRankingQuality,
    matchesSearchQuery,
    parseSearchQuery,
    rankTexts,
    searchItems,
} from "@sgx4u/search";

searchItems({
    items: [{ name: "Tax receipt" }, { name: "Recipe book" }],
    query: "reciept",
    fields: ["name"],
}).map((result) => result.item.name);
// ["Tax receipt"]

matchesSearchQuery({
    terms: parseSearchQuery("crash -author:bob"),
    text: "Crash on save",
    fields: { author: "Ann" },
});
// true

findQuote({ quote: '"we ship on friday."', text: "“We ship  on Friday.”" });
// { start: 0, end: 21, similarity: 1 }

findQuote({
    quote: "take 5 mg daily",
    text: "Take 50 mg daily.",
    minimumSimilarity: 0.8,
});
// { start: 0, end: 16, similarity: 0.9333333333333333 }

getFacets({
    items: [{ brand: "Acme" }, { brand: "Zenith" }],
    facets: [{ name: "brand", by: "brand" }],
    selected: { brand: ["Acme"] },
}).facets[0]?.values;
// [
//     { value: "Acme", count: 1, isSelected: true },
//     { value: "Zenith", count: 1, isSelected: false },
// ]

findClosestMatch({ text: "cat", candidates: ["dog", "car"] });
// { text: "car", index: 1, score: 0.8222222222222222 }

findFuzzyMatches({ query: "gco", candidates: ["git checkout", "grep"] }).map(
    (match) => match.text,
);
// ["git checkout"]

rankTexts({ texts: ["cat dog", "bird", "cat cat"], query: "cat" }).map(
    (match) => match.index,
);
// [2, 0]

parseSearchQuery('-dog "exact phrase"');
// [
//     { text: "dog", isPhrase: false, isExcluded: true },
//     { text: "exact phrase", isPhrase: true, isExcluded: false },
// ]

fuseRankings({
    rankings: [
        ["a", "b"],
        ["b", "c"],
    ],
}).map((entry) => entry.item);
// ["b", "a", "c"]

getCosineSimilarity({ first: [1, 0], second: [0, 1] });
// 0

getRankingQuality({ ranking: ["a", "b", "c", "d"], relevant: ["b", "d"] });
// { precision: 0.5, recall: 1, reciprocalRank: 0.5, ndcg: 0.6509209298071326 }
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **Nothing is mutated.** No function changes its input, and every list or object it makes is a separate one.
- **Case and accents.** `searchItems` and `matchesSearchQuery` ignore case and Latin accents. `findFuzzyMatches` and `rankTexts` ignore them unless an option says otherwise. `findClosestMatch` and `findClosestMatches` ignore case unless `ignoreCase` is `false`. `findQuote` ignores case and keeps accents. `getFacets` compares values exactly.
- **Words.** A word needs a letter or a digit, so an emoji is no search word. A script written without spaces, such as Japanese or Thai, needs no break between its words, and a word of another script ends where it begins: `iphone` is found in `新しいiPhoneを買う`. A number is whole in every script: `๕` is not found in `๑๕`. `rankTexts` splits words as `countWords` does, so it can leave a Latin word joined to Thai text: `iphone` does not find `ฉันซื้อiPhoneใหม่` there, though `searchItems` does, and it keeps `crash.log` or `snake_case` as one word. `searchItems` uses the first 64 different words of a query. `findQuote` matches whole words and numbers: `5 mg` is not in `-5 mg`, `.5 mg` or `1.5 mg`, and is in `—5 mg—`, as a long dash is no minus sign.
- **Width and encoding.** Full-width letters and digits equal ordinary ones, a ligature such as `ﬁ`, common in text copied from a PDF, equals its letters, a curly apostrophe equals a straight one, and an accented letter equals the same letter written as a letter and a mark, except in `getFacets`. Marks past 30 in a row on one letter are not compared.
- **Invisible characters.** Soft hyphens, word joiners, zero-width no-break spaces, zero-width non-joiners and zero-width joiners outside emoji are skipped wherever words or texts are matched, except by `getFacets`, and do not end a word. A zero-width space does.
- **Approximate quotes.** `findQuote` asks for the quote as written unless `minimumSimilarity` is below `1`. An approximate passage does not prove the quote: `5 mg` is close to `50 mg`. A quote over 2,000 characters, counted after white space, quotes and dashes are made alike, is only looked for as written.
- **Few things throw.** `fuseRankings` throws a `RangeError` when `constant` is negative or not finite, or a weight is not finite. Nothing else throws.
- **Results are ranked.** A list of matches comes back best first. Equal scores keep the order of the input. `getFacets` keeps the items in their order.
- **Scores belong to one call.** A search, fuzzy or BM25 score orders the results of one query. Do not compare it with the score of another query.
- **Long comparisons are skipped.** `findClosestMatch` and `findClosestMatches` skip a candidate when the two lengths multiply past 16,000,000.
- **No answer is `undefined`.** `findClosestMatch` with no candidate left to return, `findQuote` for a quote that is not there, and `getCosineSimilarity` of vectors of different lengths, of all zeros, with a `NaN` or infinite component, or so long or so short that the product of their squared lengths is past what a number holds, give `undefined`, as does `getRankingQuality` when no key is relevant or `k` is below 1.
- **The types are the contract.** A function takes what its types say and does not check a typed argument at run time.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/search/v1/packages/search/FUNCTIONS.md) lists all 12 in one table; `pnpm functions` writes it and these lines.

<h3 id="match">Match</h3>

Find what was typed in a list or in a text.

- [`searchItems`](https://github.com/sgx4u/toolkit/blob/release/search/v1/packages/search/src/search-items/search-items.ts) — Searches a list of objects, as a search box over a table does.
- [`findQuote`](https://github.com/sgx4u/toolkit/blob/release/search/v1/packages/search/src/find-quote/find-quote.ts) — Finds a quoted passage in a source text, to check or highlight a citation.
- [`findClosestMatch`](https://github.com/sgx4u/toolkit/blob/release/search/v1/packages/search/src/find-closest-match/find-closest-match.ts) — Returns the candidate closest to `text`.
- [`findClosestMatches`](https://github.com/sgx4u/toolkit/blob/release/search/v1/packages/search/src/find-closest-matches/find-closest-matches.ts) — Returns the closest candidates, best first.
- [`findFuzzyMatches`](https://github.com/sgx4u/toolkit/blob/release/search/v1/packages/search/src/find-fuzzy-matches/find-fuzzy-matches.ts) — Finds candidates whose characters contain the query in order, best first.

<h3 id="rank">Rank</h3>

Order texts by relevance, join several orders into one, and measure an order.

- [`rankTexts`](https://github.com/sgx4u/toolkit/blob/release/search/v1/packages/search/src/rank-texts/rank-texts.ts) — Ranks texts against a query with Okapi BM25.
- [`fuseRankings`](https://github.com/sgx4u/toolkit/blob/release/search/v1/packages/search/src/fuse-rankings/fuse-rankings.ts) — Combines ranked lists into one by reciprocal rank fusion.
- [`getRankingQuality`](https://github.com/sgx4u/toolkit/blob/release/search/v1/packages/search/src/get-ranking-quality/get-ranking-quality.ts) — Measures how good a ranking is against the answers known to be right: precision, recall, reciprocal rank and nDCG.
- [`getCosineSimilarity`](https://github.com/sgx4u/toolkit/blob/release/search/v1/packages/search/src/get-cosine-similarity/get-cosine-similarity.ts) — Returns the cosine similarity of two vectors, for comparing embeddings.

<h3 id="query">Query</h3>

Read what a person typed in a search box, filter a list with it, and filter by ticked values.

- [`parseSearchQuery`](https://github.com/sgx4u/toolkit/blob/release/search/v1/packages/search/src/parse-search-query/parse-search-query.ts) — Reads what people type in a search box, in order.
- [`matchesSearchQuery`](https://github.com/sgx4u/toolkit/blob/release/search/v1/packages/search/src/matches-search-query/matches-search-query.ts) — Whether an item passes a search query, to filter a list with it.
- [`getFacets`](https://github.com/sgx4u/toolkit/blob/release/search/v1/packages/search/src/get-facets/get-facets.ts) — Filters a list by the ticked values of several facets, and counts the values of each facet, as the filter sidebar of a shop does.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh
