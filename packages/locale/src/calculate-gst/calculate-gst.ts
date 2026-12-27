import { gstinStateNameByCode } from "../data/gstin-state-names.data.js";
import { toPaise } from "../utils/to-paise.util.js";
import type {
    CalculateGstArgumentsType,
    GstBreakdownType,
} from "./calculate-gst.type.js";

// Section 2(8) of the Union Territory Goods and Services Tax Act, 2017, with
// the code 25 that the merged territory of 26 had.
const unionTerritoryCodes: ReadonlySet<string> = new Set([
    "04",
    "25",
    "26",
    "31",
    "35",
    "38",
    "97",
]);

const largestPaise = 1e15;
// Far above any GST rate. A huge rate would give parts past exact integers.
const largestRate = 1000;
// A rate is taken to six decimals, as a whole number of millionths.
const rateScale = 1_000_000;

/**
 * Splits an amount into its taxable value and Indian GST.
 *
 * A supply inside one state is charged central and state tax, and inside a
 * union territory without a legislature central and union territory tax, each
 * at half the rate. A supply between two of them is charged integrated tax.
 * The codes `25` and `26` are one territory.
 *
 * Money is worked out exactly in whole paise, and half a paisa rounds away from
 * zero. The two halves are always equal, so on a supply inside one state the
 * tax can differ by one paisa from the whole rate rounded once. The total is
 * not rounded to whole rupees. It does not add cess.
 *
 * An unknown state code, a rate below zero or above 1000, a number that is not
 * finite and an amount of ten trillion rupees or more give `undefined`.
 * Nothing throws.
 *
 * @example
 * calculateGst({ amount: 1000, rate: 18, supplierStateCode: "27", placeOfSupplyStateCode: "29" })
 * // { taxableAmount: 1000, centralTax: 0, stateTax: 0, unionTerritoryTax: 0, integratedTax: 180, total: 1180 }
 * calculateGst({ amount: 100, rate: 18, supplierStateCode: "27", placeOfSupplyStateCode: "27", isInclusive: true })
 * // { taxableAmount: 84.74, centralTax: 7.63, stateTax: 7.63, unionTerritoryTax: 0, integratedTax: 0, total: 100 }
 * @see {@link parseGstin} Reads the state code of a GSTIN.
 * @see {@link getGstStateCode} Finds the state code of a state by its name.
 * @see {@link listGstStates} Lists every state with its code.
 */
export function calculateGst({
    amount,
    rate,
    supplierStateCode,
    placeOfSupplyStateCode,
    isInclusive = false,
    isInterState = false,
}: CalculateGstArgumentsType): GstBreakdownType | undefined {
    const supplier = findStateName(supplierStateCode);
    const place = findStateName(placeOfSupplyStateCode);
    const paise = toPaise(amount);
    const scaledRate = Math.round(rate * rateScale);
    const isPlaceValid = isInterState
        ? /^\d{2}$/.test(placeOfSupplyStateCode)
        : place !== undefined;
    if (
        supplier === undefined ||
        !isPlaceValid ||
        !Number.isFinite(scaledRate) ||
        rate < 0 ||
        rate > largestRate ||
        !(Math.abs(paise) < largestPaise)
    ) {
        return undefined;
    }

    const isSplit = !isInterState && supplier === place;
    const units = BigInt(scaledRate);
    const whole = BigInt(100 * rateScale) + (isInclusive ? units : 0n);
    const tax = Number(
        divideRounded(BigInt(paise) * units, isSplit ? whole * 2n : whole),
    );
    const taxes = isSplit ? tax * 2 : tax;
    const taxable = isInclusive ? paise - taxes : paise;
    const isUnionTerritory =
        isSplit && unionTerritoryCodes.has(supplierStateCode);

    return {
        taxableAmount: taxable / 100,
        centralTax: isSplit ? tax / 100 : 0,
        stateTax: isSplit && !isUnionTerritory ? tax / 100 : 0,
        unionTerritoryTax: isUnionTerritory ? tax / 100 : 0,
        integratedTax: isSplit ? 0 : tax / 100,
        total: (taxable + taxes) / 100,
    };
}

/** Finds the state of a code, and nothing for a name every object has. */
function findStateName(code: string): string | undefined {
    return Object.hasOwn(gstinStateNameByCode, code)
        ? gstinStateNameByCode[code]
        : undefined;
}

/**
 * Divides and rounds to a whole number with a half away from zero. The divisor
 * is above zero.
 */
function divideRounded(dividend: bigint, divisor: bigint): bigint {
    const size = dividend < 0n ? -dividend : dividend;
    const rounded = (size * 2n + divisor) / (divisor * 2n);

    return dividend < 0n ? -rounded : rounded;
}
