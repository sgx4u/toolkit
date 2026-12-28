<div align="center">
<h1 align="center">⚙️ @sgx4u/number ⚙️</h1>

<h3 align="center">Decimal arithmetic, rounding, ranges and numbers read from text, with statistics, unit conversion and random numbers.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/number` is for the math of an app: arithmetic that gives the decimals you expect, numbers read from text in any locale, and the statistics, units and random numbers around them. Every function is a named export of one entry point, so a bundler keeps only the ones you import. There are no dependencies.

- [Numbers](#numbers) — decimal arithmetic, rounding, percentages, ranges, and numbers, money and byte sizes read from text.
- [Statistics](#statistics) — sums, averages, spread, percentiles, histograms, outliers and correlation.
- [Units](#units) — convert a measure, or write it in several units, such as feet and inches.
- [Random numbers](#random-numbers) — integers, numbers and bell curve samples, from a seeded or a secure source.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/number       # pnpm
npm install @sgx4u/number    # npm
yarn add @sgx4u/number       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="numbers">Numbers</h2>

Arithmetic and rounding that follow the decimals you wrote, percentages, ranges, axis ticks and interpolation, integer math, numbers, money, byte sizes and arithmetic read from text, Roman numerals, and a total split by weights with no unit lost.

<h3 id="numbers-usage">💡 Usage</h3>

```ts
import {
    addPrecise,
    allocateByWeights,
    formatBytes,
    parseCurrency,
    parseLocaleNumber,
    roundNumber,
    toRomanNumeral,
} from "@sgx4u/number";

addPrecise({ first: 0.1, second: 0.2 });
// 0.3

roundNumber({ value: 1.005, precision: 2 });
// 1.01

parseLocaleNumber({ text: "1.234,56", locale: "de" });
// 1234.56

parseCurrency("$1,234.50");
// 1234.5

formatBytes(1_500_000);
// "1.5 MB"

toRomanNumeral(1994);
// "MCMXCIV"

allocateByWeights({ total: 100, weights: [1, 1, 1] });
// [34, 33, 33]
```

<h3 id="numbers-conventions">📏 Conventions</h3>

- **No answer means `undefined`.** A division by zero, reversed bounds, an overflow or text that cannot be read gives `undefined`, and so does a number that is not finite in most functions; each function's documentation says what it does. A test such as `isPrime` gives `false`.
- **Decimals as written.** The precise, rounding and percentage functions work on the decimal text of each number, so `0.1 + 0.2` is `0.3`. They still take and return ordinary numbers.
- **A locale decides the signs.** `parseLocaleNumber`, `parsePercent` and `parseCurrency` take digits and separators from `Intl`, and read the digits 0 to 9 in every locale. `"en"` is the default where the locale is optional. `parseCurrency` uses the separators the locale writes money with, which can differ from those of plain numbers. `parseCompactNumber` reads the short and long compact words the locale writes, before or after the number, and the English suffixes. A locale that is not a valid language tag, such as `de_DE`, gives `undefined`. `extractNumbers` has no locale: the comma groups digits and the dot is the decimal sign. For a valid tag that the runtime has no data for, such as `xx`, `Intl` uses the default locale of the machine, so check a tag from outside with `Intl.NumberFormat.supportedLocalesOf`.
- **Digit groups are checked.** Where a locale reads groups, the last has three digits and those before it three, or two as in India, so `1,50` in `en` is `undefined` and not 150.
- **Text is never run.** `evaluateExpression` reads arithmetic only.
- **Argument shape.** A function with one required value takes it bare, or in one flat object with its options.
- **Sharing is in whole units.** `allocateByWeights` works on integers. Pass cents, not euros.

<br />

<h2 id="statistics">Statistics</h2>

Describe a list of numbers: sums, averages, spread, percentiles, a histogram, outliers, scaling, the interval of a proportion, correlation, a regression line and downsampling for charts.

<h3 id="statistics-usage">💡 Usage</h3>

```ts
import {
    binItems,
    findOutliers,
    getCorrelation,
    getMean,
    getMedian,
    getPercentile,
    getPercentileRank,
    getQuartiles,
    getStandardDeviation,
    getZScore,
} from "@sgx4u/number";

getMean([1, 2, 3, 4]);
// 2.5

getMedian({ array: [{ price: 5 }, { price: 9 }, { price: 7 }], by: "price" });
// 7

getPercentile({ array: [1, 2, 3, 4], percentile: 50 });
// 2.5

getPercentileRank({ array: [1, 2, 3, 4, 5], value: 4 });
// 75

getStandardDeviation([1, 2, 3]);
// 1

getZScore({ array: [1, 2, 3], value: 4 });
// 2

getQuartiles([1, 2, 3, 4, 5]);
// { lower: 2, median: 3, upper: 4, interquartileRange: 2 }

findOutliers([1, 2, 3, 4, 5, 6, 7, 8, 9, 100]);
// [100]

getCorrelation({
    array: [
        [1, 2],
        [2, 4],
        [3, 6],
    ],
    x: 0,
    y: 1,
});
// 1

binItems({ array: [1, 2, 3, 4, 5], binCount: 2 });
// [
//     { start: 1, end: 3, count: 2, items: [1, 2] },
//     { start: 3, end: 5, count: 3, items: [3, 4, 5] },
// ]
```

<h3 id="statistics-conventions">📏 Conventions</h3>

- **Numbers, or items with `by`.** A function takes an array of numbers, or any array with a `by` that reads a number: the key of a number property, or a function. Where a function does arithmetic, an array of text does not compile, and neither does a key that holds text, a `Date` or `undefined`. The same holds for `x`, `y`, `value` and `weight`. Code with a type parameter for its items passes a function.
- **No answer is `undefined`.** An empty array has no mean, and one item has no sample deviation.
- **Sample by default.** `getVariance` and `getStandardDeviation` give the sample value. Pass `sample: false` for the population. `normalizeValues` with `"z-score"` uses the population deviation.
- **Plain floating point.** Sums are ordinary JavaScript sums. `binItems` alone keeps the decimals you meant, so a bin of width `0.1` ends at `0.3`.

<br />

<h2 id="units">Units</h2>

For the measures an app shows: `convertUnit` turns a measure into another unit, and `splitUnit` writes it in several units, such as 80 kg as 12 st 8 lb. Where `Intl.NumberFormat` has an identifier for a unit, the name is that identifier, so a result can go straight into it; `Intl` throws for the other names. The arithmetic is the same decimal arithmetic as that of [Numbers](#numbers).

<h3 id="units-usage">💡 Usage</h3>

```ts
import { convertUnit, splitUnit } from "@sgx4u/number";

convertUnit({ value: 36.6, from: "celsius", to: "fahrenheit" });
// 97.88

convertUnit({ value: 5, from: "mile", to: "kilometer" });
// 8.04672

splitUnit({ value: 80, from: "kilogram", into: ["stone", "pound"] });
// [{ unit: "stone", value: 12 }, { unit: "pound", value: 8 }]

// Intl knows these units, so each part goes straight into it.
const parts = splitUnit({
    value: 182.6,
    from: "centimeter",
    into: ["foot", "inch"],
    fractionDigits: 1,
});
parts
    ?.map(({ unit, value }) =>
        new Intl.NumberFormat("en", { style: "unit", unit }).format(value),
    )
    .join(" ");
// "5 ft 11.9 in"
```

<h3 id="units-conventions">📏 Conventions</h3>

- **Unit names.** The name is the one `Intl` uses where it has one (`"kilometer"`, `"mile-per-hour"`, `"fahrenheit"`), and one in the same style otherwise (`"square-meter"`, `"kelvin"`). `Intl.NumberFormat` throws a `RangeError` for a name it does not know.
- **US and imperial volumes.** `"gallon"` and `"fluid-ounce"` are the US measures, as in `Intl`. Other US volumes end in `-us` and every imperial one in `-imperial`. For fuel, `"mile-per-gallon"` uses the US gallon.
- **One kind at a time.** The types refuse a conversion between two kinds of measure. At run time it gives `undefined`.
- **No answer is `undefined`.** A value that is not finite or too large, two kinds of measure, or a division by 0 gives `undefined`.
- **Split units divide evenly.** Each larger unit of `into` is a whole number, 2 or more, of the next smaller one, as a foot is 12 inches. Otherwise the parts could not add up, so `splitUnit` gives `undefined`, for meter with foot as for two units of the same size.
- **Results are not rounded** by `convertUnit`. `splitUnit` rounds the smallest unit, to whole numbers unless you set `fractionDigits`.
- **Left out.** Money, time zones, calendar durations, data sizes (`formatBytes` and `parseBytes`), and units you define yourself.

<br />

<h2 id="random-numbers">Random numbers</h2>

An integer or a number in a range, a sample from the bell curve, a source that repeats from a seed, a secure source, and integers drawn without repeats.

<h3 id="random-numbers-usage">💡 Usage</h3>

```ts
import {
    createSeededRandom,
    createUniqueRandomInteger,
    getSecureRandom,
    randomInteger,
    randomNumber,
} from "@sgx4u/number";

randomInteger({ lower: 1, upper: 6 });
// an integer from 1 to 6

randomInteger({ lower: 100_000, upper: 999_999, random: getSecureRandom });
// a code that cannot be predicted

randomNumber({ lower: 10, upper: 20, random: () => 0.25 });
// 12.5

createSeededRandom(1)();
// 0.9588774354197085, every time

const draw = createUniqueRandomInteger({ lower: 1, upper: 3 });
draw?.();
// 1, 2 or 3, each once before any comes again
```

<h3 id="random-numbers-conventions">📏 Conventions</h3>

- **No answer is `undefined`.** Bounds that are reversed, not finite or too far apart give `undefined`.
- **Bring your own source.** Every draw takes `random`, a function that returns a number from 0 up to 1. The default is `Math.random`.
- **Secrets need the secure source.** `Math.random` and a seeded source can be predicted. Pass `getSecureRandom` for codes and tokens.
- **Integers include both ends.** `randomNumber` leaves `upper` out.

<br />

<h2 id="conventions">📏 Conventions</h2>

These hold for every function. What differs is in the section of its topic.

- **Nothing is mutated.** No function changes its input, and every list or object it makes is a separate one.
- **No answer is `undefined`.** The section of each topic says when.
- **Few things throw.** `allocateByWeights` throws a `RangeError` for a total that is not a safe integer, and for weights that are negative or cannot share the total. `binItems`, `downsampleSeries`, `findOutliers`, `getPercentile`, `getProportionInterval` and `getWeightedMean` throw one for an argument outside its range. A function that `createUniqueRandomInteger` returns can throw one after some 16 million draws. Nothing else throws.
- **The types are the contract.** A function takes what its types say and does not check a typed argument at run time.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/FUNCTIONS.md) lists all 82 in one table; `pnpm functions` writes it and these lines.

<h3 id="numbers-functions">Numbers</h3>

<h4 id="numbers-arithmetic">Arithmetic and rounding</h4>

Work in the decimals the numbers are written as.

- [`addPrecise`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/add-precise/add-precise.ts) — Adds two numbers as the decimals they are written as.
- [`subtractPrecise`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/subtract-precise/subtract-precise.ts) — Subtracts one number from another as the decimals they are written as.
- [`multiplyPrecise`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/multiply-precise/multiply-precise.ts) — Multiplies two numbers as the decimals they are written as.
- [`dividePrecise`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/divide-precise/divide-precise.ts) — Divides one number by another as the decimals they are written as.
- [`roundNumber`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/round-number/round-number.ts) — Rounds a number to decimal places, as its decimal text reads.
- [`roundToIncrement`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/round-to-increment/round-to-increment.ts) — Rounds a number to a multiple of a step, in decimal.
- [`areAlmostEqual`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/are-almost-equal/are-almost-equal.ts) — Tells whether two numbers are equal within a small tolerance.

<h4 id="numbers-percentages">Percentages</h4>

Take, add and compare percentages.

- [`applyPercentage`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/apply-percentage/apply-percentage.ts) — Returns a percentage of a number, in decimal.
- [`increaseByPercentage`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/increase-by-percentage/increase-by-percentage.ts) — Adds a percentage of a number to it, in decimal.
- [`decreaseByPercentage`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/decrease-by-percentage/decrease-by-percentage.ts) — Takes a percentage of a number off it, in decimal.
- [`getPercentage`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-percentage/get-percentage.ts) — Returns what percentage one number is of another.
- [`getPercentageChange`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-percentage-change/get-percentage-change.ts) — Returns the change from one number to another as a percentage.

<h4 id="numbers-ranges">Ranges and interpolation</h4>

Keep a number in a range, move it between ranges, join ranges, mark an axis and blend.

- [`clamp`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/clamp/clamp.ts) — Keeps a number between two bounds.
- [`wrapNumber`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/wrap-number/wrap-number.ts) — Wraps a number around a range, as an angle wraps around 360.
- [`isInRange`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/is-in-range/is-in-range.ts) — Tells whether a number lies between two bounds.
- [`mergeRanges`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/merge-ranges/merge-ranges.ts) — Sorts ranges of numbers and joins those that overlap or touch.
- [`getNiceTicks`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-nice-ticks/get-nice-ticks.ts) — Returns round, evenly spaced values that cover a range, for an axis.
- [`remapRange`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/remap-range/remap-range.ts) — Moves a number from one range to the same place in another.
- [`interpolateLinear`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/interpolate-linear/interpolate-linear.ts) — Returns the value a given part of the way from `start` to `end`.
- [`interpolateInverse`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/interpolate-inverse/interpolate-inverse.ts) — Returns where a value sits between `start` and `end`, as an amount.
- [`interpolateAngle`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/interpolate-angle/interpolate-angle.ts) — Turns from one angle towards another the short way round.
- [`interpolateSmoothstep`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/interpolate-smoothstep/interpolate-smoothstep.ts) — Blends from `start` to `end` with a soft start and stop.
- [`interpolateSmootherstep`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/interpolate-smootherstep/interpolate-smootherstep.ts) — Blends from `start` to `end` with a very soft start and stop.
- [`interpolateAlongValues`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/interpolate-along-values/interpolate-along-values.ts) — Blends along a list of values, such as the stops of an animation.
- [`damp`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/damp/damp.ts) — Moves a value towards a target by exponential smoothing, at any frame rate.

<h4 id="numbers-integers">Integers, fractions and angles</h4>

Parity, primes, divisors, powers of two, bases and angles.

- [`isEven`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/is-even/is-even.ts) — Tells whether a number is an even integer.
- [`isOdd`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/is-odd/is-odd.ts) — Tells whether a number is an odd integer.
- [`isMultipleOf`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/is-multiple-of/is-multiple-of.ts) — Tells whether a number is a whole multiple of another.
- [`isPrime`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/is-prime/is-prime.ts) — Tells whether a number is a prime.
- [`isPowerOfTwo`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/is-power-of-two/is-power-of-two.ts) — Tells whether a number is 1, 2, 4, 8 and so on.
- [`getNextPowerOfTwo`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-next-power-of-two/get-next-power-of-two.ts) — Returns the smallest power of two that is at least a number.
- [`getGreatestCommonDivisor`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-greatest-common-divisor/get-greatest-common-divisor.ts) — Returns the greatest common divisor of a list of integers.
- [`getLeastCommonMultiple`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-least-common-multiple/get-least-common-multiple.ts) — Returns the least common multiple of a list of integers.
- [`toFraction`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/to-fraction/to-fraction.ts) — Writes a number as the closest fraction with a limited denominator.
- [`toDegrees`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/to-degrees/to-degrees.ts) — Converts an angle from radians to degrees.
- [`toRadians`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/to-radians/to-radians.ts) — Converts an angle from degrees to radians.
- [`fromBase`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/from-base/from-base.ts) — Reads an integer written in a base from 2 to 36.

<h4 id="numbers-read">Read and write</h4>

Get numbers, ranges and sums out of text, and the signs a locale writes numbers with.

- [`parseNumber`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/parse-number/parse-number.ts) — Reads a plain decimal number from text.
- [`parseLocaleNumber`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/parse-locale-number/parse-locale-number.ts) — Reads a number written for `locale`.
- [`parsePercent`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/parse-percent/parse-percent.ts) — Reads a percentage as a ratio.
- [`parseCurrency`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/parse-currency/parse-currency.ts) — Reads an amount of money.
- [`parseBytes`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/parse-bytes/parse-bytes.ts) — Reads a byte size as a number of bytes.
- [`parseCompactNumber`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/parse-compact-number/parse-compact-number.ts) — Reads a short number such as `1.2K` or `2.5 lakh`.
- [`parseNumberRanges`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/parse-number-ranges/parse-number-ranges.ts) — Reads a list such as `1-3, 5, 8-10` as ranges of whole numbers.
- [`evaluateExpression`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/evaluate-expression/evaluate-expression.ts) — Works out arithmetic written as text, without running it as code.
- [`formatBytes`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/format-bytes/format-bytes.ts) — Writes a number of bytes with the unit that fits it.
- [`extractNumbers`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/extract-numbers/extract-numbers.ts) — Finds numbers written in the text.
- [`getCurrencySymbol`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-currency-symbol/get-currency-symbol.ts) — Returns the symbol a locale writes for a currency.
- [`getLocaleNumberSymbols`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-locale-number-symbols/get-locale-number-symbols.ts) — Returns the digits and signs a locale writes numbers with.

<h4 id="numbers-roman-numerals">Roman numerals</h4>

Convert from and to Roman numerals, 1 to 3999.

- [`toRomanNumeral`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/to-roman-numeral/to-roman-numeral.ts) — Writes an integer from 1 to 3999 as a Roman numeral.
- [`fromRomanNumeral`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/from-roman-numeral/from-roman-numeral.ts) — Reads a standard Roman numeral as an integer from 1 to 3999.

<h4 id="numbers-share">Share</h4>

Split a total into whole parts.

- [`allocateByWeights`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/allocate-by-weights/allocate-by-weights.ts) — Splits an integer total into integers, one per weight, that add up to the total exactly.

<h3 id="statistics-functions">Statistics</h3>

<h4 id="statistics-averages">Totals and averages</h4>

Add numbers up, and find the middle.

- [`getSum`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-sum/get-sum.ts) — Adds up the numbers in an array.
- [`getProduct`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-product/get-product.ts) — Multiplies the numbers in an array.
- [`getRunningTotals`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-running-totals/get-running-totals.ts) — Returns the running total after each number in an array.
- [`getMean`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-mean/get-mean.ts) — Returns the arithmetic mean of the numbers in an array.
- [`getWeightedMean`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-weighted-mean/get-weighted-mean.ts) — Returns the weighted mean of the values in an array.
- [`getGeometricMean`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-geometric-mean/get-geometric-mean.ts) — Returns the geometric mean of the numbers in an array.
- [`getHarmonicMean`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-harmonic-mean/get-harmonic-mean.ts) — Returns the harmonic mean of the numbers in an array.
- [`getMedian`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-median/get-median.ts) — Returns the median of the numbers in an array.
- [`getMode`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-mode/get-mode.ts) — Returns the most frequent items, in first-seen order.

<h4 id="statistics-spread">Spread</h4>

See how far the values lie apart.

- [`getVariance`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-variance/get-variance.ts) — Returns the variance of the numbers in an array.
- [`getStandardDeviation`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-standard-deviation/get-standard-deviation.ts) — Returns the standard deviation of the numbers in an array.
- [`getPercentile`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-percentile/get-percentile.ts) — Returns a percentile of the numbers in an array.
- [`getPercentileRank`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-percentile-rank/get-percentile-rank.ts) — Returns the percentile, from 0 through 100, at which a number stands in an array.
- [`getQuartiles`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-quartiles/get-quartiles.ts) — Returns the quartiles of the numbers in an array and their interquartile range.
- [`getZScore`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-z-score/get-z-score.ts) — Returns how many standard deviations a number lies from the mean of an array.
- [`binItems`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/bin-items/bin-items.ts) — Builds a histogram of the numbers in an array.
- [`findOutliers`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/find-outliers/find-outliers.ts) — Returns the items whose value is an outlier, in input order.
- [`getProportionInterval`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-proportion-interval/get-proportion-interval.ts) — Returns the Wilson score interval of a proportion, such as 8 successes in 10 trials.
- [`normalizeValues`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/normalize-values/normalize-values.ts) — Returns the numbers of an array scaled to a common range, in input order.

<h4 id="statistics-two-values">Two values</h4>

Measure how two values of each item move together.

- [`getCorrelation`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-correlation/get-correlation.ts) — Returns the Pearson or Spearman correlation of two values per item.
- [`getLinearRegression`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-linear-regression/get-linear-regression.ts) — Returns the least-squares line of `y` on `x`.

<h4 id="statistics-charts">Charts</h4>

Draw a long series with few points.

- [`downsampleSeries`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/downsample-series/downsample-series.ts) — Keeps `count` points of a series that still draw its shape, for a chart.

<h3 id="units-functions">Units</h3>

- [`convertUnit`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/convert-unit/convert-unit.ts) — Converts a measure from one unit to another, such as miles to kilometers or Celsius to Fahrenheit.
- [`splitUnit`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/split-unit/split-unit.ts) — Writes one measure in several units, such as 80 kg as 12 st 8 lb.

<h3 id="random-numbers-functions">Random numbers</h3>

<h4 id="random-numbers-draw">Draw</h4>

Get a random value.

- [`randomInteger`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/random-integer/random-integer.ts) — Returns a random integer from `lower` to `upper`, both included.
- [`randomNumber`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/random-number/random-number.ts) — Returns a random number from `lower` up to `upper`.
- [`randomGaussian`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/random-gaussian/random-gaussian.ts) — Returns a random number from a normal distribution, the bell curve.
- [`createUniqueRandomInteger`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/create-unique-random-integer/create-unique-random-integer.ts) — Returns a function that draws every integer of a range once, in random order, and then starts again.

<h4 id="random-numbers-sources">Sources</h4>

Choose where the randomness comes from.

- [`createSeededRandom`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/create-seeded-random/create-seeded-random.ts) — Returns a random source that repeats the same sequence for the same seed.
- [`getSecureRandom`](https://github.com/sgx4u/toolkit/blob/release/number/v1/packages/number/src/get-secure-random/get-secure-random.ts) — Returns a number from 0 up to 1 from the system's secure random source.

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
