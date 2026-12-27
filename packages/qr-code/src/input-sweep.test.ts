import { describe, expect, it } from "vitest";
import * as qrCodePackage from "./index.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may return, or throw the
 * package's own `RangeError` (`<functionName>: ...`). Anything else fails, and
 * every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    createBarcode: { text: "Hello", format: "code128" },
    formatBarcodeSvg: {
        text: "Hello",
        format: "code128",
        height: 50,
        margin: 11,
        isTextShown: true,
        color: "black",
        backgroundColor: "white",
        title: "Scan",
    },
    formatQrCodeText: {
        text: "Hello",
        errorCorrection: "medium",
        margin: 4,
        isInverted: true,
    },
    formatWifiQrText: {
        ssid: "Cafe",
        password: "secret123",
        security: "wpa",
        isHidden: true,
    },
    createQrCode: {
        text: "Hello",
        errorCorrection: "medium",
        minimumVersion: 2,
    },
    formatQrCodeSvg: {
        text: "Hello",
        errorCorrection: "medium",
        margin: 4,
        color: "black",
        backgroundColor: "white",
        title: "Scan",
    },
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
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];

const functionNames = Object.entries(qrCodePackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns or throws its own RangeError",
        (name) => {
            const call = (
                qrCodePackage as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            for (const argument of listArguments(ordinaryArguments[name])) {
                try {
                    call(argument);
                } catch (error) {
                    expect(error).toBeInstanceOf(RangeError);
                    expect((error as RangeError).message).toMatch(
                        new RegExp(`^${name}: `),
                    );
                }
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...awkwardTexts];
    for (const [field, value] of Object.entries(
        ordinary as Record<string, unknown>,
    )) {
        for (const awkward of listAwkwardValues(field, value)) {
            variants.push({ ...(ordinary as object), [field]: awkward });
        }
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** Lists the awkward values the type of one field allows. */
function listAwkwardValues(field: string, value: unknown): unknown[] {
    // A union of names, so another text is not a value the type allows.
    if (field === "errorCorrection") return ["low", "quartile", "high"];
    if (field === "format") {
        return ["code39", "ean13", "ean8", "upca", "itf14"];
    }
    if (field === "security") return ["wep", "none"];
    if (typeof value === "boolean") return [!value];
    return typeof value === "number" ? awkwardNumbers : awkwardTexts;
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
