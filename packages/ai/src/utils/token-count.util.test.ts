import { describe, expect, it } from "vitest";
import { assertOverhead, countOneMessage } from "./token-count.util.js";

describe("token count utils", () => {
    it("counts one message", () => {
        expect(
            countOneMessage(
                { role: "user", content: "ab" },
                { countTokens: (text) => text.length },
            ),
        ).toBe(6);
    });

    it("throws for a bad overhead", () => {
        expect(() => assertOverhead("f", 0.5)).toThrow(
            "f: messageOverheadTokens must be a non-negative integer, received 0.5",
        );
        expect(() => assertOverhead("f", undefined)).not.toThrow();
    });
});
