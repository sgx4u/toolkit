import { describe, expect, it } from "vitest";
import { formatUlid } from "./ulid.util.js";

describe("formatUlid", () => {
    it("writes 26 characters", () => {
        expect(formatUlid({ time: 0, randomness: 31n })).toBe(
            "0000000000000000000000000Z",
        );
    });
});
