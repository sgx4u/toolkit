import { describe, expect, it } from "vitest";
import { createHeaderReader } from "./header-source.util.js";

describe("createHeaderReader", () => {
    it("reads a record by any case and joins a list", () => {
        const read = createHeaderReader({ "X-Test": ["a", "b"] });

        expect(read("x-test")).toBe("a,b");
        expect(read("other")).toBeUndefined();
    });

    it("reads a Headers object", () => {
        const read = createHeaderReader(new Headers({ "X-Test": "a" }));

        expect(read("x-test")).toBe("a");
        expect(read("other")).toBeUndefined();
    });
});
