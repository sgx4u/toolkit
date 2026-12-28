<div align="center">
<h1 align="center">⚙️ @sgx4u/qr-code ⚙️</h1>

<h3 align="center">Makes QR codes and barcodes as modules or an SVG picture, and QR codes as text for a terminal.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/qr-code/v1/packages/qr-code/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/qr-code` is 6 functions that make a QR code or a barcode from a text, for two-factor setup, a payment, a ticket, a Wi-Fi network or a link to open on a phone. The code is made where your program runs, so the text is never sent to an image service. Every function is a named export of one entry point, so a bundler keeps only the ones you import. There are no dependencies.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/qr-code       # pnpm
npm install @sgx4u/qr-code    # npm
yarn add @sgx4u/qr-code       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). Its types need TypeScript 5.7 or newer.

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import { createQrCode, formatQrCodeSvg } from "@sgx4u/qr-code";

const svg = formatQrCodeSvg({
    text: "https://example.com",
    title: "Open example.com",
});
// '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 33 33" …</svg>'

const code = createQrCode("https://example.com");
// { version: 2, size: 25, errorCorrection: "medium", modules: [[true, …], …] }
```

The SVG has no width or height, so it fills the element that holds it.

The toolkit writes the text of two common codes, and this package draws them: `formatOneTimePasswordUri` of [`@sgx4u/security`](https://github.com/sgx4u/toolkit/tree/production/packages/security) for an authenticator app, and `formatUpiLink` of [`@sgx4u/locale`](https://github.com/sgx4u/toolkit/tree/production/packages/locale) for a UPI payment. Pass the text either one returns to `formatQrCodeSvg`.

`formatWifiQrText` writes the text of a Wi-Fi network, which a phone camera reads and offers to join:

```ts
import { formatQrCodeSvg, formatWifiQrText } from "@sgx4u/qr-code";

const text = formatWifiQrText({ ssid: "Cafe", password: "secret123" });
// "WIFI:T:WPA;S:Cafe;P:secret123;;"
const svg = formatQrCodeSvg(text);
```

For a terminal, `formatQrCodeText` draws the code with block characters. Pass `isInverted` when the terminal shows dark text on a light background:

```ts
import { formatQrCodeText } from "@sgx4u/qr-code";

console.log(formatQrCodeText("https://example.com"));
```

`formatBarcodeSvg` draws a barcode: Code 128 for any ASCII text, Code 39, EAN-13, EAN-8, UPC-A and ITF-14. A missing check digit is added and a wrong one is refused:

```ts
import { createBarcode, formatBarcodeSvg } from "@sgx4u/qr-code";

const label = formatBarcodeSvg("ORDER-1042");
// '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 156 83" …</svg>'

createBarcode({ text: "400638133393", format: "ean13" })?.text;
// "4006381333931"
```

A canvas is drawn from the `modules` of `createQrCode`. Keep 4 light modules around the code.

<br />

<h2 id="conventions">📏 Conventions</h2>

- **The smallest code.** The smallest version that holds the text is picked, from 1 (21 modules a side) to 40 (177).
- **One form for the whole text.** Digits, or digits with capital letters, spaces and a few signs, take less space. Anything else is stored as UTF-8 bytes, so lowercase links and every language work.
- **Too long is `undefined`.** The most a code holds is 2,953 bytes, or 7,089 digits, at the level `"low"`.
- **A wrong value is an error.** A `margin` or `minimumVersion` outside its range throws a `RangeError`, and so does an unknown `errorCorrection` or `security`, a `height` that is not above 0, an unknown `format`, or a Wi-Fi name or password that `formatWifiQrText` cannot write. The message never holds the name or the password.
- **The types are the contract.** A function takes what its types say. `errorCorrection`, `format` and `security` are also checked at run time, because they often come from a form; do not rely on such a check for other arguments.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/qr-code/v1/packages/qr-code/FUNCTIONS.md) lists all 6 in one table; `pnpm functions` writes it and these lines.

- [`createBarcode`](https://github.com/sgx4u/toolkit/blob/release/qr-code/v1/packages/qr-code/src/create-barcode/create-barcode.ts) — Makes a barcode for a text or a number, as one row of dark and light modules.
- [`formatBarcodeSvg`](https://github.com/sgx4u/toolkit/blob/release/qr-code/v1/packages/qr-code/src/format-barcode-svg/format-barcode-svg.ts) — Makes a barcode for a text or a number, as the text of an SVG picture.
- [`createQrCode`](https://github.com/sgx4u/toolkit/blob/release/qr-code/v1/packages/qr-code/src/create-qr-code/create-qr-code.ts) — Makes a QR code for a text, as a grid of dark and light modules.
- [`formatQrCodeSvg`](https://github.com/sgx4u/toolkit/blob/release/qr-code/v1/packages/qr-code/src/format-qr-code-svg/format-qr-code-svg.ts) — Makes a QR code for a text, as the text of an SVG picture.
- [`formatQrCodeText`](https://github.com/sgx4u/toolkit/blob/release/qr-code/v1/packages/qr-code/src/format-qr-code-text/format-qr-code-text.ts) — Makes a QR code for a text, as lines of block characters for a terminal.
- [`formatWifiQrText`](https://github.com/sgx4u/toolkit/blob/release/qr-code/v1/packages/qr-code/src/format-wifi-qr-text/format-wifi-qr-text.ts) — Writes the `WIFI:` text of a network, which a phone camera reads from a QR code and offers to join.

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
