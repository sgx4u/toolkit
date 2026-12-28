<div align="center">
<h1 align="center">⚙️ @sgx4u/id ⚙️</h1>

<h3 align="center">Creates and reads ids: UUIDs, ULIDs, nano ids, snowflakes, prefixed ids and readable codes, from the secure random source.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/id` is 24 functions and two lists of constants that make ids and read them back. Every function is a named export of one entry point, so a bundler keeps only the ones you import. Its one dependency is [`@sgx4u/string`](https://github.com/sgx4u/toolkit/tree/production/packages/string).

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/id       # pnpm
npm install @sgx4u/id    # npm
yarn add @sgx4u/id       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    createNanoId,
    createPrefixedId,
    createReadableCode,
    createUuidV7,
    encodeNumericId,
    parseReadableCode,
} from "@sgx4u/id";

createUuidV7();
// a time-ordered UUID, such as "017f22e2-79b0-7cc3-98c4-dc0c0c07398f"

createNanoId();
// 21 URL-safe characters

createPrefixedId("user");
// "user_" and 22 characters

createReadableCode();
// a code such as "7KQ4-M9XT"

parseReadableCode("7kq4 m9xt");
// "7KQ4M9XT"

encodeNumericId({ id: 1234 });
// "nefiNU"
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **The random source is secure.** Random bytes come from `crypto.getRandomValues`, never `Math.random`. Without it a creator throws. Every character is equally likely.
- **Results can repeat in a test.** A creator that draws bytes takes `random`, and one that reads the clock takes `now`, a function that gives milliseconds since 1970.
- **Wrong arguments are a `RangeError`.** A length of 0 or a worker id of 2000 says so at once.
- **Text from outside gives `undefined`.** A reader never throws on the text it reads.
- **Times are `Date`.** Snowflake ids are `bigint` or text, never `number`, which cannot hold them exactly.
- **This package does not check ids.** `isUuid`, `isUlid`, `isNanoId` and `isMongoObjectId` are in [`@sgx4u/validate`](https://github.com/sgx4u/toolkit/tree/production/packages/validate).

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/FUNCTIONS.md) lists all 26 exports, 24 functions and 2 constants, in one table; `pnpm functions` writes it and these lines.

<h3 id="uuid">UUIDs</h3>

Create UUIDs and read the time out of them.

- [`createUuidV7`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/create-uuid-v7/create-uuid-v7.ts) — Creates a version 7 UUID, which starts with its creation time.
- [`createUuidV7Factory`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/create-uuid-v7-factory/create-uuid-v7-factory.ts) — Makes a function whose version 7 UUIDs always increase.
- [`UUID_NAMESPACES`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/constants/uuid-namespaces.constant.ts) — The standard namespaces of name-based UUIDs: DNS, URL, OID and X.500.
- [`createUuidV5`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/create-uuid-v5/create-uuid-v5.ts) — Creates the version 5 UUID of a name: the same name always gives the same id.
- [`getUuidTimestamp`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/get-uuid-timestamp/get-uuid-timestamp.ts) — Reads the creation time of a version 1, 6 or 7 UUID.

<h3 id="random-ids">Random ids, tokens and codes</h3>

Ids nobody can guess, and codes a person types.

- [`ID_ALPHABETS`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/constants/id-alphabets.constant.ts) — Named alphabets for ids, such as URL-safe, Base58 and no look-alikes.
- [`createNanoId`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/create-nano-id/create-nano-id.ts) — Creates a short random id that is safe in a URL.
- [`createToken`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/create-token/create-token.ts) — Creates a random token nobody can guess, such as for a password reset link.
- [`createNumericCode`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/create-numeric-code/create-numeric-code.ts) — Creates a random code of digits, such as the one sent by text message.
- [`createReadableCode`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/create-readable-code/create-readable-code.ts) — Creates a code a person can read out and type, such as `7KQ4-M9XT`.
- [`parseReadableCode`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/parse-readable-code/parse-readable-code.ts) — Reads a code a person typed and gives it in its plain form.

<h3 id="time-ordered">Time-ordered ids</h3>

ULIDs, MongoDB ObjectIds and snowflake ids.

- [`createUlid`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/create-ulid/create-ulid.ts) — Creates a ULID: 26 characters that start with the creation time.
- [`createUlidFactory`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/create-ulid-factory/create-ulid-factory.ts) — Makes a function whose ULIDs always increase.
- [`getUlidTimestamp`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/get-ulid-timestamp/get-ulid-timestamp.ts) — Reads the creation time of a ULID.
- [`createObjectId`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/create-object-id/create-object-id.ts) — Creates a 24-character hexadecimal id in the layout of a MongoDB ObjectId.
- [`getObjectIdTimestamp`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/get-object-id-timestamp/get-object-id-timestamp.ts) — Reads the creation time of a MongoDB ObjectId.
- [`createSnowflakeFactory`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/create-snowflake-factory/create-snowflake-factory.ts) — Makes a function that creates 64-bit snowflake ids.
- [`parseSnowflake`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/parse-snowflake/parse-snowflake.ts) — Reads the time, worker and counter of a snowflake id.

<h3 id="readable">Prefixed and short forms</h3>

Say what an id is for, shorten it, or hide the order of a number.

- [`createPrefixedId`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/create-prefixed-id/create-prefixed-id.ts) — Creates an id that says what it is for, such as `user_…`.
- [`parsePrefixedId`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/parse-prefixed-id/parse-prefixed-id.ts) — Splits an id such as `user_…` into its prefix and body.
- [`shortenUuid`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/shorten-uuid/shorten-uuid.ts) — Writes a UUID as 22 Base62 characters, for a shorter address.
- [`expandUuid`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/expand-uuid/expand-uuid.ts) — Turns the 22-character form of a UUID back into the UUID.
- [`encodeNumericId`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/encode-numeric-id/encode-numeric-id.ts) — Writes a database number as a short text whose neighbours look unrelated.
- [`decodeNumericId`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/decode-numeric-id/decode-numeric-id.ts) — Reads the number back from a text of `encodeNumericId`.
- [`encodeBase62`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/encode-base62/encode-base62.ts) — Encodes a number or bytes in Base62: digits, then uppercase, then lowercase letters.
- [`decodeBase62`](https://github.com/sgx4u/toolkit/blob/release/id/v1/packages/id/src/decode-base62/decode-base62.ts) — Decodes Base62 text to a number, or to bytes of a given length.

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
