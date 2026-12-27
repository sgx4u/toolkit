# Function reference

Every function `@sgx4u/number` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                                          | What it does                                                                                         |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [`addPrecise`](./src/add-precise/add-precise.ts)                                                  | Adds two numbers as the decimals they are written as.                                                |
| [`allocateByWeights`](./src/allocate-by-weights/allocate-by-weights.ts)                           | Splits an integer total into integers, one per weight, that add up to the total exactly.             |
| [`applyPercentage`](./src/apply-percentage/apply-percentage.ts)                                   | Returns a percentage of a number, in decimal.                                                        |
| [`areAlmostEqual`](./src/are-almost-equal/are-almost-equal.ts)                                    | Tells whether two numbers are equal within a small tolerance.                                        |
| [`binItems`](./src/bin-items/bin-items.ts)                                                        | Builds a histogram of the numbers in an array.                                                       |
| [`clamp`](./src/clamp/clamp.ts)                                                                   | Keeps a number between two bounds.                                                                   |
| [`convertUnit`](./src/convert-unit/convert-unit.ts)                                               | Converts a measure from one unit to another, such as miles to kilometers or Celsius to Fahrenheit.   |
| [`createSeededRandom`](./src/create-seeded-random/create-seeded-random.ts)                        | Returns a random source that repeats the same sequence for the same seed.                            |
| [`createUniqueRandomInteger`](./src/create-unique-random-integer/create-unique-random-integer.ts) | Returns a function that draws every integer of a range once, in random order, and then starts again. |
| [`damp`](./src/damp/damp.ts)                                                                      | Moves a value towards a target by exponential smoothing, at any frame rate.                          |
| [`decreaseByPercentage`](./src/decrease-by-percentage/decrease-by-percentage.ts)                  | Takes a percentage of a number off it, in decimal.                                                   |
| [`dividePrecise`](./src/divide-precise/divide-precise.ts)                                         | Divides one number by another as the decimals they are written as.                                   |
| [`downsampleSeries`](./src/downsample-series/downsample-series.ts)                                | Keeps `count` points of a series that still draw its shape, for a chart.                             |
| [`evaluateExpression`](./src/evaluate-expression/evaluate-expression.ts)                          | Works out arithmetic written as text, without running it as code.                                    |
| [`extractNumbers`](./src/extract-numbers/extract-numbers.ts)                                      | Finds numbers written in the text.                                                                   |
| [`findOutliers`](./src/find-outliers/find-outliers.ts)                                            | Returns the items whose value is an outlier, in input order.                                         |
| [`formatBytes`](./src/format-bytes/format-bytes.ts)                                               | Writes a number of bytes with the unit that fits it.                                                 |
| [`fromBase`](./src/from-base/from-base.ts)                                                        | Reads an integer written in a base from 2 to 36.                                                     |
| [`fromRomanNumeral`](./src/from-roman-numeral/from-roman-numeral.ts)                              | Reads a standard Roman numeral as an integer from 1 to 3999.                                         |
| [`getCorrelation`](./src/get-correlation/get-correlation.ts)                                      | Returns the Pearson or Spearman correlation of two values per item.                                  |
| [`getCurrencySymbol`](./src/get-currency-symbol/get-currency-symbol.ts)                           | Returns the symbol a locale writes for a currency.                                                   |
| [`getGeometricMean`](./src/get-geometric-mean/get-geometric-mean.ts)                              | Returns the geometric mean of the numbers in an array.                                               |
| [`getGreatestCommonDivisor`](./src/get-greatest-common-divisor/get-greatest-common-divisor.ts)    | Returns the greatest common divisor of a list of integers.                                           |
| [`getHarmonicMean`](./src/get-harmonic-mean/get-harmonic-mean.ts)                                 | Returns the harmonic mean of the numbers in an array.                                                |
| [`getLeastCommonMultiple`](./src/get-least-common-multiple/get-least-common-multiple.ts)          | Returns the least common multiple of a list of integers.                                             |
| [`getLinearRegression`](./src/get-linear-regression/get-linear-regression.ts)                     | Returns the least-squares line of `y` on `x`.                                                        |
| [`getLocaleNumberSymbols`](./src/get-locale-number-symbols/get-locale-number-symbols.ts)          | Returns the digits and signs a locale writes numbers with.                                           |
| [`getMean`](./src/get-mean/get-mean.ts)                                                           | Returns the arithmetic mean of the numbers in an array.                                              |
| [`getMedian`](./src/get-median/get-median.ts)                                                     | Returns the median of the numbers in an array.                                                       |
| [`getMode`](./src/get-mode/get-mode.ts)                                                           | Returns the most frequent items, in first-seen order.                                                |
| [`getNextPowerOfTwo`](./src/get-next-power-of-two/get-next-power-of-two.ts)                       | Returns the smallest power of two that is at least a number.                                         |
| [`getNiceTicks`](./src/get-nice-ticks/get-nice-ticks.ts)                                          | Returns round, evenly spaced values that cover a range, for an axis.                                 |
| [`getPercentage`](./src/get-percentage/get-percentage.ts)                                         | Returns what percentage one number is of another.                                                    |
| [`getPercentageChange`](./src/get-percentage-change/get-percentage-change.ts)                     | Returns the change from one number to another as a percentage.                                       |
| [`getPercentile`](./src/get-percentile/get-percentile.ts)                                         | Returns a percentile of the numbers in an array.                                                     |
| [`getPercentileRank`](./src/get-percentile-rank/get-percentile-rank.ts)                           | Returns the percentile, from 0 through 100, at which a number stands in an array.                    |
| [`getProduct`](./src/get-product/get-product.ts)                                                  | Multiplies the numbers in an array.                                                                  |
| [`getProportionInterval`](./src/get-proportion-interval/get-proportion-interval.ts)               | Returns the Wilson score interval of a proportion, such as 8 successes in 10 trials.                 |
| [`getQuartiles`](./src/get-quartiles/get-quartiles.ts)                                            | Returns the quartiles of the numbers in an array and their interquartile range.                      |
| [`getRunningTotals`](./src/get-running-totals/get-running-totals.ts)                              | Returns the running total after each number in an array.                                             |
| [`getSecureRandom`](./src/get-secure-random/get-secure-random.ts)                                 | Returns a number from 0 up to 1 from the system's secure random source.                              |
| [`getStandardDeviation`](./src/get-standard-deviation/get-standard-deviation.ts)                  | Returns the standard deviation of the numbers in an array.                                           |
| [`getSum`](./src/get-sum/get-sum.ts)                                                              | Adds up the numbers in an array.                                                                     |
| [`getVariance`](./src/get-variance/get-variance.ts)                                               | Returns the variance of the numbers in an array.                                                     |
| [`getWeightedMean`](./src/get-weighted-mean/get-weighted-mean.ts)                                 | Returns the weighted mean of the values in an array.                                                 |
| [`getZScore`](./src/get-z-score/get-z-score.ts)                                                   | Returns how many standard deviations a number lies from the mean of an array.                        |
| [`increaseByPercentage`](./src/increase-by-percentage/increase-by-percentage.ts)                  | Adds a percentage of a number to it, in decimal.                                                     |
| [`interpolateAlongValues`](./src/interpolate-along-values/interpolate-along-values.ts)            | Blends along a list of values, such as the stops of an animation.                                    |
| [`interpolateAngle`](./src/interpolate-angle/interpolate-angle.ts)                                | Turns from one angle towards another the short way round.                                            |
| [`interpolateInverse`](./src/interpolate-inverse/interpolate-inverse.ts)                          | Returns where a value sits between `start` and `end`, as an amount.                                  |
| [`interpolateLinear`](./src/interpolate-linear/interpolate-linear.ts)                             | Returns the value a given part of the way from `start` to `end`.                                     |
| [`interpolateSmootherstep`](./src/interpolate-smootherstep/interpolate-smootherstep.ts)           | Blends from `start` to `end` with a very soft start and stop.                                        |
| [`interpolateSmoothstep`](./src/interpolate-smoothstep/interpolate-smoothstep.ts)                 | Blends from `start` to `end` with a soft start and stop.                                             |
| [`isEven`](./src/is-even/is-even.ts)                                                              | Tells whether a number is an even integer.                                                           |
| [`isInRange`](./src/is-in-range/is-in-range.ts)                                                   | Tells whether a number lies between two bounds.                                                      |
| [`isMultipleOf`](./src/is-multiple-of/is-multiple-of.ts)                                          | Tells whether a number is a whole multiple of another.                                               |
| [`isOdd`](./src/is-odd/is-odd.ts)                                                                 | Tells whether a number is an odd integer.                                                            |
| [`isPowerOfTwo`](./src/is-power-of-two/is-power-of-two.ts)                                        | Tells whether a number is 1, 2, 4, 8 and so on.                                                      |
| [`isPrime`](./src/is-prime/is-prime.ts)                                                           | Tells whether a number is a prime.                                                                   |
| [`mergeRanges`](./src/merge-ranges/merge-ranges.ts)                                               | Sorts ranges of numbers and joins those that overlap or touch.                                       |
| [`multiplyPrecise`](./src/multiply-precise/multiply-precise.ts)                                   | Multiplies two numbers as the decimals they are written as.                                          |
| [`normalizeValues`](./src/normalize-values/normalize-values.ts)                                   | Returns the numbers of an array scaled to a common range, in input order.                            |
| [`parseBytes`](./src/parse-bytes/parse-bytes.ts)                                                  | Reads a byte size as a number of bytes.                                                              |
| [`parseCompactNumber`](./src/parse-compact-number/parse-compact-number.ts)                        | Reads a short number such as `1.2K` or `2.5 lakh`.                                                   |
| [`parseCurrency`](./src/parse-currency/parse-currency.ts)                                         | Reads an amount of money.                                                                            |
| [`parseLocaleNumber`](./src/parse-locale-number/parse-locale-number.ts)                           | Reads a number written for `locale`.                                                                 |
| [`parseNumber`](./src/parse-number/parse-number.ts)                                               | Reads a plain decimal number from text.                                                              |
| [`parseNumberRanges`](./src/parse-number-ranges/parse-number-ranges.ts)                           | Reads a list such as `1-3, 5, 8-10` as ranges of whole numbers.                                      |
| [`parsePercent`](./src/parse-percent/parse-percent.ts)                                            | Reads a percentage as a ratio.                                                                       |
| [`randomGaussian`](./src/random-gaussian/random-gaussian.ts)                                      | Returns a random number from a normal distribution, the bell curve.                                  |
| [`randomInteger`](./src/random-integer/random-integer.ts)                                         | Returns a random integer from `lower` to `upper`, both included.                                     |
| [`randomNumber`](./src/random-number/random-number.ts)                                            | Returns a random number from `lower` up to `upper`.                                                  |
| [`remapRange`](./src/remap-range/remap-range.ts)                                                  | Moves a number from one range to the same place in another.                                          |
| [`roundNumber`](./src/round-number/round-number.ts)                                               | Rounds a number to decimal places, as its decimal text reads.                                        |
| [`roundToIncrement`](./src/round-to-increment/round-to-increment.ts)                              | Rounds a number to a multiple of a step, in decimal.                                                 |
| [`splitUnit`](./src/split-unit/split-unit.ts)                                                     | Writes one measure in several units, such as 80 kg as 12 st 8 lb.                                    |
| [`subtractPrecise`](./src/subtract-precise/subtract-precise.ts)                                   | Subtracts one number from another as the decimals they are written as.                               |
| [`toDegrees`](./src/to-degrees/to-degrees.ts)                                                     | Converts an angle from radians to degrees.                                                           |
| [`toFraction`](./src/to-fraction/to-fraction.ts)                                                  | Writes a number as the closest fraction with a limited denominator.                                  |
| [`toRadians`](./src/to-radians/to-radians.ts)                                                     | Converts an angle from degrees to radians.                                                           |
| [`toRomanNumeral`](./src/to-roman-numeral/to-roman-numeral.ts)                                    | Writes an integer from 1 to 3999 as a Roman numeral.                                                 |
| [`wrapNumber`](./src/wrap-number/wrap-number.ts)                                                  | Wraps a number around a range, as an angle wraps around 360.                                         |
