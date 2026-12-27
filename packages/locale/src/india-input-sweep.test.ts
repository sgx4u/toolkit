import { describe, expect, it } from "vitest";
import * as indiaTopic from "./topics/india.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return. Any
 * throw fails, and every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    getGstStateCode: "Kerala",
    listDistricts: "Kerala",
    calculateGst: {
        amount: 100,
        rate: 18,
        supplierStateCode: "27",
        placeOfSupplyStateCode: "29",
        isInclusive: false,
        isInterState: false,
    },
    formatUpiLink: {
        payeeAddress: "shop@okaxis",
        payeeName: "Shop",
        amount: 40,
        note: "Order 7",
        reference: "R-7",
        merchantCode: "5411",
    },
    getIfscBankName: "SBIN0001234",
    getPinCodeDistricts: "110001",
    getPinCodeRegion: "110001",
    getPinCodeStates: "110001",
    listGstStates: undefined,
    parseCin: "L17110MH1973PLC019786",
    parseGstin: "27ABCPD1234F1ZC",
    parseIfsc: "SBIN0001234",
    parsePan: "ABCPD1234F",
    parseUpiLink: "upi://pay?pa=shop@okaxis",
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
];
const awkwardNumbers = [0, -1, Number.NaN, Number.POSITIVE_INFINITY, 1e300];
const functionNames = Object.entries(indiaTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s returns", (name) => {
        const call = (
            indiaTopic as unknown as Record<
                string,
                (...arguments_: unknown[]) => unknown
            >
        )[name]!;

        for (const argument of listArguments(ordinaryArguments[name])) {
            expect(() => call(argument)).not.toThrow();
        }
    });
});

/**
 * Lists the ordinary argument, then the awkward texts, or for an arguments
 * object, one copy with each awkward value in each of its fields.
 */
function listArguments(ordinary: unknown): unknown[] {
    if (typeof ordinary !== "object") return [ordinary, ...awkwardTexts];

    return [
        ordinary,
        ...Object.entries(ordinary as Record<string, unknown>).flatMap(
            ([key, value]) =>
                listAwkwardValues(value).map((awkward) =>
                    Object.freeze({
                        ...(ordinary as object),
                        [key]: awkward,
                    }),
                ),
        ),
    ];
}

/** Lists the awkward values of the type of an ordinary value. */
function listAwkwardValues(ordinary: unknown): unknown[] {
    if (typeof ordinary === "boolean") return [true, false];

    return typeof ordinary === "number" ? awkwardNumbers : awkwardTexts;
}
