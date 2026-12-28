# @sgx4u/json

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release: 28 functions for JSON: take it out of a model reply and repair it, read it while it streams, one array item at a time too, parse and write it without a throw, find where it is wrong and where a JSON Pointer stands in it, keep large integers as a `bigint`, read JSON with comments and trailing commas, keep types such as `Date` and `Map` through it, copy any value into it, point into it and query it with JSONPath, patch it with JSON Patch or Merge Patch, edit the text of a JSON file with its comments kept, and canonicalize and hash it. The package ships ESM and CommonJS with types, depends only on `@sgx4u/types`, which has no code, and `@sgx4u/async`, and needs Node 22.12 or newer.
