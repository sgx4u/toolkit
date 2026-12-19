import { describe, expect, it } from "vitest";
import * as booleanPackage from "./index.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * the awkward values its types allow. No function of this package throws, so
 * every call must return. A thrown error fails the sweep, and so does a
 * changed input, because every argument is frozen.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** A truthy check on numbers, used wherever a predicate is needed. */
const isEven = (value: number): boolean => value % 2 === 0;

/** A second predicate, so a list of predicates can disagree. */
const isPositive = (value: number): boolean => value > 0;

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    allPass: [isEven, isPositive],
    anyPass: [isEven, isPositive],
    areEqual: [true, true, false],
    countTrue: [true, false, true],
    exactlyOne: [false, true, false],
    exactlyOnePass: [isEven, isPositive],
    formatBoolean: {
        value: true,
        style: "yes-no",
        locale: "fr",
        capitalization: "sentence",
    },
    getBooleanWords: "fr",
    isMajorityTrue: [true, true, false],
    listBooleanLocales: undefined,
    nonePass: [isEven, isPositive],
    parseBoolean: {
        value: "oui",
        locale: "fr",
        truthyWords: ["ok"],
        falsyWords: ["nope"],
        fallback: false,
    },
};

/**
 * Text a caller passes by mistake: empty, only spaces, a word no list holds,
 * a language the package does not know, and a tag in the wrong shape.
 */
const awkwardStrings = ["", "   ", "maybe", "xx", "fr_FR"];

/**
 * Fields whose type is a fixed set of words. An awkward string is not in
 * their type, so the sweep only leaves them out.
 */
const fixedWordFields = new Set(["style", "capitalization"]);

const functionNames = Object.entries(booleanPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s returns for every awkward value", (name) => {
        const call = (
            booleanPackage as unknown as Record<
                string,
                (argument: unknown) => unknown
            >
        )[name]!;

        for (const argument of listArguments(ordinaryArguments[name])) {
            expect(
                () => {
                    const result = call(argument);
                    // A combinator returns a predicate; run it too.
                    if (typeof result === "function") {
                        (result as (value: number) => boolean)(2);
                    }
                },
                describeCall(name, argument),
            ).not.toThrow();
        }
    });
});

/**
 * Lists the ordinary argument and its awkward forms: an array emptied and cut
 * to one item, a string replaced by every awkward string, a boolean flipped,
 * and each field of an arguments object changed in the same ways or left out.
 * A field with a fixed set of words is only left out.
 * Every value is frozen, so a function that changes its input throws a
 * `TypeError` and fails the sweep.
 */
function listArguments(ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary)];
    if (isPlainObject(ordinary)) {
        for (const [field, value] of Object.entries(ordinary)) {
            const awkwardValues = fixedWordFields.has(field)
                ? []
                : listAwkwardValues(value);
            for (const awkward of [undefined, ...awkwardValues]) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
    }

    return variants.map(freezeDeep);
}

/** The awkward forms of one value: none for a value that is not an array, a string or a boolean. */
function listAwkwardValues(value: unknown): unknown[] {
    if (typeof value === "string") return awkwardStrings;
    if (typeof value === "boolean") return [!value];
    if (Array.isArray(value)) return [[], value.slice(0, 1)];

    return [];
}

/** Freezes arrays and plain objects all the way down, and leaves functions alone. */
function freezeDeep<Value>(value: Value): Value {
    if (Array.isArray(value) || isPlainObject(value)) {
        for (const inner of Object.values(value)) freezeDeep(inner);
        Object.freeze(value);
    }

    return value;
}

/** Whether a value is an object literal, not an array or a function. */
function isPlainObject(value: unknown): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        Object.getPrototypeOf(value) === Object.prototype
    );
}

/** Names a call in a failure message. */
function describeCall(name: string, argument: unknown): string {
    return `${name}(${JSON.stringify(argument)})`;
}
