# @sgx4u/file

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release. The package ships ESM and CommonJS with types and needs Node 22.12 or newer.
    - File types and names: tell what a file is from its bytes, read the width and height of a picture, work out its size in a box, make it smaller in the browser, check a file against an `accept` list and split a file name before its extension.
    - Files on disk, from `@sgx4u/file/node`: `writeFileAtomic` writes a file so that a reader sees the old content or the new, `withFileLock` gives one holder a file across processes, `resolveInside` keeps an untrusted path in its folder, `findUp` searches upwards and `findFiles` lists files by glob and `.gitignore`.
