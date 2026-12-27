# Function reference

Every function `@sgx4u/money` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                                                        | What it does                                                                                    |
| --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| [`addMoney`](./src/add-money/add-money.ts)                                                                      | Adds two money values of one currency.                                                          |
| [`addTax`](./src/add-tax/add-tax.ts)                                                                            | Adds tax to a net price.                                                                        |
| [`addTaxes`](./src/add-taxes/add-taxes.ts)                                                                      | Adds several taxes to a net price.                                                              |
| [`allocateMoney`](./src/allocate-money/allocate-money.ts)                                                       | Splits a money value by ratios into parts that add up to it exactly.                            |
| [`applyDiscount`](./src/apply-discount/apply-discount.ts)                                                       | Takes a percentage or a fixed amount off a price.                                               |
| [`applyDiscounts`](./src/apply-discounts/apply-discounts.ts)                                                    | Applies several discounts to a price, in order, and reports what each took off.                 |
| [`calculateCompoundInterest`](./src/calculate-compound-interest/calculate-compound-interest.ts)                 | Returns the future value of a principal with compound interest and optional regular deposits.   |
| [`calculateInternalRateOfReturn`](./src/calculate-internal-rate-of-return/calculate-internal-rate-of-return.ts) | Returns the yearly rate of return of dated cash flows, in percent, the `XIRR` of a spreadsheet. |
| [`calculateLoanPayment`](./src/calculate-loan-payment/calculate-loan-payment.ts)                                | Returns the fixed payment that repays a loan, the EMI.                                          |
| [`calculateTieredAmount`](./src/calculate-tiered-amount/calculate-tiered-amount.ts)                             | Prices a quantity by tiers, as usage billing, quantity discounts and tax slabs do.              |
| [`compareMoney`](./src/compare-money/compare-money.ts)                                                          | Compares two money values of one currency.                                                      |
| [`convertMoney`](./src/convert-money/convert-money.ts)                                                          | Converts a money value to another currency with a rate you give.                                |
| [`createAmortizationSchedule`](./src/create-amortization-schedule/create-amortization-schedule.ts)              | Lists every payment of a loan with its interest, principal and the balance left.                |
| [`createMoney`](./src/create-money/create-money.ts)                                                             | Creates a money value from minor units and a currency code.                                     |
| [`divideMoney`](./src/divide-money/divide-money.ts)                                                             | Divides a money value by a number, rounding once.                                               |
| [`extractTax`](./src/extract-tax/extract-tax.ts)                                                                | Takes the tax out of a price that includes it.                                                  |
| [`extractTaxes`](./src/extract-taxes/extract-taxes.ts)                                                          | Takes several taxes out of a price that includes them.                                          |
| [`formatMoney`](./src/format-money/format-money.ts)                                                             | Writes a money value for a locale.                                                              |
| [`formatMoneyCompact`](./src/format-money-compact/format-money-compact.ts)                                      | Writes a money value in a short form, such as `$1.2K`.                                          |
| [`formatMoneyRange`](./src/format-money-range/format-money-range.ts)                                            | Writes a range of two amounts for a locale, such as a price range.                              |
| [`fromMajorUnits`](./src/from-major-units/from-major-units.ts)                                                  | Creates a money value from a decimal string or number of major units.                           |
| [`getCurrencyExponent`](./src/get-currency-exponent/get-currency-exponent.ts)                                   | Returns the number of minor digits of a currency.                                               |
| [`isMoney`](./src/is-money/is-money.ts)                                                                         | Tells whether a value is a well-formed money value.                                             |
| [`multiplyMoney`](./src/multiply-money/multiply-money.ts)                                                       | Multiplies a money value by a factor, rounding once.                                            |
| [`parseMoney`](./src/parse-money/parse-money.ts)                                                                | Reads an amount written for a locale into a money value of a currency you name.                 |
| [`roundToCashIncrement`](./src/round-to-cash-increment/round-to-cash-increment.ts)                              | Rounds a money value to a multiple of the smallest coin in use.                                 |
| [`splitMoneyEvenly`](./src/split-money-evenly/split-money-evenly.ts)                                            | Splits a money value into equal parts that add up to it exactly.                                |
| [`subtractMoney`](./src/subtract-money/subtract-money.ts)                                                       | Subtracts one money value from another of the same currency.                                    |
| [`sumLineItems`](./src/sum-line-items/sum-line-items.ts)                                                        | Totals the priced lines of an invoice or a cart, with the tax of each rate or named tax.        |
| [`sumMoney`](./src/sum-money/sum-money.ts)                                                                      | Adds a list of money values of one currency.                                                    |
| [`sumMoneyByCurrency`](./src/sum-money-by-currency/sum-money-by-currency.ts)                                    | Adds a list of money values, with one total for each currency.                                  |
| [`toMajorUnits`](./src/to-major-units/to-major-units.ts)                                                        | Returns the exact decimal string of a money value, in major units.                              |
