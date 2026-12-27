import { describe, expect, it } from "vitest";
import * as idPackage from "./index.js";

/**
 * The input sweep: every function is called with one ordinary argument and
 * with the awkward values its types allow. A call may return, or throw the
 * function's own `RangeError`. Every argument object is frozen, so a mutation
 * fails too.
 *
 * A new function needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each function, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    createNanoId: { length: 8, alphabet: "abc" },
    createNumericCode: { length: 6 },
    createObjectId: {},
    createPrefixedId: { prefix: "user" },
    createReadableCode: { length: 8, groupSize: 4, hasCheckCharacter: true },
    createSnowflakeFactory: { workerId: 1, epoch: 0 },
    createToken: { byteLength: 16 },
    createUlid: {},
    createUlidFactory: {},
    createUuidV5: {
        namespace: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
        name: "a",
    },
    createUuidV7: {},
    createUuidV7Factory: {},
    decodeBase62: { text: "001", byteLength: 2 },
    decodeNumericId: { text: "nefiNU", alphabet: "abc", minimumLength: 6 },
    encodeBase62: 12n,
    encodeNumericId: { id: 12, alphabet: "abc", minimumLength: 6 },
    expandUuid: "02p5oQZoHTv0zeY5yG21K3",
    getObjectIdTimestamp: "621537ee0000000000000000",
    getUlidTimestamp: "01ARYZ6S41TSV4RRFFQ69G5FAV",
    getUuidTimestamp: "017f22e2-79b0-7cc3-98c4-dc0c0c07398f",
    parsePrefixedId: { text: "user_1", prefix: "user" },
    parseReadableCode: {
        text: "7KQ4-M9XT",
        length: 8,
        hasCheckCharacter: true,
    },
    parseSnowflake: { id: "1", epoch: 0 },
    shortenUuid: "017f22e2-79b0-7cc3-98c4-dc0c0c07398f",
};

/** The text a function also takes in place of its arguments object. */
const ordinaryTexts: Record<string, string> = {
    createPrefixedId: "user",
    decodeBase62: "001",
    parsePrefixedId: "user_1",
    parseReadableCode: "7KQ4-M9XT",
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

const functionNames = Object.entries(idPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every function", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns or throws its own RangeError",
        async (name) => {
            const call = (
                idPackage as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            const variants = variantsOf(ordinaryArguments[name]);
            const text = ordinaryTexts[name];
            if (text !== undefined) variants.push(...variantsOf(text));

            for (const argument of variants) {
                try {
                    const result = call(argument);
                    // A factory is checked by calling what it makes.
                    await (typeof result === "function" ? result() : result);
                } catch (error) {
                    expect(error).toBeInstanceOf(RangeError);
                    expect((error as Error).message).toMatch(`${name}`);
                }
            }
        },
    );
});

/** The ordinary argument and the awkward ones of the same type. */
function variantsOf(ordinary: unknown): unknown[] {
    if (typeof ordinary === "string") return [ordinary, ...awkwardTexts];
    if (typeof ordinary === "bigint") return [ordinary, 0n, -1n, 1n << 70n];

    const fields = ordinary as Record<string, unknown>;
    const variants: unknown[] = [Object.freeze({ ...fields })];
    for (const [key, value] of Object.entries(fields)) {
        const others =
            typeof value === "string"
                ? awkwardTexts
                : typeof value === "boolean"
                  ? [!value]
                  : awkwardNumbers;
        for (const other of others) {
            variants.push(Object.freeze({ ...fields, [key]: other }));
        }
    }

    return variants;
}
