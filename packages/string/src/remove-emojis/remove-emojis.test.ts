import { describe, expect, it } from "vitest";
import { removeEmojis } from "./remove-emojis.js";

describe("removeEmojis", () => {
    it("drops emoji graphemes and keeps the rest", () => {
        expect(removeEmojis("a😀b")).toBe("ab");
        expect(removeEmojis("© 1")).toBe("© 1");
        expect(removeEmojis("")).toBe("");
        expect(removeEmojis("👨‍👩‍👧x")).toBe("x");
    });

    it("finishes a long input quickly", () => {
        const started = Date.now();
        expect(removeEmojis(`${"a".repeat(100_000)}😀`)).toBe(
            "a".repeat(100_000),
        );
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
