import { describe, expect, it } from "vitest";
import { readTextArguments } from "./arguments.util.js";

describe("readTextArguments", () => {
    it("reads the bare form and the object form", () => {
        expect(readTextArguments("a")).toEqual({ text: "a" });
        expect(readTextArguments({ text: "a", limit: 1 })).toEqual({
            text: "a",
            limit: 1,
        });
    });
});
