<div align="center">
<h1 align="center">⚙️ @sgx4u/code ⚙️</h1>

<h3 align="center">Helpers for tools that work on source code: text diffs and patches, code highlighting, commit messages and ignore rules, globs, and versions.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/code` is for programs that work on source code: review tools, release scripts, code search and AI coding agents. Its 30 functions work on text only, so none reads a file or runs git, and there are no dependencies.

- [Diffs and patches](#diffs-and-patches) — compare two texts, show the rows of a diff view, write, read, apply and revert unified diffs, and apply text edits and V4A diffs.
- [Highlighting](#highlighting) — colour code in 25 languages as HTML or as data, with themes that load on demand.
- [Git](#git) — read commit messages, repository URLs and web links, and check `.gitignore` rules and branch names.
- [Globs](#globs) — match paths against patterns such as `src/**/*.ts`, and escape or split a pattern.
- [Versions](#versions) — read, compare and raise versions such as `1.4.0`, and test them against npm ranges.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/code       # pnpm
npm install @sgx4u/code    # npm
yarn add @sgx4u/code       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="diffs-and-patches">Diffs and patches</h2>

10 functions for the difference between two texts and for edits of a text: list the parts that changed or the rows of a diff view, write the change as the unified diff that `git diff` prints, read such a diff, write it back, apply it to a text or take it back, replace passages of a text, and apply the V4A diff of an `apply_patch` tool.

<h3 id="diffs-and-patches-usage">💡 Usage</h3>

```ts
import { applyUnifiedDiff, diffText, formatUnifiedDiff } from "@sgx4u/code";

diffText({ first: "a b", second: "a c" });
// [
//     { type: "equal", text: "a " },
//     { type: "delete", text: "b" },
//     { type: "insert", text: "c" },
// ]

const patch = formatUnifiedDiff({
    first: "one\ntwo\n",
    second: "one\n2\n",
});
// "--- first\n+++ second\n@@ -1,2 +1,2 @@\n one\n-two\n+2\n"

applyUnifiedDiff({ text: "one\ntwo\n", patch });
// { applied: true, text: "one\n2\n" }
```

<h3 id="diffs-and-patches-conventions">📏 Conventions</h3>

- **Text edits apply in full or not at all.** `applyTextEdits` never guesses a place: a passage that is missing or found several times gives `{ applied: false, editIndex, reason }`. Only the white space at line ends may differ, and only when whole lines match at one place. The line breaks of `newText` are written as those of the lines it replaces, so an edit does not change the line ends of a text.
- **A V4A diff is applied in full or not at all.** `applyV4aDiff` takes a section without a found `@@` line only when it fits one place, and otherwise gives `{ applied: false, hunkIndex, reason }`.
- **A patch that fails is an answer, not an error.** A patch that does not fit, that cannot be read completely, or that has no hunk and states no file change gives `{ applied: false, hunkIndex }`. An empty patch, which two equal texts give, changes nothing and applies.
- **Joining gives the texts back.** The equal and deleted parts of `diffText` join to the first text, and the equal and inserted parts join to the second.
- **Three units.** `diffText` compares words by default, as `Intl.Segmenter` splits them, so `obj.name` is one word. Pass `unit: "line"` or `unit: "grapheme"` for lines or for what a reader sees as one character.
- **Long edits are bounded.** The edit is the shortest one up to 3,000 inserted and deleted tokens. Above that, everything between the shared start and the shared end is one delete and one insert.
- **Unified diffs follow git.** A line ends at `\n` only, so a `\r` is part of its line, and a missing last line break is kept. A text whose line ends are all `\r\n` also takes a patch written without `\r`, when a context or removed line of the patch has a line break.
- **Hunk counts are read.** A hunk ends once both sides have at least the lines its header states, so while one side still needs a line, more lines of the other side are read into it. `+` or `-` lines right after it make the patch fail. A hunk short by the same number of lines on both sides is read as having lost empty context lines at its end, up to 1,000 such lines in one patch, when it has an added or removed line, has no `\ No newline at end of file` marker, and only blank lines come before the next section or the end. The text must then hold those lines.
- **Written patches read back.** `stringifyUnifiedDiff` returns text that `parseUnifiedDiff` reads as the same files, with the line counts and new starts of the hunks worked out from their lines, or `undefined` when that cannot be done.
- **Views leave out line breaks.** `getDiffRows` compares lines without their `\n` or `\r\n`, and without their whitespace with `ignoreWhitespace`, and `getUnifiedDiffRows` shows a line whose line break changed as a `change` row without marked words.

<br />

<h2 id="highlighting">Highlighting</h2>

3 functions that show source code in colour: write it as HTML, split it into typed pieces to draw yourself, and load the CSS of a theme. The code is never reformatted.

<h3 id="highlighting-usage">💡 Usage</h3>

```ts
import { highlightCode, loadCodeTheme, tokenizeCode } from "@sgx4u/code";

const html = highlightCode({ code: "const a = 1;", language: "ts" });
// '<span class="code-keyword">const</span> a <span class="code-operator">=</span> <span class="code-number">1</span>;'

const css = await loadCodeTheme({ theme: "midnight" });
// ".code-block{background:#0d1323;color:#d7deef;…"

const page = `<style>${css}</style><pre class="code-block"><code>${html}</code></pre>`;

tokenizeCode({ code: "let a;\n// b", language: "js" });
// [
//     [{ type: "keyword", text: "let" }, { type: "plain", text: " a;" }],
//     [{ type: "comment", text: "// b" }],
// ]
```

The code is shown in Fira Code. To use another font, name it:

```ts
await loadCodeTheme({ theme: "midnight", font: "JetBrains Mono" });
```

A theme for each setting of the reader:

```ts
const [light, dark] = await Promise.all([
    loadCodeTheme({ theme: "light" }),
    loadCodeTheme({ theme: "dark" }),
]);
const both = `${light}\n@media (prefers-color-scheme: dark) {\n${dark}\n}`;
```

<h3 id="highlighting-conventions">📏 Conventions</h3>

- **Languages.** JavaScript, TypeScript, HTML, CSS, Python, SQL, Java, C, C++, C#, PHP, Go, Rust, Ruby, Swift, Kotlin, Dart, Scala, R, Perl, Lua, MATLAB, Visual Basic, Bash and PowerShell, with JSX, TSX, SCSS, JSON, YAML, XML and `diff` besides. Give the name or a short form such as `ts`, `py`, `kt` or `ps1`, in any case; the type of `language` lists them all. HTML colours the scripts and styles in it. Any other name gives plain text.
- **Classes.** `code-comment`, `code-string`, `code-regex`, `code-number`, `code-constant`, `code-keyword`, `code-function`, `code-type`, `code-property`, `code-variable`, `code-operator`, `code-tag`, `code-attribute`, `code-annotation`, `code-meta`, `code-inserted` and `code-deleted`. Plain text and punctuation have no `<span>`. To write a theme of your own, style these.
- **Themes.** The `theme` field takes one of 10 names, which an editor lists. `light`, `paper`, `rose`, `frost` and `sage` are light. `dark`, `midnight`, `forest`, `sunset` and `contrast` are dark. Every colour has a contrast of at least 4.5 on its background, and of at least 7 in `contrast`. Strings, regular expressions, numbers, keywords, operators, functions, types, properties, variables and tags each have a colour of their own.
- **A theme loads when you ask for it.** Each one is a file of its own behind an `import()`, so a bundler that splits code sends a page only the themes it loads.
- **The font is Fira Code, from Google Fonts.** The reader's browser loads it from `fonts.gstatic.com` when the page shows code, about 23 kB for English text. It draws pairs such as `=>` and `!==` as one sign; the text stays the same, also when copied. `font-variant-ligatures: none` on `.code-block` turns that off. A content security policy has to allow that address in `font-src`.
- **The `font` field replaces it.** Give a name or a CSS list of fonts, and nothing is loaded from Google. Your page loads the font you name. `"Fira Code"` uses a copy you host, and `"monospace"` the reader's own font. The field is written into the CSS as it is, so do not pass text from a reader.
- **The HTML is safe to insert.** All of the code is escaped, and nothing else from the caller is written.
- **Unfinished code works.** A reply that is still being written is coloured as far as it goes.
- **Colours follow the shape of the text.** The code is scanned once and not parsed in full, so a rare construct can get another colour. The text itself is always complete.

<br />

<h2 id="git">Git</h2>

6 functions for the text git works with: a commit message written by Conventional Commits 1.0.0, the URL of a repository, its web addresses, the rules of a `.gitignore` and the name of a branch. Nothing runs git.

<h3 id="git-usage">💡 Usage</h3>

```ts
import {
    isGitBranchName,
    isGitIgnored,
    parseConventionalCommit,
    parseGitUrl,
    parseGitWebLink,
} from "@sgx4u/code";

parseConventionalCommit("feat(parser): add logfmt");
// {
//     type: "feat",
//     scope: "parser",
//     breaking: false,
//     description: "add logfmt",
//     body: undefined,
//     footers: [],
// }

parseConventionalCommit("fix!: drop the old API")?.breaking;
// true

parseConventionalCommit("not a commit");
// undefined

parseGitUrl("git@github.com:sgx4u/toolkit.git")?.path;
// "sgx4u/toolkit"

parseGitWebLink({ url: "https://github.com/sgx4u/toolkit/pull/12/files" });
// {
//     url: "https://github.com/sgx4u/toolkit",
//     provider: "github",
//     target: { kind: "pullRequest", number: 12 },
// }

isGitIgnored({ path: "logs/app.log", rules: "*.log\n!keep.log" });
// true

isGitBranchName("-delete");
// false
```

<h3 id="git-conventions">📏 Conventions</h3>

- **No answer is `undefined`.** A message whose first line is not `type(scope): description`, or text that is not the URL of a remote repository or a web address in one, gives `undefined`, so these readers are also checks.
- **The specification decides.** `!` marks a breaking change, and a body starts after a blank line. Ignore rules and branch names are judged as git judges them.

<br />

<h2 id="globs">Globs</h2>

4 functions for glob patterns such as `src/**/*.ts`: check one path or many against one or a list, escape a file name, and find the folder a pattern starts in. For the rules of a `.gitignore`, which differ, use `isGitIgnored`.

<h3 id="globs-usage">💡 Usage</h3>

```ts
import { createGlobMatcher, escapeGlob, matchesGlob } from "@sgx4u/code";

matchesGlob({ path: "src/index.ts", pattern: "src/*.ts" });
// true

matchesGlob({ path: "readme.md", pattern: ["*.ts", "*.md"] });
// true

matchesGlob({ path: "src/a.test.ts", pattern: ["src/**", "!src/*.test.ts"] });
// false

escapeGlob("app/[id]");
// "app/\\[id\\]"

const isSource = createGlobMatcher(["src/**", "!src/*.test.ts"]);
["src/a.ts", "src/a.test.ts", "readme.md"].filter(isSource);
// ["src/a.ts"]
```

<h3 id="globs-conventions">📏 Conventions</h3>

- **Paths use `/`.** Turn a Windows `\` into `/` before the call. In a pattern, `\` escapes the next character.
- **A list applies in order.** A `!` pattern takes away what earlier ones matched. A list of only `!` patterns starts with every path.
- **Braces work inside groups.** `!(*.{test,spec}).ts` is `!(*.test|*.spec).ts`.
- **A leading `./` is ignored**, in the path and in the pattern.
- **A leading dot is special.** `*` does not match `.env` unless you pass `dot: true`. `**` skips hidden names too, so in `["**/.env*", "!node_modules/**"]` the exclusion does not take away `node_modules/pkg/.env` without it.
- **`.` and `..` are never matched by a wildcard**, also with `dot: true`.
- **`matchesGlob` and `createGlobMatcher` never backtrack.** The time of `matchesGlob` grows with the length of the pattern, with each brace alternative written out, times the path length. `createGlobMatcher` reads the pattern once and keeps the automaton states it meets, up to a fixed cap, for the paths that follow.
- **Limits.** Braces that expand past 256 alternatives, nest deeper than 64 or take more than 1 million characters to expand, a group that braces give more than 256 options, more than 32 `!(…)` groups, groups nested deeper than 64, and a `!(…)` inside `*(…)` or `+(…)` match nothing.

<br />

<h2 id="versions">Versions</h2>

7 functions for version numbers such as `1.4.0` and `2.0.0-rc.1`: read one, order two, test one against a range as written in a `package.json`, pick the latest of a list, make the next one, name what changed and find one inside other text.

<h3 id="versions-usage">💡 Usage</h3>

```ts
import {
    compareVersions,
    findLatestVersion,
    incrementVersion,
    satisfiesVersionRange,
} from "@sgx4u/code";

compareVersions({ first: "1.9.0", second: "1.10.0" });
// -1

satisfiesVersionRange({ version: "1.4.0", range: "^1.2.0 || >=3" });
// true

findLatestVersion({ versions: ["v1.9.0", "v1.10.0", "v2.0.0-rc.1"] });
// "v1.10.0"

incrementVersion({ version: "1.2.3", release: "minor" });
// "1.3.0"
```

<h3 id="versions-conventions">📏 Conventions</h3>

- **A version is `major.minor.patch`** with an optional pre-release and build data, as SemVer 2.0.0 defines it. A leading `v` is allowed. A leading zero, such as `24.04`, and a number above the safe integer range are not.
- **Comparing is wider than parsing.** `compareVersions`, `getVersionDifference`, `satisfiesVersionRange` and `findLatestVersion` also take one to four numeric parts, so `17.2` and `120.0.6099.109` work. `parseVersion` and `incrementVersion` take three.
- **Text that is not a version gives `undefined`.** It is never guessed at; `satisfiesVersionRange` answers `false` for it.
- **A bad range is a `RangeError`,** and so are a pre-release name that is not one and an unknown release type. Nothing else throws.
- **Ranges are npm's.** `satisfiesVersionRange` lists where it differs from the `semver` package.
- **The release type is checked.** `incrementVersion` tests it at run time, because an unknown one would give a wrong version.

<br />

<h2 id="conventions">📏 Conventions</h2>

These hold for every function. What is special to a topic is in its section above.

- **One entry point.** Every function is a named export of it, so a bundler keeps only the ones you import.
- **Nothing is mutated.** No function changes its input, and every list or object it returns is a separate one.
- **Nothing throws,** except `satisfiesVersionRange`, `findLatestVersion` and `incrementVersion`, as [Versions](#versions-conventions) says. The promise of `loadCodeTheme` rejects when the file of the theme cannot be loaded.
- **The types are the contract.** A function takes what its types say and does not check a typed argument at run time, except the `release` of `incrementVersion`.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/FUNCTIONS.md) lists all 30 in one table; `pnpm functions` writes it and these lines.

<h3 id="diffs-and-patches-functions">Diffs and patches</h3>

<h4 id="diffs-and-patches-compare">Compare</h4>

List what changed between two texts, as runs or as the rows of a view.

- [`diffText`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/diff-text/diff-text.ts) — Compares two texts and returns the parts in order.
- [`getDiffRows`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/get-diff-rows/get-diff-rows.ts) — Compares two texts by line and returns the rows of a side by side or inline diff view, with the changed words of each replaced line marked.

<h4 id="diffs-and-patches-unified-diffs">Unified diffs</h4>

Write, read and apply the format of `git diff`.

- [`formatUnifiedDiff`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/format-unified-diff/format-unified-diff.ts) — Writes the unified diff of `first` and `second`, the format of `git diff` and `diff -u`.
- [`parseUnifiedDiff`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/parse-unified-diff/parse-unified-diff.ts) — Reads the files of a unified diff, including `git diff` output.
- [`stringifyUnifiedDiff`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/stringify-unified-diff/stringify-unified-diff.ts) — Writes the files of a patch as unified diff text, the inverse of `parseUnifiedDiff`. A caller can drop files or hunks, or edit paths and lines, and write what is left.
- [`getUnifiedDiffRows`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/get-unified-diff-rows/get-unified-diff-rows.ts) — Returns the rows of a side by side or inline diff view for one file of a patch, hunk by hunk, when the two texts are not at hand.
- [`applyUnifiedDiff`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/apply-unified-diff/apply-unified-diff.ts) — Applies the hunks of one file to `text`.
- [`revertUnifiedDiff`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/revert-unified-diff/revert-unified-diff.ts) — Takes the hunks of one file back out of `text`, which gives the text as it was before the patch.

<h4 id="diffs-and-patches-text-edits">Text edits</h4>

Replace passages of a text, or apply a V4A diff, without line numbers.

- [`applyTextEdits`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/apply-text-edits/apply-text-edits.ts) — Applies "replace this passage with that one" edits to `text`, in order: all of them or none. This is the edit format of a `str_replace` tool.
- [`applyV4aDiff`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/apply-v4a-diff/apply-v4a-diff.ts) — Applies the V4A diff of one file to `text`: all of it or none. V4A is the format of OpenAI's `apply_patch` tool, whose sections have no line numbers.

<h3 id="highlighting-functions">Highlighting</h3>

<h4 id="highlighting-highlighting">Highlighting</h4>

Colour code as HTML or as data, and load a theme for it.

- [`highlightCode`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/highlight-code/highlight-code.ts) — Colours code: returns it as HTML with a class on each coloured piece.
- [`tokenizeCode`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/tokenize-code/tokenize-code.ts) — Splits code into coloured pieces, line by line.
- [`loadCodeTheme`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/load-code-theme/load-code-theme.ts) — Loads the CSS of a theme for the HTML of `highlightCode`.

<h3 id="git-functions">Git</h3>

<h4 id="git-commit-messages">Commit messages</h4>

Read a commit message.

- [`parseConventionalCommit`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/parse-conventional-commit/parse-conventional-commit.ts) — Reads a Conventional Commits 1.0.0 message.

<h4 id="git-repositories">Repositories</h4>

Read the URL of a repository, and write or read the web address of a file, a commit, a pull request or an issue in it.

- [`parseGitUrl`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/parse-git-url/parse-git-url.ts) — Reads the URL of a remote git repository into its host, owner and name.
- [`createGitWebLink`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/create-git-web-link/create-git-web-link.ts) — Returns the web address of a repository, or of a file, a folder, a commit, a comparison, a pull request or an issue in it, from the URL git uses.
- [`parseGitWebLink`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/parse-git-web-link/parse-git-web-link.ts) — Reads the web address of a repository, or of a file, a folder, a commit, a comparison, a pull request or an issue in it, on GitHub, GitLab or Bitbucket Cloud.

<h4 id="git-ignore-rules-and-branches">Ignore rules and branches</h4>

Answer as git would, without running it.

- [`isGitIgnored`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/is-git-ignored/is-git-ignored.ts) — Reports whether the rules of a `.gitignore` file ignore a path.
- [`isGitBranchName`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/is-git-branch-name/is-git-branch-name.ts) — Reports whether `name` can be the name of a git branch.

<h3 id="globs-functions">Globs</h3>

<h4 id="globs-globs">Globs</h4>

Match one path or many, escape a name, or find the folder a pattern starts in.

- [`matchesGlob`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/matches-glob/matches-glob.ts) — Reports whether `path` matches a glob `pattern`, or a list of patterns with `!` exclusions.
- [`createGlobMatcher`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/create-glob-matcher/create-glob-matcher.ts) — Makes a function that tests paths against one glob `pattern`, or a list of patterns with `!` exclusions, that is read once.
- [`escapeGlob`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/escape-glob/escape-glob.ts) — Escapes the glob characters of `text`, so the pattern matches only that text.
- [`splitGlob`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/split-glob/split-glob.ts) — Splits a glob into the folder it starts in and the part that has wildcards.

<h3 id="versions-functions">Versions</h3>

<h4 id="versions-reading">Reading</h4>

Read a version, or find one.

- [`parseVersion`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/parse-version/parse-version.ts) — Reads a SemVer 2.0.0 version into its parts, or gives `undefined` when the text is not one.
- [`extractVersion`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/extract-version/extract-version.ts) — Finds the first version in a text and gives it with three numeric parts, or `undefined` when there is none.

<h4 id="versions-comparing">Comparing</h4>

Order versions and name what changed.

- [`compareVersions`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/compare-versions/compare-versions.ts) — Says which of two versions is the higher: `-1` when `first` is lower, `0` when they are equal and `1` when `first` is higher.
- [`getVersionDifference`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/get-version-difference/get-version-difference.ts) — Names the highest part in which two versions differ.
- [`findLatestVersion`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/find-latest-version/find-latest-version.ts) — Gives the highest version of a list, as it was written, or `undefined` when none fits.

<h4 id="versions-ranges-and-releases">Ranges and releases</h4>

Test a version, or make the next one.

- [`satisfiesVersionRange`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/satisfies-version-range/satisfies-version-range.ts) — Reports whether a version fits a range written as in a `package.json`.
- [`incrementVersion`](https://github.com/sgx4u/toolkit/blob/release/code/v1/packages/code/src/increment-version/increment-version.ts) — Gives the next version after `version`, or `undefined` when the text is not a version with three numeric parts.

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
