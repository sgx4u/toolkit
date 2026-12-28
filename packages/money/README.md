<div align="center">
<h1 align="center">⚙️ @sgx4u/money ⚙️</h1>

<h3 align="center">Adds, splits, taxes, discounts, converts, formats and parses money as exact integers of minor units, with loan, interest and rate of return calculations.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/money` is 32 functions that work with money without losing or creating a minor unit: arithmetic, splitting, tax, discounts, conversion, formatting, parsing, and interest, loan and rate of return calculations. Every function is a named export of one entry point, so a bundler keeps only the ones you import. Its one dependency is `@sgx4u/number`.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/money       # pnpm
npm install @sgx4u/money    # npm
yarn add @sgx4u/money       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    addTax,
    calculateLoanPayment,
    formatMoney,
    fromMajorUnits,
    splitMoneyEvenly,
} from "@sgx4u/money";

const price = fromMajorUnits({ value: "19.99", currency: "USD" });
// { amount: 1999, currency: "USD" }

addTax({ net: price, rate: 18 }).gross;
// { amount: 2359, currency: "USD" }

splitMoneyEvenly({ money: price, count: 3 }).map((part) => part.amount);
// [667, 666, 666]

formatMoney({ money: price });
// "$19.99"

calculateLoanPayment({
    principal: { amount: 1_000_000, currency: "USD" },
    rate: 8,
    payments: 10,
});
// { amount: 103703, currency: "USD" }
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **A money value is `{ amount, currency }`.** `amount` is a safe integer of minor units, such as cents, and `currency` is three capital letters. It is plain data, so it goes through JSON and a database as it is.
- **Minor digits follow ISO 4217**, from a table in the package: 0 for JPY, 2 for USD and HUF, 3 for KWD.
- **A rate is in percent.** 18 is 18%, for tax, discount and interest.
- **Amounts are rounded as they are reported**, with a named mode: `"halfExpand"` by default, and `"halfEven"` for conversion. A single result is rounded once, at the end. Each line of `sumLineItems`, each discount and each tax is rounded as it is listed, so the listed parts add up to the total.
- **A percentage discount can have a `maximum`**, as in 20% off, up to 50 dollars: `{ percent: 20, maximum }`.
- **A wrong value throws a `RangeError`** that names the function: mixed currencies, an unsafe result, a negative count. The types are not checked again at run time, so a `null` or a missing field in outside data can throw a `TypeError`; check such data against the types first. For text it cannot read exactly, `parseMoney` gives `undefined` and `fromMajorUnits` throws.
- **Nothing is mutated.**

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/FUNCTIONS.md) lists all 32 in one table; `pnpm functions` writes it and these lines.

<h3 id="values">Values</h3>

Create money values and write them as decimals.

- [`createMoney`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/create-money/create-money.ts) — Creates a money value from minor units and a currency code.
- [`fromMajorUnits`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/from-major-units/from-major-units.ts) — Creates a money value from a decimal string or number of major units.
- [`toMajorUnits`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/to-major-units/to-major-units.ts) — Returns the exact decimal string of a money value, in major units.
- [`isMoney`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/is-money/is-money.ts) — Tells whether a value is a well-formed money value.
- [`getCurrencyExponent`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/get-currency-exponent/get-currency-exponent.ts) — Returns the number of minor digits of a currency.

<h3 id="arithmetic">Arithmetic</h3>

Add, multiply and compare.

- [`addMoney`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/add-money/add-money.ts) — Adds two money values of one currency.
- [`subtractMoney`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/subtract-money/subtract-money.ts) — Subtracts one money value from another of the same currency.
- [`multiplyMoney`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/multiply-money/multiply-money.ts) — Multiplies a money value by a factor, rounding once.
- [`divideMoney`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/divide-money/divide-money.ts) — Divides a money value by a number, rounding once.
- [`sumMoney`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/sum-money/sum-money.ts) — Adds a list of money values of one currency.
- [`sumMoneyByCurrency`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/sum-money-by-currency/sum-money-by-currency.ts) — Adds a list of money values, with one total for each currency.
- [`compareMoney`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/compare-money/compare-money.ts) — Compares two money values of one currency.

<h3 id="splitting-tax-and-discount">Splitting, tax and discount</h3>

Split a total, work out tax and discounts, and price lines and tiers.

- [`allocateMoney`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/allocate-money/allocate-money.ts) — Splits a money value by ratios into parts that add up to it exactly.
- [`splitMoneyEvenly`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/split-money-evenly/split-money-evenly.ts) — Splits a money value into equal parts that add up to it exactly.
- [`addTax`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/add-tax/add-tax.ts) — Adds tax to a net price.
- [`extractTax`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/extract-tax/extract-tax.ts) — Takes the tax out of a price that includes it.
- [`addTaxes`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/add-taxes/add-taxes.ts) — Adds several taxes to a net price.
- [`extractTaxes`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/extract-taxes/extract-taxes.ts) — Takes several taxes out of a price that includes them.
- [`applyDiscount`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/apply-discount/apply-discount.ts) — Takes a percentage or a fixed amount off a price.
- [`applyDiscounts`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/apply-discounts/apply-discounts.ts) — Applies several discounts to a price, in order, and reports what each took off.
- [`roundToCashIncrement`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/round-to-cash-increment/round-to-cash-increment.ts) — Rounds a money value to a multiple of the smallest coin in use.
- [`sumLineItems`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/sum-line-items/sum-line-items.ts) — Totals the priced lines of an invoice or a cart, with the tax of each rate or named tax.
- [`calculateTieredAmount`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/calculate-tiered-amount/calculate-tiered-amount.ts) — Prices a quantity by tiers, as usage billing, quantity discounts and tax slabs do.

<h3 id="converting-and-formatting">Converting and formatting</h3>

Convert with your rate, write for a locale and read back.

- [`convertMoney`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/convert-money/convert-money.ts) — Converts a money value to another currency with a rate you give.
- [`formatMoney`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/format-money/format-money.ts) — Writes a money value for a locale.
- [`formatMoneyCompact`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/format-money-compact/format-money-compact.ts) — Writes a money value in a short form, such as `$1.2K`.
- [`formatMoneyRange`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/format-money-range/format-money-range.ts) — Writes a range of two amounts for a locale, such as a price range.
- [`parseMoney`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/parse-money/parse-money.ts) — Reads an amount written for a locale into a money value of a currency you name.

<h3 id="finance">Finance</h3>

Interest, loans and returns.

- [`calculateCompoundInterest`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/calculate-compound-interest/calculate-compound-interest.ts) — Returns the future value of a principal with compound interest and optional regular deposits.
- [`calculateLoanPayment`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/calculate-loan-payment/calculate-loan-payment.ts) — Returns the fixed payment that repays a loan, the EMI.
- [`createAmortizationSchedule`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/create-amortization-schedule/create-amortization-schedule.ts) — Lists every payment of a loan with its interest, principal and the balance left.
- [`calculateInternalRateOfReturn`](https://github.com/sgx4u/toolkit/blob/release/money/v1/packages/money/src/calculate-internal-rate-of-return/calculate-internal-rate-of-return.ts) — Returns the yearly rate of return of dated cash flows, in percent, the `XIRR` of a spreadsheet.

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
