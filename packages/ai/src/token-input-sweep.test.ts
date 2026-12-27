import { describe, expect, it } from "vitest";
import * as tokenTopic from "./topics/token.topic.js";

/**
 * Calls every export with an ordinary text and with awkward ones, and checks
 * that each call returns a whole number of at least 0.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    countTokens: "One two three.",
    estimateTokenCount: "One two three.",
};

/** Text a caller passes by mistake: empty, white space, one character, and characters cut in half. */
const awkwardTexts = [
    "",
    " \n\n ",
    "a",
    "\uD800",
    "\uDC00a",
    "e\u0301",
    "\r\n",
];

const functionNames = Object.entries(tokenTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s returns a token count", (name) => {
        const call = (
            tokenTopic as unknown as Record<
                string,
                (argument: unknown) => number
            >
        )[name]!;

        for (const argument of [ordinaryArguments[name], ...awkwardTexts]) {
            const count = call(argument);
            expect(Number.isInteger(count) && count >= 0).toBe(true);
        }
    });
});
