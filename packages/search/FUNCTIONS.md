# Function reference

Every function `@sgx4u/search` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                      | What it does                                                                                                                      |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| [`findClosestMatch`](./src/find-closest-match/find-closest-match.ts)          | Returns the candidate closest to `text`.                                                                                          |
| [`findClosestMatches`](./src/find-closest-matches/find-closest-matches.ts)    | Returns the closest candidates, best first.                                                                                       |
| [`findFuzzyMatches`](./src/find-fuzzy-matches/find-fuzzy-matches.ts)          | Finds candidates whose characters contain the query in order, best first.                                                         |
| [`findQuote`](./src/find-quote/find-quote.ts)                                 | Finds a quoted passage in a source text, to check or highlight a citation.                                                        |
| [`fuseRankings`](./src/fuse-rankings/fuse-rankings.ts)                        | Combines ranked lists into one by reciprocal rank fusion.                                                                         |
| [`getCosineSimilarity`](./src/get-cosine-similarity/get-cosine-similarity.ts) | Returns the cosine similarity of two vectors, for comparing embeddings.                                                           |
| [`getFacets`](./src/get-facets/get-facets.ts)                                 | Filters a list by the ticked values of several facets, and counts the values of each facet, as the filter sidebar of a shop does. |
| [`getRankingQuality`](./src/get-ranking-quality/get-ranking-quality.ts)       | Measures how good a ranking is against the answers known to be right: precision, recall, reciprocal rank and nDCG.                |
| [`matchesSearchQuery`](./src/matches-search-query/matches-search-query.ts)    | Whether an item passes a search query, to filter a list with it.                                                                  |
| [`parseSearchQuery`](./src/parse-search-query/parse-search-query.ts)          | Reads what people type in a search box, in order.                                                                                 |
| [`rankTexts`](./src/rank-texts/rank-texts.ts)                                 | Ranks texts against a query with Okapi BM25.                                                                                      |
| [`searchItems`](./src/search-items/search-items.ts)                           | Searches a list of objects, as a search box over a table does.                                                                    |
