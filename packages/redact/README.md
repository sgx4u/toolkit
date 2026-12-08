<div align="center">
    <a href="https://github.com/sgx4u/toolkit">
        <img src="https://github.com/sgx4u/toolkit/blob/develop/logo.svg?raw=true" width="75" alt="SGX4U" />
    </a>

<h1 align="center">🌟 @sgx4u/redact 🌟</h1>

<h3 align="center">Finds personal data and secrets in text and replaces them with reversible placeholders or masks, also across stream chunks.</h3>

<p align="center">
    <a href="../../.github/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=develop&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="../../README.md">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/redact` finds personal data and secrets inside free text, swaps them for placeholders such as `<EMAIL_ADDRESS_1>` before the text goes to a model or a log, and puts the original values back in the reply. It also works on streams, so a value split across two chunks is still caught.

Each detector pairs a pattern that finds where a value might be in running text with a validator that decides whether it counts. The validators come from the toolkit's own packages: card numbers pass the Luhn check of `@sgx4u/string`, Aadhaar numbers the Verhoeff check of `@sgx4u/india`, and so on, so a number that fails its checksum is never redacted. Secret rules are ported from [gitleaks](https://github.com/gitleaks/gitleaks) (MIT); see [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md). Entity types use Presidio-style names (`EMAIL_ADDRESS`, `PHONE_NUMBER`, `IN_AADHAAR`).

Detection is deterministic and runs in linear time: every pattern is anchored and every repetition is bounded. There is no machine-learning model and no name or address detection; a custom detector can add either.

Experimental (`0.x`). Breaking changes may land in minor versions until 1.0.0.

The parameter list for every export is in [FUNCTIONS.md](./FUNCTIONS.md).

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/redact       # pnpm
npm install @sgx4u/redact    # npm
yarn add @sgx4u/redact       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). Its runtime dependencies are the toolkit's own `@sgx4u/string` and `@sgx4u/india`, for the validators and masks.

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import { redact, restore } from "@sgx4u/redact";

const { text, vault } = redact({
    text: "Mail jane@example.com or call +44 20 7946 0958.",
});
// text: "Mail <EMAIL_ADDRESS_1> or call <PHONE_NUMBER_1>."

const reply = await askModel(text); // "I emailed <EMAIL_ADDRESS_1>."
restore({ text: reply, vault }); // "I emailed jane@example.com."
```

Pass a detector constant to keep the bundle small, or `style: "mask"` for a one-way hint:

```ts
import { creditCardDetector, redact } from "@sgx4u/redact";

redact({
    text: "Card 4111 1111 1111 1111",
    detectors: [creditCardDetector],
    style: "mask",
}).text; // "Card **** **** **** 1111"
```

Streams live on a separate entry:

```ts
import {
    createRedactionStream,
    createRestorationStream,
} from "@sgx4u/redact/stream";

const { stream, vault } = createRedactionStream();
const redactedPrompt = promptStream.pipeThrough(stream);
const restoredReply = replyStream.pipeThrough(
    createRestorationStream({ vault }),
);
```

The redaction stream holds back only as much text as a value split across chunks needs, and never more than `maximumHeldLength` (32 768 characters by default). Its collision check keeps only text that could be a placeholder, so memory stays bounded however long the stream runs.

<br />

<h2 id="detectors">🔎 Detectors</h2>

| Name           | Entity types                                                                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `"secrets"`    | `PRIVATE_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `AWS_ACCESS_KEY_ID`, `GITHUB_TOKEN`, `STRIPE_API_KEY`, `SLACK_WEBHOOK_URL`, `SLACK_TOKEN`, `GOOGLE_API_KEY`, `JWT` |
| `"email"`      | `EMAIL_ADDRESS`                                                                                                                                                          |
| `"creditCard"` | `CREDIT_CARD`                                                                                                                                                            |
| `"aadhaar"`    | `IN_AADHAAR`                                                                                                                                                             |
| `"pan"`        | `IN_PAN` (uppercase only, so a lowercase word such as `hello1234w` is not taken for a PAN)                                                                               |
| `"upiId"`      | `IN_UPI_ID`                                                                                                                                                              |
| `"phone"`      | `PHONE_NUMBER`: E.164, India, North America, UK, Germany, France, Australia, Singapore, UAE                                                                              |
| `"ipAddress"`  | `IP_ADDRESS`                                                                                                                                                             |

Without `detectors`, every name is used in the order above. When matches overlap, the longest wins; a tie goes to the detector listed first.

A custom detector is `{ entityType, find }`, where `find(text)` returns `{ start, end }` ranges. It may add `mask(value)` for `style: "mask"` and `maximumLength` so a stream holds back enough text:

```ts
const ticketDetector = {
    entityType: "TICKET_ID",
    maximumLength: 12,
    find: (text) =>
        [...text.matchAll(/\bTKT-\d{8}\b/g)].map((match) => ({
            start: match.index,
            end: match.index + match[0].length,
        })),
};

redact({ text: "See TKT-12345678", detectors: [ticketDetector] }).text;
// "See <TICKET_ID_1>"
```

<br />

<h2 id="vault">🔐 The vault</h2>

`redact` returns a vault: a plain JSON object that maps each placeholder to its original value. Store it between the turns of a conversation and pass it back to `redact` so the same value keeps its placeholder and numbering continues. `redact` never changes the vault you pass in; it returns a new one.

The vault holds the original personal data and secrets. Store it, expire it, and delete it with the same care as the values themselves, and never send it to the model. `findings` carry positions and placeholders but no original values, so they are safe to log.

`style: "mask"` records nothing in the vault and cannot be reversed.

<br />

<h2 id="functions">📘 Functions</h2>

- [`redact`](./src/redact/redact.md) replaces personal data and secrets in text with reversible placeholders or masks.
- [`restore`](./src/restore/restore.md) replaces every placeholder the vault knows with its original value.
- [`createRedactor`](./src/create-redactor/create-redactor.md) returns `redact` and `restore` with default detectors, style, and placeholder format bound.
- [`createRedactionStream`](./src/create-redaction-stream/create-redaction-stream.md) returns a `TransformStream` that redacts text as it flows, catching values split across chunks.
- [`createRestorationStream`](./src/create-restoration-stream/create-restoration-stream.md) returns a `TransformStream` that restores placeholders in model output, including placeholders split across chunks.
- Detectors: [email](./src/email-detector/email-detector.md), [card](./src/credit-card-detector/credit-card-detector.md), [IP address](./src/ip-address-detector/ip-address-detector.md), [Aadhaar](./src/aadhaar-detector/aadhaar-detector.md), [PAN](./src/pan-detector/pan-detector.md), [UPI ID](./src/upi-id-detector/upi-id-detector.md), [phone numbers](./src/phone-number-detectors/phone-number-detectors.md), and [secrets](./src/secret-detectors/secret-detectors.md).

<br />

<h2 id="errors">🚧 Errors</h2>

No function throws because of what a string contains. A programming mistake throws a `TypeError` (wrong type, malformed vault) or a `RangeError` (unknown detector name or style, a custom detector range outside the text, a `formatPlaceholder` that repeats itself), with a message that names the function, the argument, and the received value in plain words, such as `redact: expected "detectors" to be an array, but received an object.` A stream errors with `TypeError` when a chunk is not a string.

<br />

<h2 id="out-of-scope">🚫 Out of scope</h2>

v0 has no ML or dictionary-based name and address detection, no non-Indian national IDs such as SSN or NI numbers (add them with a custom detector), no gitleaks `generic-api-key` rule (too many false positives), and no secretlint or GitHub secret-scanning prefixes yet. It does not redact object paths (use `maskValues` from `@sgx4u/object`), read file formats such as PDF, DOCX, or images, encrypt values in a format-preserving way, or build hashed or keyed placeholders.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. The same source runs in browsers, workers, Deno, Bun, edge runtimes, and Node. It uses no Node built-ins; the stream subpath uses the web-standard `TransformStream`.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](../../LICENSE) © 2026 Subhajit Ghosh. Secret rules from gitleaks, MIT © 2019 Zachary Rice; see [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md).
