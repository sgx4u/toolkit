import { describe, expect, it } from "vitest";
import * as unitTopic from "./topics/unit.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow, and with unit names a request could
 * carry. A call may only return. Any
 * throw fails, and every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, object> = {
    convertUnit: { value: 1, from: "mile", to: "kilometer" },
    splitUnit: { value: 1, from: "meter", into: ["foot", "inch"] },
};

const awkwardNumbers = [
    0,
    -0,
    -1,
    1.5,
    5e-324,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
    Number.MAX_VALUE,
];

const awkwardNames = [
    "",
    "feet",
    "toString",
    "constructor",
    "__proto__",
    "kelvin",
    "liter",
];

/** The fields of each export that take a unit name or a list of them. */
const nameFields: Record<string, object[]> = {
    convertUnit: awkwardNames.flatMap((name) => [
        { from: name },
        { to: name },
        { from: name, to: name },
    ]),
    splitUnit: [
        { into: [] },
        { into: ["foot", "foot"] },
        { into: ["meter", "foot"] },
        ...awkwardNames.flatMap((name) => [
            { from: name },
            { into: [name] },
            { into: [name, "inch"] },
            { into: ["foot", name] },
        ]),
    ],
};

const functionNames = Object.entries(unitTopic)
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
                unitTopic as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;
            const ordinary = ordinaryArguments[name]!;
            const inputs = [
                ordinary,
                ...nameFields[name]!.map((fields) => ({
                    ...ordinary,
                    ...fields,
                })),
                ...awkwardNumbers.map((value) => ({ ...ordinary, value })),
                ...awkwardNumbers.map((fractionDigits) => ({
                    ...ordinary,
                    fractionDigits,
                })),
            ];

            for (const input of inputs) {
                Object.values(input).forEach((field) => Object.freeze(field));

                expect(() => call(Object.freeze(input))).not.toThrow();
            }
        },
    );
});
