# @sgx4u/code

## 1.3.0

### Minor Changes

- 41411c5: Added: `loadCodeTheme` shows code in Fira Code, which the reader's browser loads from Google Fonts, and takes a `font` field for another font, such as `font: "JetBrains Mono"`. With `font` nothing is loaded from Google. Without it, a content security policy has to allow `https://fonts.gstatic.com` in `font-src`. Code takes the text size of the page, where browsers made it smaller before, unless your CSS sets a size.

## 1.2.0

### Minor Changes

- 63efe24: Add `highlightCode`, which colours code in 25 languages as HTML, `tokenizeCode`, which gives the same pieces as data for each line, and `loadCodeTheme`, which loads the CSS of one of 10 themes on demand.

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release, with 27 functions for tools that work on source code. The package ships ESM and CommonJS with types and needs Node 22.12 or newer.
    - Diffs and patches: list the parts that changed between two texts or the rows of a diff view, write the change as the unified diff that `git diff` prints, read such a diff, write it back, apply it to a text or take it back, replace passages of a text, and apply a V4A diff.
    - Git: read a commit message written by Conventional Commits 1.0.0 and the URL of a repository, write and read the web address of a file, a folder, a commit, a comparison, a pull request or an issue, and judge `.gitignore` rules and branch names as git does.
    - Globs: check a path against a pattern such as `src/**/*.ts` or a list with `!` exclusions, make that test once for many paths, escape a file name, and find the folder a pattern starts in.
    - Versions: read and compare versions, test them against ranges in npm syntax, pick the latest, make the next one, name what changed, and find a version inside text.
