import { describe, expect, it } from "vitest";
import { countBytes } from "../count-bytes/count-bytes.js";
import { truncateToBytes } from "./truncate-to-bytes.js";

describe("truncateToBytes", () => {
    it("stays within the byte budget and does not split a grapheme", () => {
        const result = truncateToBytes({ text: "éééé", maximumBytes: 5 });
        expect(result).toBe("é…");
        expect(countBytes(result)).toBeLessThanOrEqual(5);
        expect(truncateToBytes({ text: "hi", maximumBytes: 10 })).toBe("hi");
        expect(
            truncateToBytes({
                text: "e\u0301",
                maximumBytes: 2,
                omission: "",
            }),
        ).toBe("");
        expect(truncateToBytes({ text: "", maximumBytes: 4 })).toBe("");
        expect(truncateToBytes({ text: "👨‍👩‍👧", maximumBytes: 4 })).toBe("…");
        expect(truncateToBytes({ text: "e\u0301", maximumBytes: 4 })).toBe(
            "e\u0301",
        );
        expect(truncateToBytes({ text: "مرحبا", maximumBytes: 4 })).toBe("…");
        expect(truncateToBytes({ text: "你好", maximumBytes: 4 })).toBe("…");
        expect(truncateToBytes({ text: "a\r\nb", maximumBytes: 3 })).toBe("…");
        expect(truncateToBytes({ text: "\uD800ab", maximumBytes: 4 })).toBe(
            "…",
        );
    });

    it("handles tight limits", () => {
        expect(
            truncateToBytes({
                text: "hello world",
                maximumBytes: 3,
                omission: "…",
            }),
        ).toBe("…");
        expect(
            truncateToBytes({
                text: "hello world",
                maximumBytes: 2,
                omission: "…",
            }),
        ).toBe("");
        expect(
            truncateToBytes({
                text: "hello world",
                maximumBytes: 2,
                omission: "abc",
            }),
        ).toBe("ab");
        expect(
            truncateToBytes({
                text: "hello world",
                maximumBytes: 0,
                omission: "",
            }),
        ).toBe("");
        expect(
            truncateToBytes({
                text: "ab👨\u200d👩",
                maximumBytes: 6,
                omission: "",
            }),
        ).toBe("ab");
        expect(
            truncateToBytes({
                text: "👨\u200d👩",
                maximumBytes: 2,
                omission: "",
            }),
        ).toBe("");
    });

    it("clamps a negative, fractional or NaN budget", () => {
        expect(truncateToBytes({ text: "hello", maximumBytes: -1 })).toBe("");
        expect(truncateToBytes({ text: "hello", maximumBytes: 2.9 })).toBe("");
        expect(
            truncateToBytes({
                text: "hello",
                maximumBytes: 5.9,
                omission: "",
            }),
        ).toBe("hello");
        expect(
            truncateToBytes({ text: "hello", maximumBytes: Number.NaN }),
        ).toBe("");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hi", maximumBytes: 10 });
        expect(truncateToBytes(input)).toBe("hi");
        expect(input).toEqual({ text: "hi", maximumBytes: 10 });
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(
            truncateToBytes({ text, maximumBytes: 20, omission: "" }).length,
        ).toBe(20);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
