import { describe, expect, it } from "vitest";
import * as highlightPackage from "./topics/highlight.topic.js";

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
    highlightCode: { code: "let a = 1;", language: "ts" },
    loadCodeTheme: { theme: "dark", font: "Menlo" },
    tokenizeCode: { code: "let a = 1;", language: "ts" },
};

/** Fields that take one of a set of words. Any other text is a type error. */
const fixedWordFields = new Set(["theme"]);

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
const functionNames = Object.entries(highlightPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns for ordinary and awkward input",
        async (name) => {
            const call = (
                highlightPackage as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const argument of listArguments(ordinaryArguments[name])) {
                await call(argument);
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary];
    if (
        typeof ordinary === "object" &&
        ordinary !== null &&
        !Array.isArray(ordinary)
    ) {
        for (const [field, value] of Object.entries(ordinary)) {
            if (fixedWordFields.has(field)) continue;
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
    return [];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
