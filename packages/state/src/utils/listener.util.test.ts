import { describe, expect, it } from "vitest";
import { throwCollected } from "./listener.util.js";

describe("throwCollected", () => {
    it("throws one error as it is and several together", () => {
        const error = new Error("one");

        expect(() => throwCollected([])).not.toThrow();
        expect(() => throwCollected([error])).toThrow(error);
        expect(() => throwCollected([error, error])).toThrow(
            "2 errors were thrown",
        );
    });
});
