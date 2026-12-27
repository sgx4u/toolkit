import { describe, expect, it } from "vitest";
import * as passwordPackage from "./topics/password.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return. Any
 * throw fails, and every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const policy = {
    text: "Hello",
    minimumLength: 8,
    requireLowercase: true,
    requireUppercase: true,
    requireNumber: true,
    requireSymbol: true,
};

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    getPasswordStrength: { text: "Hello", userInputs: ["Alice Example"] },
    isCommonPassword: "Hello",
    isStrongPassword: policy,
    listPasswordIssues: policy,
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "x".repeat(10_000),
    "\u{1f468}\u200d\u{1f469}\u200d\u{1f467}",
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

const functionNames = Object.entries(passwordPackage)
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
                passwordPackage as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            for (const argument of listArguments(ordinaryArguments[name])) {
                call(argument);
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...awkwardTexts];
    if (typeof ordinary === "object" && ordinary !== null) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** Awkward forms of one value, chosen from its kind. */
function listAwkwardValues(value: unknown): unknown[] {
    if (typeof value === "string") return awkwardTexts;
    if (typeof value === "number") return awkwardNumbers;
    if (typeof value === "boolean") return [false, true];

    return [[], [""], awkwardTexts, Array.from({ length: 1000 }, String)];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
