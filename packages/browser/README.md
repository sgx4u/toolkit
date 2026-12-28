<div align="center">
<h1 align="center">⌨️ @sgx4u/browser ⌨️</h1>

<h3 align="center">Helpers for web pages: keyboard shortcuts that fit each computer and keyboard, and saving a file from the page.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/browser/v1/packages/browser/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/browser` holds what a web page needs and the browser does not give. It runs keyboard shortcuts, writes them as the reader's computer shows them, such as `⌘K` or `Ctrl+K`, and saves data the page has made as a file. Every function is a named export of one entry point.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/browser       # pnpm
npm install @sgx4u/browser    # npm
yarn add @sgx4u/browser       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import { formatShortcut, listenForShortcuts, saveFile } from "@sgx4u/browser";

const stop = listenForShortcuts({
    shortcuts: {
        "mod+k": () => openSearch(),
        "g i": () => goToInbox(), // G, then I
        "?": () => showHelp(),
    },
});
stop(); // when the page or component goes away

formatShortcut({ shortcut: "mod+k" });
// "⌘K" on a Mac, "Ctrl+K" elsewhere

saveFile({ data: csv, name: "orders.csv", mimeType: "text/csv" });
```

In React, listen in an effect, which stops by itself:

```tsx
useEffect(
    () => listenForShortcuts({ shortcuts: { "mod+k": () => setIsOpen(true) } }),
    [],
);
```

In a key handler you already have:

```tsx
import { matchesShortcut } from "@sgx4u/browser";

<textarea
    onKeyDown={(event) => {
        if (matchesShortcut({ event, shortcut: "mod+enter" })) send();
    }}
/>;
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **How a shortcut is written.** Keys pressed together are joined by `+`, and presses that follow each other are split by a space. `mod` is Command on a Mac, an iPhone or an iPad, and Control elsewhere. `parseShortcut` lists the names of the modifiers and keys.
- **The modifiers must be exact.** `mod+k` does not run for Control, Shift and K. Signs are written as they are: `"?"`, not `"shift+/"`.
- **Typing is left alone.** In a field, `"?"` and `"g i"` do nothing, while `"mod+k"`, `"escape"` and `"f2"` still run, and so does one that edits, such as `"mod+a"`. A character that Option writes on a Mac is left alone too, such as `alt+l`. Enter and Space stay with a button or link that has the focus, the arrows with a slider or radio button, and both Space and the arrows with a video or audio player that shows its controls.
- **Every keyboard.** Letters follow the layout of the user, French and German ones included. For a digit, for a key that writes a letter of another alphabet, and with Option on a Mac, the place of the key counts, so `"1"` is the key of `&` on a French keyboard. A sign named with Shift, such as `"shift+/"`, also matches at its place on an English keyboard, so write `"?"` where the sign is meant. A sign alone, such as `"["`, also matches when Option writes it.
- **The browser keeps some shortcuts.** A page never sees `mod+w`, `mod+t` or `mod+n` in most browsers.
- **On a server** nobody knows the computer of the reader, so `formatShortcut` writes `Ctrl+K`. Pass `isApple`, such as from the `User-Agent` header, or write shortcuts after the page has loaded.
- **Your mistake throws.** Text that is no shortcut is a `RangeError`, and so is a shortcut that finishes within another, such as `"g"` beside `"g i"`, and a negative `maximumDelay`. `parseShortcut` gives `undefined` instead, for text a user typed.

To make a picture smaller before an upload, use `resizeImage` of [`@sgx4u/file`](https://github.com/sgx4u/toolkit/tree/production/packages/file#readme).

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/browser/v1/packages/browser/FUNCTIONS.md) lists all 5 in one table; `pnpm functions` writes it and these lines.

- [`listenForShortcuts`](https://github.com/sgx4u/toolkit/blob/release/browser/v1/packages/browser/src/listen-for-shortcuts/listen-for-shortcuts.ts) — Runs a function for each keyboard shortcut, until the returned function is called.
- [`matchesShortcut`](https://github.com/sgx4u/toolkit/blob/release/browser/v1/packages/browser/src/matches-shortcut/matches-shortcut.ts) — Tells whether a pressed key is a shortcut, for a handler you already have.
- [`formatShortcut`](https://github.com/sgx4u/toolkit/blob/release/browser/v1/packages/browser/src/format-shortcut/format-shortcut.ts) — Writes a shortcut as the computer of the reader shows it, such as `⌘K` or `Ctrl+K`.
- [`parseShortcut`](https://github.com/sgx4u/toolkit/blob/release/browser/v1/packages/browser/src/parse-shortcut/parse-shortcut.ts) — Reads the text of a keyboard shortcut into its presses.
- [`saveFile`](https://github.com/sgx4u/toolkit/blob/release/browser/v1/packages/browser/src/save-file/save-file.ts) — Saves data the page has made as a file on the computer of the user.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. `listenForShortcuts` and `saveFile` need a page. The other functions run everywhere, so a server can call them too. The type declarations name types of the browser, so a TypeScript project without the `DOM` library needs `skipLibCheck`.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh
