import type { CashFlowType } from "./calculate-internal-rate-of-return.type.js";
import { assertCurrencyOf } from "../utils/money.util.js";

/** A cash flow as its amount and the years since the first one. */
type TimedFlowType = { amount: number; years: number };

/** The most cash flows, so that the search stays quick. */
const maximumFlows = 10_000;

/** Ends of the search, as the logarithm of one plus the yearly rate. */
const searchLimit = 14;

/** Steps across the search range in which a change of sign is looked for. */
const searchSteps = 2800;

/**
 * Returns the yearly rate of return of dated cash flows, in percent, the `XIRR`
 * of a spreadsheet.
 *
 * Money paid in is negative and money received is positive, in any order. Days
 * are UTC calendar days and a year is 365 of them; the flows of one day are
 * added together first. The rate is the one that makes the value of all flows
 * 0. When there are several, the search goes out from 0 both ways in equal
 * ratios of one plus the rate, and gives the first it meets: of -50% and 80%
 * that is 80%. Days whose sums are all of one sign, as when every flow is on
 * one day, have no rate, and so do flows whose rate is below -99.9999% or above
 * about 120000000% a year; those give `undefined`. Rates closer together than
 * the search steps, 1% of one plus the rate, may both be missed.
 *
 * @returns The rate in percent, so 37.34 is 37.34% a year, or `undefined`.
 * @throws {@link RangeError} When an amount is not money, the currencies
 * differ, a date is not valid, or there are more than 10000 flows.
 * @example
 * calculateInternalRateOfReturn([{ amount: { amount: -100000, currency: "USD" }, date: new Date("2025-01-01") }, { amount: { amount: 110000, currency: "USD" }, date: new Date("2026-01-01") }]) // 10
 */
export function calculateInternalRateOfReturn(
    cashFlows: readonly CashFlowType[],
): number | undefined {
    const flows = readFlows(cashFlows);
    if (
        !flows.some(({ amount }) => amount > 0) ||
        !flows.some(({ amount }) => amount < 0)
    ) {
        return undefined;
    }

    const root = findRoot(flows);

    return root === undefined ? undefined : Math.expm1(root) * 100;
}

/**
 * The sum of each day that does not add up to 0, with its day as years after
 * the earliest of them. So the value of the flows at the search ends never
 * loses its largest term and reads as 0.
 */
function readFlows(cashFlows: readonly CashFlowType[]): TimedFlowType[] {
    if (cashFlows.length > maximumFlows) {
        throw new RangeError(
            `calculateInternalRateOfReturn: cashFlows must be a list of at most ${maximumFlows} flows, received ${cashFlows.length}`,
        );
    }

    const currency = cashFlows[0]?.amount.currency ?? "";
    const sums = new Map<number, number>();
    for (const { amount, date } of cashFlows) {
        assertCurrencyOf(
            amount,
            currency,
            "calculateInternalRateOfReturn",
            "amount",
        );
        const day = Math.floor(date.getTime() / 86_400_000);
        if (Number.isNaN(day)) {
            throw new RangeError(
                `calculateInternalRateOfReturn: date must be a valid date, received ${date}`,
            );
        }

        sums.set(day, (sums.get(day) ?? 0) + amount.amount);
    }

    const days = [...sums].filter(([, amount]) => amount !== 0);
    let first = Infinity;
    for (const [day] of days) first = Math.min(first, day);

    return days.map(([day, amount]) => ({
        amount,
        years: (day - first) / 365,
    }));
}

/** The `x` nearest to 0 at which the value of the flows changes sign. */
function findRoot(flows: readonly TimedFlowType[]): number | undefined {
    let longest = 0;
    for (const { years } of flows) longest = Math.max(longest, years);
    const width = searchLimit / (searchSteps / 2);
    const valueAt = (step: number): number =>
        getValue(flows, step * width, longest);

    // Outwards from 0, a step on each side at a time.
    const sign = Math.sign(valueAt(0));
    for (let step = 1; step <= searchSteps / 2; step += 1) {
        if (Math.sign(valueAt(step)) !== sign) {
            return bisect(flows, (step - 1) * width, step * width, longest);
        }
        if (Math.sign(valueAt(-step)) !== sign) {
            return bisect(flows, -step * width, -(step - 1) * width, longest);
        }
    }

    return undefined;
}

/**
 * The value of the flows at the rate `exp(x) - 1`, times a positive factor that
 * keeps it finite.
 */
function getValue(
    flows: readonly TimedFlowType[],
    x: number,
    longest: number,
): number {
    const shift = x < 0 ? longest : 0;
    let value = 0;
    for (const { amount, years } of flows) {
        value += amount * Math.exp(x * (shift - years));
    }

    return value;
}

/** The point between `low` and `high` where the value changes sign. */
function bisect(
    flows: readonly TimedFlowType[],
    low: number,
    high: number,
    longest: number,
): number {
    let from = low;
    let to = high;
    const start = getValue(flows, from, longest);
    if (start === 0) return from;
    for (let round = 0; round < 60; round += 1) {
        const middle = (from + to) / 2;
        if (Math.sign(getValue(flows, middle, longest)) === Math.sign(start)) {
            from = middle;
        } else {
            to = middle;
        }
    }

    return (from + to) / 2;
}
