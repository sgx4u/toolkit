import { describe, expect, it } from "vitest";
import * as diffPackage from "./topics/diff.topic.js";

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
    applyTextEdits: {
        text: "hello\n",
        edits: [{ oldText: "hello", newText: "hallo" }],
    },
    applyUnifiedDiff: {
        text: "hello\n",
        patch: "--- first\n+++ second\n@@ -1 +1 @@\n-hello\n+hallo\n",
        maxOffset: 1,
    },
    applyV4aDiff: { text: "hello\n", diff: "@@\n-hello\n+hallo\n" },
    diffText: { first: "hello", second: "hallo", unit: "word" },
    formatUnifiedDiff: { first: "hello", second: "hallo", contextLines: 1 },
    getDiffRows: {
        first: "hello",
        second: "hallo",
        contextLines: 1,
        ignoreWhitespace: true,
    },
    getUnifiedDiffRows: {
        hunks: [
            {
                oldStart: 1,
                oldLines: 1,
                newStart: 1,
                newLines: 1,
                heading: "",
                lines: [
                    { type: "remove", text: "hello" },
                    { type: "add", text: "hallo" },
                ],
            },
        ],
    },
    parseUnifiedDiff: "--- first\n+++ second\n@@ -1 +1 @@\n-hello\n+hallo\n",
    revertUnifiedDiff: {
        text: "hallo\n",
        patch: "@@ -1 +1 @@\n-hello\n+hallo\n",
        maxOffset: 1,
    },
    stringifyUnifiedDiff: [
        {
            oldPath: "a",
            newPath: "a",
            hunks: [
                {
                    oldStart: 1,
                    oldLines: 1,
                    newStart: 1,
                    newLines: 1,
                    heading: "",
                    lines: [
                        { type: "remove", text: "hello" },
                        { type: "add", text: "hallo" },
                    ],
                },
            ],
        },
    ],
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

/** Functions whose list holds objects, which a list of texts is not. */
const objectListFunctions = new Set([
    "getUnifiedDiffRows",
    "stringifyUnifiedDiff",
]);

const bareStringFunctions = new Set(["parseUnifiedDiff"]);

const functionNames = Object.entries(diffPackage)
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
                diffPackage as unknown as Record<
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

    it("leaves a parsed file passed as the patch unchanged", () => {
        const [file] = diffPackage.parseUnifiedDiff(
            "--- first\n+++ second\n@@ -1 +1 @@\n-hello\n+hallo\n",
        );
        const patch = freezeDeep(file) as NonNullable<typeof file>;

        expect(
            diffPackage.applyUnifiedDiff({ text: "hello\n", patch }),
        ).toEqual({ applied: true, text: "hallo\n" });
        expect(
            diffPackage.revertUnifiedDiff({ text: "hallo\n", patch }),
        ).toEqual({ applied: true, text: "hello\n" });
    });
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(name: string, ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary];
    if (!objectListFunctions.has(name)) {
        variants.push(...listAwkwardValues(ordinary, ""));
    }
    if (
        typeof ordinary === "object" &&
        ordinary !== null &&
        !Array.isArray(ordinary)
    ) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value, field)) {
                if (objectListFunctions.has(name)) continue;
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
    }
    if (typeof ordinary === "string" || bareStringFunctions.has(name)) {
        variants.push(...awkwardTexts);
    }
    if (typeof ordinary === "number") {
        variants.push(...awkwardNumbers);
    }
    if (Array.isArray(ordinary) && !objectListFunctions.has(name)) {
        variants.push([], [""], ["\uD800"], ["x".repeat(10_000)]);
    }

    if (Array.isArray(ordinary)) variants.push([]);
    if (name === "getUnifiedDiffRows") {
        const { hunks } = ordinary as { hunks: object[] };
        variants.push(
            ...listHunkVariants(hunks[0]!).map((hunk) => ({ hunks: [hunk] })),
        );
    }
    if (name === "stringifyUnifiedDiff") {
        const [file] = ordinary as { hunks: object[] }[];
        for (const text of awkwardTexts) {
            variants.push([{ ...file, oldPath: text, newPath: text }]);
        }
        variants.push(
            ...listHunkVariants(file!.hunks[0]!).map((hunk) => [
                { ...file, hunks: [hunk] },
            ]),
        );
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** A hunk with one field, or the text of its lines, made awkward. */
function listHunkVariants(hunk: object): unknown[] {
    const variants: unknown[] = [{ ...hunk, lines: [] }];
    for (const field of ["oldStart", "oldLines", "newStart", "newLines"]) {
        for (const number of awkwardNumbers) {
            variants.push({ ...hunk, [field]: number });
        }
    }
    for (const text of awkwardTexts) {
        variants.push(
            { ...hunk, heading: text },
            {
                ...hunk,
                lines: [
                    { type: "remove", text },
                    { type: "add", text },
                ],
            },
        );
    }

    return variants;
}

/** Awkward forms of one value, chosen from the field name and the value's kind. */
function listAwkwardValues(value: unknown, field: string): unknown[] {
    if (field === "unit") return ["word", "line", "grapheme"];
    if (field === "edits") {
        return [
            [],
            ...awkwardTexts.map((text) => [
                { oldText: text, newText: text, replaceAll: true },
            ]),
        ];
    }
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
