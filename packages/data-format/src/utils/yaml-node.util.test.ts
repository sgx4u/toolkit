import { describe, expect, it } from "vitest";
import { createCursor } from "./yaml-cursor.util.js";
import { createAlias, createScalar, openCollection } from "./yaml-node.util.js";

describe("the YAML values", () => {
    it("types plain text and records its anchor", () => {
        const cursor = createCursor("", false);

        const scalar = { text: "1", isPlain: true, line: 1 };

        expect(createScalar(cursor, { anchor: "a" }, scalar)).toBe(1);
        expect(createAlias(cursor, "a")).toBe(1);
    });

    it("records a list when it closes", () => {
        const cursor = createCursor("", false);
        const close = openCollection<string[]>(cursor, { anchor: "a" }, "seq");

        expect(() => createAlias(cursor, "a")).toThrow("inside its anchor");
        close(["x"]);
        expect(createAlias(cursor, "a")).toEqual(["x"]);
    });
});
