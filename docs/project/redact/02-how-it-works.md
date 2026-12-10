<div align="center">
<h1 align="center">⚙️ How @sgx4u/redact Works ⚙️</h1>

<h3 align="center">The rules the package follows, and where each part lives.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="behaviour">🧭 How it behaves</h2>

- `redact` swaps each detected value for a placeholder such as `<EMAIL_ADDRESS_1>` and returns a vault; `restore` puts the originals back; `style: "mask"` is one-way and records nothing.
- Each detector pairs a pattern with a validator from the toolkit's own packages (Luhn from `@sgx4u/string`, Verhoeff from `@sgx4u/india`), so a number that fails its check digit is not redacted.
- Detection is deterministic and runs in linear time; there is no model, and no name or address detection unless a custom detector adds it.
- `./stream` redacts and restores across chunk boundaries, holding back no more than `maximumHeldLength` characters.
- The vault holds the original values: callers store, expire and delete it with the same care, and never send it to a model.

<br />

<h2 id="entry-points">📦 What you can import</h2>

| Import                 | What is there                                                                                                                                                     |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@sgx4u/redact`        | `redact`, `restore`, `createRedactor` and the detectors (email, card, Aadhaar, PAN, UPI, IP address, phone numbers by country, API keys and tokens, private keys) |
| `@sgx4u/redact/stream` | `createRedactionStream` and `createRestorationStream`                                                                                                             |

The full list of functions, with what each takes and returns, is in the package's [README](../../../packages/redact/README.md) and `FUNCTIONS.md`. Every function also has its own short guide next to its code.

<br />

<h2 id="house-rules">🏠 The toolkit's house rules</h2>

- **Universal runtime.** The package avoids Node-only APIs unless it says otherwise, so it runs in browsers, Workers, Deno, Bun and Node.
- **Names.** An abbreviation is written as a word: `parseJson`, `isPan`, `baseUrl`.
- **Small root bundle.** Rarely used parts sit on subpaths, so a caller pays only for what they import.
- **Built from its siblings.** It reuses `@sgx4u/india` and `@sgx4u/string` instead of copying their code.

<br />

<p align="center">
    <a href="./01-what-it-is.md">← Previous: What it is</a>
    &nbsp;&middot;&nbsp;
    <a href="./README.md">↑ Contents</a>
</p>
