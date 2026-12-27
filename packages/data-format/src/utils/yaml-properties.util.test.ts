import { describe, expect, it } from "vitest";
import { createCursor } from "./yaml-cursor.util.js";
import { readProperties } from "./yaml-properties.util.js";

/** Reads the properties at the start of a text. */
function read(text: string): unknown {
    return readProperties(createCursor(text, false), false);
}

describe("readProperties", () => {
    it("reads an anchor and a core tag", () => {
        expect(read("&a !!str x")).toEqual({
            anchor: "a",
            tag: { name: "str", line: 1 },
        });
    });

    it.each(["&a &b x", "!!str !!int x", "!!str> x", "!local x", "& x"])(
        "refuses %j",
        (text) => {
            expect(() => read(text)).toThrow();
        },
    );
});
