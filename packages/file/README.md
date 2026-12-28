<div align="center">
<h1 align="center">⚙️ @sgx4u/file ⚙️</h1>

<h3 align="center">Tells what a file is from its bytes, reads picture sizes, makes pictures smaller in the browser and checks accept lists, and on Node writes atomically, locks, and searches folders.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/file/v1/packages/file/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/file` is for programs that receive files or keep them. It answers questions about a file someone gave you, and on Node it writes, locks and finds files safely.

- [File types and names](#file-types-and-names): tell what a file is from its bytes, read the size of a picture, make it smaller before an upload, check an `accept` list and split a file name. Runs everywhere.
- [Files on disk](#files-on-disk): write a file in one step, lock it across processes, keep an untrusted path in its folder, and search folders. Needs Node, from `@sgx4u/file/node`.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/file       # pnpm
npm install @sgx4u/file    # npm
yarn add @sgx4u/file       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). `@sgx4u/file` runs in browsers, workers and Node; `@sgx4u/file/node` holds the functions that need Node.

<br />

<h2 id="file-types-and-names">File types and names</h2>

For a file you were given: in an upload, a drop on a page or a folder. Tell what it is from its content, read the size of a picture without decoding it, make a photo smaller in the browser, check the file against an `accept` list and split its name. Nothing here reads the disk: you pass the bytes.

<h3 id="file-types-and-names-usage">💡 Usage</h3>

```ts
import {
    detectFileType,
    fitDimensions,
    getImageDimensions,
    matchesFileAccept,
    resizeImage,
    splitFileName,
} from "@sgx4u/file";

// The first bytes of an upload. `file` is a browser `File`.
const bytes = new Uint8Array(await file.slice(0, 65_536).arrayBuffer());

detectFileType(bytes);
// { mimeType: "image/jpeg", extension: "jpg" }

getImageDimensions(bytes);
// { width: 3024, height: 4032, orientation: 6 }

fitDimensions({ width: 3024, height: 4032, boxWidth: 800, boxHeight: 800 });
// { width: 600, height: 800 }

// In a browser, before the upload.
const resized = await resizeImage({
    image: file,
    boxWidth: 1600,
    boxHeight: 1600,
});
const upload = resized?.blob ?? file;
// a photo of several megabytes becomes a few hundred kilobytes

matchesFileAccept({
    name: file.name,
    mimeType: file.type,
    accept: "image/*,.pdf",
});
// true

splitFileName("holiday.final.JPG");
// { stem: "holiday.final", extension: ".JPG" }
```

<h3 id="file-types-and-names-conventions">📏 Conventions</h3>

- **Bytes in, answer out.** The readers take a `Uint8Array`, which a Node `Buffer` is too. They never read past its end.
- **No answer is `undefined`.** An unknown format, a file cut before the answer and broken bytes give `undefined`. Nothing throws, except `fitDimensions` and `resizeImage` for a side that is not above 0, and `resizeImage` for a `quality` that is not from 0 to 1, outside a browser, or when the browser has no memory left.
- **A smaller picture is a new file.** `resizeImage` keeps the shape, turns a sideways photo upright and leaves out hidden data such as the place it was taken. It gives `undefined` for a picture the browser cannot read, such as HEIC in most browsers. Always check an upload on the server too.
- **Media types have the names of [`@sgx4u/http`](https://github.com/sgx4u/toolkit/tree/production/packages/http#readme)**, so `getMimeType` and `detectFileType` can be compared.
- **A type is not a proof of safety.** A signature says what a file claims to be in its content; the reader that uses it must still check it.
- **Safe names** are made by `toFilename` of [`@sgx4u/string`](https://github.com/sgx4u/toolkit/tree/production/packages/string#readme), and sizes are written by `formatBytes` of [`@sgx4u/number`](https://github.com/sgx4u/toolkit/tree/production/packages/number#readme).

<br />

<h2 id="files-on-disk">Files on disk</h2>

Import these functions from `@sgx4u/file/node`. They write, lock, find and list files where `node:fs` stops short: a state file that must never be half written, two processes that change the same file, a path from a request that must stay in its folder, and a search that leaves out what git ignores.

<h3 id="files-on-disk-usage">💡 Usage</h3>

```ts
import {
    findFiles,
    findUp,
    resolveInside,
    withFileLock,
    writeFileAtomic,
} from "@sgx4u/file/node";
import { readFile } from "node:fs/promises";

await writeFileAtomic({ path: "counter.txt", data: "0" });

await withFileLock({
    path: "counter.txt",
    run: async () => {
        const count = Number(await readFile("counter.txt", "utf8"));
        await writeFileAtomic({ path: "counter.txt", data: `${count + 1}` });
    },
});

await resolveInside({ directory: ".", path: "../secret" });
// { success: false, reason: "unsafePath" }

await findUp({ name: "package.json" });
// the absolute path of the nearest one, or undefined

await findFiles({ pattern: ["**/*.ts", "!**/*.test.ts"], usesGitIgnore: true });
// such as ["index.ts", "ui/a.ts"]
```

<h3 id="files-on-disk-conventions">📏 Conventions</h3>

- **Async only.** Every function returns a promise and takes one object of arguments.
- **Node's errors.** A file error rejects with Node's own error and `code`: a missing folder is `ENOENT`, as with `node:fs`. A lock not had or lost is a `FileLockError`, and an argument out of range is a `RangeError`.
- **Refused paths are results.** `resolveInside` returns `success` with the `path`, or a `reason`.
- **Results use the system's paths**, except `findFiles`, which returns relative paths with `/`.

<h3 id="files-on-disk-limits">🚧 Limits</h3>

- **A lock is advisory.** It stops only code that takes it. It is not fair and not re-entrant, and synchronous work or computer sleep longer than `staleAfter` can lose it.
- **An atomic write makes a new file.** Other hard links keep the old content, and access control lists and extended attributes are not copied.
- **Windows and open files.** A file that is open cannot be replaced, so `writeFileAtomic` tries for about 2 seconds. A file that several readers read without pause may never be free in that time. Under load, a read at the moment of the rename can reject with `ENOENT`.
- **A resolved path is checked once.** A link made after the call is not seen, and hard links are not detected.
- **Not every git ignore file is read.** `findFiles` reads `.gitignore` files, not `.git/info/exclude` or the global file.

<br />

<h2 id="conventions">📏 Conventions</h2>

These hold for the whole package. What differs is under each topic.

- **Two entry points.** Every function is a named export of `@sgx4u/file` or of `@sgx4u/file/node`, so a bundler keeps only the ones you import, and a browser bundle never meets a Node module.
- **Nothing is mutated.** No function changes its input.
- **Dependencies.** Four packages of the toolkit: [`@sgx4u/http`](https://github.com/sgx4u/toolkit/tree/production/packages/http#readme) for the table of media types, and for the Node functions [`@sgx4u/async`](https://github.com/sgx4u/toolkit/tree/production/packages/async#readme) for retries and queues, [`@sgx4u/code`](https://github.com/sgx4u/toolkit/tree/production/packages/code#readme) for globs and `.gitignore` rules and [`@sgx4u/validate`](https://github.com/sgx4u/toolkit/tree/production/packages/validate#readme) to check the text of a path.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/file/v1/packages/file/FUNCTIONS.md) lists all 12 in one table; `pnpm functions` writes it and these lines.

<h3 id="file-types-and-names-functions">File types and names</h3>

<h4 id="file-types-and-names-content">Content</h4>

Read the bytes of a file, and size a picture.

- [`fitDimensions`](https://github.com/sgx4u/toolkit/blob/release/file/v1/packages/file/src/fit-dimensions/fit-dimensions.ts) — Works out the size of a picture resized to fit a box, keeping its shape.
- [`resizeImage`](https://github.com/sgx4u/toolkit/blob/release/file/v1/packages/file/src/resize-image/resize-image.ts) — Makes a picture smaller in the browser, such as a photo before its upload.
- [`detectFileType`](https://github.com/sgx4u/toolkit/blob/release/file/v1/packages/file/src/detect-file-type/detect-file-type.ts) — Tells what a file is from its content, not from its name.
- [`getImageDimensions`](https://github.com/sgx4u/toolkit/blob/release/file/v1/packages/file/src/get-image-dimensions/get-image-dimensions.ts) — Reads the width and height of a picture without decoding it.

<h4 id="file-types-and-names-names-and-lists">Names and lists</h4>

Judge a file by its name and the type that was sent.

- [`matchesFileAccept`](https://github.com/sgx4u/toolkit/blob/release/file/v1/packages/file/src/matches-file-accept/matches-file-accept.ts) — Tells whether a file fits an `accept` list, as a file input reads it.
- [`splitFileName`](https://github.com/sgx4u/toolkit/blob/release/file/v1/packages/file/src/split-file-name/split-file-name.ts) — Splits a file name before its last extension.

<h3 id="files-on-disk-functions">Files on disk</h3>

Import these from `@sgx4u/file/node`.

- [`FileLockError`](https://github.com/sgx4u/toolkit/blob/release/file/v1/packages/file/src/file-lock-error/file-lock-error.ts) — The error of `withFileLock` when the lock could not be had or was lost.
- [`findFiles`](https://github.com/sgx4u/toolkit/blob/release/file/v1/packages/file/src/find-files/find-files.ts) — Lists the files below a folder that match a glob.
- [`findUp`](https://github.com/sgx4u/toolkit/blob/release/file/v1/packages/file/src/find-up/find-up.ts) — Finds the nearest file or folder with a name, in a folder or above it.
- [`resolveInside`](https://github.com/sgx4u/toolkit/blob/release/file/v1/packages/file/src/resolve-inside/resolve-inside.ts) — Turns an untrusted relative path into a path that cannot leave its folder, symbolic links included.
- [`withFileLock`](https://github.com/sgx4u/toolkit/blob/release/file/v1/packages/file/src/with-file-lock/with-file-lock.ts) — Runs work while holding a lock on a file, which one holder has at a time, also across processes.
- [`writeFileAtomic`](https://github.com/sgx4u/toolkit/blob/release/file/v1/packages/file/src/write-file-atomic/write-file-atomic.ts) — Writes a file so that a reader sees the old content or the new, never a part.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`, and `node` for `@sgx4u/file/node`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh
