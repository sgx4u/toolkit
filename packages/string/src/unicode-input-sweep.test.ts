import { describe, expect, it } from "vitest";
import * as unicodeTopic from "./topics/unicode.topic.js";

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
    areConfusable: { first: "a", second: "b" },
    escapeHiddenCharacters: { text: "Hello", kinds: ["invisible"] },
    findHiddenCharacters: { text: "Hello", kinds: ["invisible"] },
    getScripts: "Hello",
    hasHiddenCharacters: { text: "Hello", kinds: ["invisible"] },
    isMixedScript: "Hello",
    revealHiddenText: "Hello",
    stripHiddenCharacters: { text: "Hello", kinds: ["invisible"] },
    toConfusableSkeleton: "Hello",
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

/** The exports that take a bare text as well as an object. */
const bareStringFunctions = new Set([
    "escapeHiddenCharacters",
    "findHiddenCharacters",
    "hasHiddenCharacters",
    "stripHiddenCharacters",
]);

const functionNames = Object.entries(unicodeTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s only returns", (name) => {
        const call = (
            unicodeTopic as unknown as Record<
                string,
                (...arguments_: unknown[]) => unknown
            >
        )[name]!;

        for (const argument of listArguments(name, ordinaryArguments[name])) {
            expect(() => call(argument)).not.toThrow();
        }
    });
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(name: string, ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary)];
    if (
        typeof ordinary === "object" &&
        ordinary !== null &&
        !Array.isArray(ordinary)
    ) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
    }
    if (typeof ordinary === "string" || bareStringFunctions.has(name)) {
        variants.push(...awkwardTexts);
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** Awkward forms of one value, chosen from the value's kind. */
function listAwkwardValues(value: unknown): unknown[] {
    if (typeof value === "string") return awkwardTexts;
    if (Array.isArray(value)) return [[], ["tag"]];

    return [];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
