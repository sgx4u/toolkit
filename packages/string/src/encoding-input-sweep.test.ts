import { describe, expect, it } from "vitest";
import * as encodingTopic from "./topics/encoding.topic.js";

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
    decodeBase32ToBytes: "Hello",
    decodeBase64: "Hello",
    decodeBase64ToBytes: "Hello",
    decodeBase64Url: "Hello",
    decodeBase64UrlToBytes: "Hello",
    decodeHex: "Hello",
    decodeHexToBytes: "Hello",
    decodeText: { bytes: new Uint8Array([233]).buffer },
    encodeBase32: "Hello",
    encodeBase64: "Hello",
    encodeBase64Url: "Hello",
    encodeHex: "Hello",
    fromPunycode: "Hello",
    toPunycode: "Hello",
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
const awkwardLocale = "en_US";

const functionNames = Object.entries(encodingTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns for ordinary and awkward input",
        (name) => {
            const call = (
                encodingTopic as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const argument of listArguments(
                name,
                ordinaryArguments[name],
            )) {
                call(argument);
            }
        },
    );

    it.each([
        "encodeBase32",
        "encodeBase64",
        "encodeBase64Url",
        "encodeHex",
    ] as const)("%s reads bytes and leaves them unchanged", (name) => {
        for (const length of [0, 1, 2, 3, 10_000]) {
            const bytes = Uint8Array.from({ length }, (_, index) => index);
            const buffer = bytes.slice().buffer;
            const original = bytes.slice();

            expect(encodingTopic[name](buffer)).toBe(
                encodingTopic[name](bytes),
            );
            expect(bytes).toEqual(original);
            expect(new Uint8Array(buffer)).toEqual(original);
        }
    });
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(name: string, ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary, "")];
    if (
        typeof ordinary === "object" &&
        ordinary !== null &&
        !Array.isArray(ordinary)
    ) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value, field)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
        variants.push({ ...ordinary, locale: awkwardLocale });
    }
    if (typeof ordinary === "string") {
        variants.push(...awkwardTexts);
    }
    if (typeof ordinary === "number") {
        variants.push(...awkwardNumbers);
    }
    if (Array.isArray(ordinary)) {
        variants.push([], [""], ["\uD800"], ["x".repeat(10_000)]);
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** Awkward forms of one value, chosen from the field name and the value's kind. */
function listAwkwardValues(value: unknown, field: string): unknown[] {
    if (field === "locale") return [awkwardLocale, "", "en_US"];
    if (typeof value === "string") return awkwardTexts;
    if (typeof value === "number") return awkwardNumbers;
    if (Array.isArray(value)) return [[], [""], ["\uD800"]];

    return [];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
