<div align="center">
    <a href="https://github.com/sgx4u/toolkit">
        <img src="https://github.com/sgx4u/toolkit/blob/develop/logo.svg?raw=true" width="75" alt="SGX4U" />
    </a>

<h1 align="center">🌟 @sgx4u/india 🌟</h1>

<h3 align="center">Validates and parses Indian identifiers and formats.</h3>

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

`@sgx4u/india` checks and parses Aadhaar, PAN, GSTIN, IFSC, UPI ID, PIN code, and Indian mobile numbers. Each check is a named export, so a caller can import one identifier and leave the rest out. Checksums are verified where a public algorithm exists: Verhoeff for Aadhaar, and the base-36 check character for GSTIN. PAN has no public check digit.

Indian number formatting is already solved elsewhere. Use `Intl.NumberFormat("en-IN")` for amounts such as `₹12,34,567.50`. Use `@sgx4u/number/words/en-IN` for lakh and crore words. This package does not format currency or spell numbers.

Experimental (`0.x`). Breaking changes may land in minor versions until 1.0.0.

The parameter list for every export is in [FUNCTIONS.md](./FUNCTIONS.md).

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/india       # pnpm
npm install @sgx4u/india    # npm
yarn add @sgx4u/india       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). The only runtime dependency is `@sgx4u/string`, and only the PIN helpers import it.

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    isAadhaar,
    maskPan,
    normalizeIndianMobileNumber,
    parseGstin,
} from "@sgx4u/india";

isAadhaar("2341 2341 2346"); // true
maskPan("ABCPD1234F"); // "XXXXXX234F"
normalizeIndianMobileNumber("098765-43210"); // "+919876543210"
parseGstin("27ABCPD1234F1ZC")?.stateName; // "Maharashtra"
```

Standard Schema validators live on a separate entry:

```ts
import { aadhaarSchema } from "@sgx4u/india/schema";

aadhaarSchema["~standard"].validate("2341 2341 2346");
// { value: "234123412346" }
```

<br />

<h2 id="identifiers">🪪 Identifiers</h2>

Every input is trimmed. PAN, GSTIN, and IFSC accept either letter case and return uppercase, but only for ASCII letters: a letter that Unicode uppercases to an ASCII one, such as `ſ` or `ı`, is rejected and not folded. A non-string makes `is*` return `false` and every other function return `undefined`. Nothing in this package throws for a bad value.

`isAadhaar` accepts 12 digits, or groups of four separated by single spaces or single hyphens. The first digit is 2 to 9. The last digit is a Verhoeff check.

`isPan` and `parsePan` accept `AAAAA9999A` after uppercasing. The fourth character is the holder: `P` individual, `C` company, `H` Hindu undivided family, `F` firm, `A` association of persons, `T` trust, `B` body of individuals, `L` local authority, `J` artificial juridical person, `G` government. The last letter is not verified.

`isGstin` and `parseGstin` accept a regular 15-character GSTIN: state code, a valid PAN, an entity number `1`–`9` or `A`–`Z`, the letter `Z`, and a base-36 check character. Code `25` is the legacy code for Dadra and Nagar Haveli and Daman and Diu, and code `26` is the canonical code. Both return that merged name. Code `28` is rejected. Codes `96` and `99` are rejected because the GSTN lists disagree on which one means other countries. A UIN or non-resident number that is not this regular shape is rejected. TDS and TCS numbers that use the regular shape are accepted, because that shape has no separate marker for them.

`isIfsc` and `parseIfsc` accept four letters, the digit `0`, and six alphanumerics. There is no branch directory here.

`isUpiId` is a lenient shape check: one `@`, a local part of 2 to 256 letters, digits, `.`, `-`, or `_`, and a handle of 2 to 64 letters. A dotted handle is rejected, so an email address is not a UPI ID. It does not claim to match an NPCI specification, and it does not check that the ID exists.

`isPinCode` accepts six digits whose first digit is 1 to 9, or `NNN NNN` with one space. The digit check is `isPostalCode` for India, from `@sgx4u/string/validators/locale`. `getPinCodeRegion` adds the India Post region and the two-digit postal circle. Prefixes the circle table does not list return a region and `circle: undefined`. There is no per-office data.

`isIndianMobileNumber` and `normalizeIndianMobileNumber` accept ten digits starting with 6 to 9. An optional prefix is `+91`, `91`, or `0`. Single spaces or hyphens may separate groups. The normalized form is `+91` and the ten digits.

`maskAadhaar` returns `XXXX XXXX` and the last four digits. `maskPan` returns `XXXXXX` and the last four characters. An invalid input returns `undefined`, so a mask never hides a wrong value.

There is no `createIndia` factory. Nothing is configured once.

<br />

<h2 id="functions">📘 Functions</h2>

### Checks and parsing

- [`isAadhaar`](./src/is-aadhaar/is-aadhaar.md) reports whether a value is a 12-digit Aadhaar number with a valid Verhoeff check digit.
- [`maskAadhaar`](./src/mask-aadhaar/mask-aadhaar.md) returns a valid Aadhaar number in the UIDAI masked form `XXXX XXXX 1234`.
- [`isPan`](./src/is-pan/is-pan.md) reports whether a value is a PAN in the `AAAAA9999A` shape with a known holder type.
- [`parsePan`](./src/parse-pan/parse-pan.md) reads a PAN into its uppercase form and holder type.
- [`maskPan`](./src/mask-pan/mask-pan.md) returns a valid PAN with every character masked except the last four.
- [`isGstin`](./src/is-gstin/is-gstin.md) reports whether a value is a 15-character GSTIN with a valid PAN and check character.
- [`parseGstin`](./src/parse-gstin/parse-gstin.md) reads a GSTIN into its state, PAN, entity number, and check character.
- [`isIfsc`](./src/is-ifsc/is-ifsc.md) reports whether a value is an 11-character IFSC.
- [`parseIfsc`](./src/parse-ifsc/parse-ifsc.md) reads an IFSC into its bank code and branch code.
- [`isUpiId`](./src/is-upi-id/is-upi-id.md) reports whether a value has the lenient, low-confidence shape of a UPI ID.
- [`isPinCode`](./src/is-pin-code/is-pin-code.md) reports whether a value is a six-digit Indian PIN code.
- [`getPinCodeRegion`](./src/get-pin-code-region/get-pin-code-region.md) reads the India Post region and postal circle of a PIN code.
- [`isIndianMobileNumber`](./src/is-indian-mobile-number/is-indian-mobile-number.md) reports whether a value is an Indian mobile number.
- [`normalizeIndianMobileNumber`](./src/normalize-indian-mobile-number/normalize-indian-mobile-number.md) returns an Indian mobile number in the form `+91` and ten digits.

### Standard Schema

Import these from `@sgx4u/india/schema`.

- [`aadhaarSchema`](./src/aadhaar-schema/aadhaar-schema.md) validates an Aadhaar number.
- [`PanSchema`](./src/pan-schema/pan-schema.md) validates a PAN.
- [`GstinSchema`](./src/gstin-schema/gstin-schema.md) validates a GSTIN.
- [`IfscSchema`](./src/ifsc-schema/ifsc-schema.md) validates an IFSC.
- [`UpiIdSchema`](./src/upi-id-schema/upi-id-schema.md) validates a UPI ID.
- [`PinCodeSchema`](./src/pin-code-schema/pin-code-schema.md) validates an Indian PIN code.
- [`indianMobileNumberSchema`](./src/indian-mobile-number-schema/indian-mobile-number-schema.md) validates an Indian mobile number.

<br />

<h2 id="errors">🚧 Errors</h2>

Invalid input returns `undefined`, or `false` for an `is*` check. A schema returns `{ issues: [{ message }] }`. No export throws for a value of the wrong type, a bad checksum, or an unknown state code.

<br />

<h2 id="out-of-scope">🚫 Out of scope</h2>

v0 does not format currency or spell numbers. It does not ship IFSC branch rows, a PIN-to-office directory, or bank names. It does not check voter ID, passport, driving licence, vehicle registration, CIN, LLPIN, TAN, or ABHA, and it does not call a government API.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. The same source runs in browsers, workers, and Node. It uses string checks and has no Node built-ins. `isPinCode`, `getPinCodeRegion`, and `PinCodeSchema` import `isPostalCode` from `@sgx4u/string/validators/locale`. The other exports do not.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](../../LICENSE) © 2026 Subhajit Ghosh
