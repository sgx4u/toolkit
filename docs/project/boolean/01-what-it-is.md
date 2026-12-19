<div align="center">
<h1 align="center">🌗 What @sgx4u/boolean Is 🌗</h1>

<h3 align="center">Reads a boolean from text, writes one as a word, and answers questions about lists of booleans and predicates.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_1/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 1 of 2" />
    <img src="https://img.shields.io/badge/PACKAGE-16a34a?style=for-the-badge&labelColor=353535" alt="Package" />
</p>
</div>

<br />

<h2 id="in-one-paragraph">💡 In one paragraph</h2>

`@sgx4u/boolean` is a set of 12 functions for the boolean jobs the language leaves you to write yourself: turn `"yes"`, `"off"`, `"1"` or `"oui"` into a boolean, write a boolean back as `"Yes"` or `"OFF"`, ask whether exactly one item of a list is `true`, or join several predicates into one. It never changes what you give it, it throws no error of its own, and it has no dependencies. An error from a predicate you pass reaches you.

<br />

<h2 id="what-you-can-do">🧩 What you can do with it</h2>

- Read a boolean from a setting, a form field or a command-line flag, in 36 languages, English among them
- Add your own yes and no words, and choose what an unknown value becomes
- Write a boolean as a word in seven styles, in lower case, sentence case or upper case
- List the words and the languages the package knows
- Count the `true` items of a list, and ask whether exactly one is `true`, whether all are the same, or whether most are `true`
- Join predicates so that all, any, none or exactly one must pass

Each area has its own list in the [Functions section of the package README](../../../packages/boolean/README.md#functions).

<br />

<h2 id="design">🚧 What it is built on</h2>

- It adds something over the language. A function is here only when it does more than one built-in does, so there is no wrapper for `!value`, `typeof`, `every` or `some`.
- It trusts your types. A function takes what its types say, and TypeScript reports a wrong call. `parseBoolean` is the one function that takes any value, because reading unknown data is its job. See [How it works](./02-how-it-works.md#types).
- It compares text one way: trimmed and in lower case.
- Every option goes on the call. If you want the same `locale` everywhere, write a small wrapper function.

<br />

<h2 id="where-it-stands">📍 Where it stands</h2>

The package is version 1.0.0 and is not on npm.

<br />

<p align="center">
    <a href="./README.md">↑ Contents</a>
    &nbsp;&middot;&nbsp;
    <a href="./02-how-it-works.md"><b>Next: How it works →</b></a>
</p>
