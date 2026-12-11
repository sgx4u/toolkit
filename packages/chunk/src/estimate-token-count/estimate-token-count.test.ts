import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { estimateTokenCount } from "../index.js";

/** A function whose `name` is empty, so error text says `a function`. */
function createAnonymousFunction(): () => undefined {
    return function () {
        return undefined;
    };
}

function createTaggedObject(tag: string): object {
    const value = Object.create(Object.create(null)) as {
        [Symbol.toStringTag]?: string;
    };
    value[Symbol.toStringTag] = tag;
    return value;
}

function createFunctionWithThrowingName(): object {
    return new Proxy(
        function parse() {
            return undefined;
        },
        {
            get(target, property, receiver) {
                if (property === "name") {
                    throw new Error("no");
                }

                return Reflect.get(target, property, receiver);
            },
        },
    );
}

function createArrayWithThrowingLength(): unknown[] {
    return new Proxy([1, 2, 3], {
        get(target, property, receiver) {
            if (property === "length") {
                throw new Error("no");
            }

            return Reflect.get(target, property, receiver);
        },
    });
}

function createObjectWithThrowingTag(): object {
    const value = Object.create(Object.create(null));
    Object.defineProperty(value, Symbol.toStringTag, {
        get() {
            throw new Error("no");
        },
    });
    return value;
}

describe("estimateTokenCount", () => {
    it("returns 0 for an empty string", () => {
        expect(estimateTokenCount("")).toBe(0);
    });

    it("rounds a partial group of ASCII characters up", () => {
        expect(estimateTokenCount("a")).toBe(1);
        expect(estimateTokenCount("ab")).toBe(1);
        expect(estimateTokenCount("abc")).toBe(1);
        expect(estimateTokenCount("abcd")).toBe(1);
        expect(estimateTokenCount("abcde")).toBe(2);
    });

    it("counts hello as two tokens", () => {
        expect(estimateTokenCount("hello")).toBe(2);
    });

    it("counts one non-ASCII code point as one token", () => {
        expect(estimateTokenCount("ह")).toBe(1);
        expect(estimateTokenCount("🙂")).toBe(1);
    });

    it("counts a surrogate pair once, not as two UTF-16 units", () => {
        const emoji = "🙂";
        expect(emoji.length).toBe(2);
        expect(estimateTokenCount(emoji)).toBe(1);
    });

    it("adds ASCII quarters and non-ASCII code points before rounding", () => {
        expect(estimateTokenCount("hello🙂")).toBe(3);
        expect(estimateTokenCount("abcd🙂")).toBe(2);
    });

    it("counts every code point in a multi-code-point grapheme", () => {
        const family = "👨‍👩‍👧‍👦";
        const codePointCount = [...family].length;
        expect(codePointCount).toBeGreaterThan(1);
        expect(estimateTokenCount(family)).toBe(codePointCount);
    });

    it("is at least 1 for every non-empty string", () => {
        expect(estimateTokenCount(" ")).toBe(1);
        expect(estimateTokenCount("\n")).toBe(1);
        expect(estimateTokenCount("বাংলা")).toBeGreaterThanOrEqual(1);
    });

    it("does not decrease when text is appended", () => {
        const steps = ["", "a", "ab", "ab ", "ab c", "ab c🙂", "ab c🙂d"];
        const counts = steps.map((step) => estimateTokenCount(step));
        for (let index = 1; index < counts.length; index++) {
            const previous = counts[index - 1] ?? 0;
            const current = counts[index] ?? 0;
            expect(current).toBeGreaterThanOrEqual(previous);
        }
    });

    it("stays at least 1 for non-empty text and never decreases when text is appended", () => {
        fc.assert(
            fc.property(
                fc.string({ maxLength: 24 }),
                fc.string({ maxLength: 12 }),
                (prefix, suffix) => {
                    const combined = `${prefix}${suffix}`;
                    const prefixCount = estimateTokenCount(prefix);
                    const combinedCount = estimateTokenCount(combined);
                    expect(combinedCount).toBeGreaterThanOrEqual(prefixCount);
                    if (prefix.length > 0) {
                        expect(prefixCount).toBeGreaterThanOrEqual(1);
                    }
                    if (combined.length > 0) {
                        expect(combinedCount).toBeGreaterThanOrEqual(1);
                    }
                    expect(estimateTokenCount(prefix)).toBe(prefixCount);
                },
            ),
            { seed: 20_261_130, numRuns: 40 },
        );
    });

    it("throws TypeError when text is not a string", () => {
        expect(() =>
            estimateTokenCount(undefined as unknown as string),
        ).toThrow(TypeError);
        expect(() =>
            estimateTokenCount(undefined as unknown as string),
        ).toThrow(/estimateTokenCount: expected "text" to be a string/);
    });

    it.each([
        { text: undefined, received: "undefined", scenario: "undefined" },
        { text: 1, received: "1", scenario: "a number" },
        {
            text: createAnonymousFunction(),
            received: "a function",
            scenario: "an anonymous function",
        },
        {
            text: function parse() {
                return undefined;
            },
            received: "a function named parse",
            scenario: "a named function",
        },
        {
            text: [],
            received: "an array of length 0",
            scenario: "an empty array",
        },
        { text: {}, received: "an object", scenario: "a plain object" },
        { text: new Date(), received: "a Date", scenario: "a Date" },
    ])("names $scenario as the received text", ({ text, received }) => {
        expect(() => estimateTokenCount(text as never)).toThrow(
            new TypeError(
                `estimateTokenCount: expected "text" to be a string, but received ${received}.`,
            ),
        );
    });
});

describe("estimateTokenCount received-value wording", () => {
    it.each([
        {
            value: new Uint8Array(2),
            received: "an Uint8Array",
            scenario: "a Uint8Array",
        },
        {
            value: createTaggedObject("Module"),
            received: "a Module",
            scenario: "a tagged object",
        },
        {
            value: createTaggedObject("URL"),
            received: "an URL",
            scenario: "a vowel-tagged object",
        },
        {
            value: Object.create(Object.create(null)),
            received: "an object",
            scenario: "a nameless object",
        },
        {
            value: createArrayWithThrowingLength(),
            received: "an object",
            scenario: "an array whose length throws",
        },
        {
            value: createFunctionWithThrowingName(),
            received: "a function",
            scenario: "a function whose name throws",
        },
        {
            value: createObjectWithThrowingTag(),
            received: "an object",
            scenario: "an object whose tag throws",
        },
    ])("names $scenario in the error message", ({ value, received }) => {
        expect(() => estimateTokenCount(value as never)).toThrow(
            new TypeError(
                `estimateTokenCount: expected "text" to be a string, but received ${received}.`,
            ),
        );
    });
});
