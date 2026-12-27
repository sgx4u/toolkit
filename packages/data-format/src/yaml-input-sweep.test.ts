import { describe, expect, it } from "vitest";
import * as yamlPackage from "./topics/yaml.topic.js";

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
    formatYaml: { a: ["x", 1, null] },
    parseYaml: "a: [x, 1]",
    parseYamlDocuments: "a: 1\n---\nb: 2",
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__: 1",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
    "&a",
    "*a",
    "!",
    "- ",
];

const awkwardValues = [undefined, null, Number.NaN, -0, [[]], {}, 1n];

const functions = yamlPackage as unknown as Record<
    string,
    (argument: unknown) => unknown
>;

describe("input sweep", () => {
    it("has one ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(
            Object.keys(yamlPackage).sort(),
        );
    });

    it.each(Object.keys(ordinaryArguments))("%s only returns", (name) => {
        const awkward =
            name === "formatYaml"
                ? [...awkwardValues, ...awkwardTexts]
                : [
                      ...awkwardTexts,
                      ...awkwardTexts.map((text) =>
                          Object.freeze({ text, hasMergeKeys: true }),
                      ),
                  ];

        for (const argument of [ordinaryArguments[name], ...awkward]) {
            if (argument !== null && typeof argument === "object") {
                Object.freeze(argument);
            }

            expect(() => functions[name]!(argument)).not.toThrow();
        }
    });
});
