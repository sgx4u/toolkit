import { describe, expect, it } from "vitest";
import * as chunkPackage from "./index.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * the awkward values its types allow. A call may return, or throw the
 * package's own `RangeError` (`<functionName>: ...`). Anything else fails: an
 * engine error, or a changed input, because every argument is frozen.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const markdown = [
    "# Guide",
    "",
    "One two three. Four five six.",
    "",
    "```js",
    "const first = 1;",
    "const second = 2;",
    "```",
    "",
    "| name | value |",
    "| ---- | ----- |",
    "| a    | 1     |",
    "| b    | 2     |",
    "",
    "## Setup",
    "",
    "Seven eight nine ten.",
].join("\n");

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    chunkMarkdown: { markdown, maxTokens: 12, overlapTokens: 3 },
    // chunkMarkdown also takes the bare document; the unit tests call it so.
    chunkText: {
        text: "One two three. Four five six.\n\nSeven eight nine ten.",
        maxTokens: 8,
        overlapTokens: 2,
    },
    estimateTokenCount: "One two three.",
    truncateMarkdownToTokens: { markdown, maxTokens: 30 },
};

/**
 * Sizes a caller passes by mistake: zero, a negative, a fraction, one, and a
 * size far above the text.
 */
const awkwardNumbers = [0, -1, 1.5, 1, 1_000_000];

/** Text a caller passes by mistake: empty, only whitespace, and one character. */
const awkwardStrings = ["", " \n\n ", "a"];

/** Fields the sweep also leaves out, because every function that takes them has a default. */
const optionalFields = ["overlapTokens"];

/** Fields a function also takes alone, as its whole argument. */
const bareTextFields = ["text"];

const functionNames = Object.entries(chunkPackage)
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
                chunkPackage as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            for (const argument of listArguments(ordinaryArguments[name])) {
                let thrown: unknown;
                try {
                    call(argument);
                } catch (error) {
                    thrown = error;
                }

                if (thrown === undefined) continue;
                expect(thrown, describeCall(name, argument)).toBeInstanceOf(
                    RangeError,
                );
                expect(
                    (thrown as RangeError).message,
                    describeCall(name, argument),
                ).toMatch(new RegExp(`^${name}: `));
            }
        },
    );
});

/**
 * Lists the ordinary argument and its awkward forms: a string replaced by
 * every awkward string, and each field of an arguments object replaced by
 * every awkward value of its kind, or left out when it is optional. Every
 * value is frozen, so a function that changes its input throws a `TypeError`
 * and fails the sweep.
 */
function listArguments(ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary)];
    if (typeof ordinary === "object" && ordinary !== null) {
        // The functions that take a bare text are called with it too.
        const bareText = Object.entries(ordinary).find(([field]) =>
            bareTextFields.includes(field),
        );
        if (bareText !== undefined) variants.push(bareText[1]);
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
            if (optionalFields.includes(field)) {
                variants.push({ ...ordinary, [field]: undefined });
            }
        }
    }

    return variants.map((variant) => Object.freeze(variant));
}

/** The awkward forms of one value: none for a value that is not a string or a number. */
function listAwkwardValues(value: unknown): unknown[] {
    if (typeof value === "string") return awkwardStrings;
    if (typeof value === "number") return awkwardNumbers;

    return [];
}

/** Names a call in a failure message. */
function describeCall(name: string, argument: unknown): string {
    return `${name}(${JSON.stringify(argument)})`;
}
