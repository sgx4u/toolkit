import { describe, expect, it } from "vitest";
import { createChildrenReader } from "./children.util.js";

describe("createChildrenReader", () => {
    it("reads the property, or uses getChildren when given", () => {
        expect(
            createChildrenReader("items", undefined)({ items: [1] }),
        ).toEqual([1]);
        expect(
            createChildrenReader(
                "items",
                (node: { list: number[] }) => node.list,
            )({ list: [2] }),
        ).toEqual([2]);
    });
});
