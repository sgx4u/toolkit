import { describe, expect, it } from "vitest";
import { readInteger } from "./integer.util.js";

describe("readInteger", () => {
    it("names the function and the argument", () => {
        expect(() =>
            readInteger({
                functionName: "f",
                name: "length",
                value: 0,
                minimum: 1,
                maximum: 2,
            }),
        ).toThrow("f: length must be a whole number from 1 to 2, received 0");
    });
});
