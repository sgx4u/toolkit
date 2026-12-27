import path from "node:path";
import { describe, expect, it } from "vitest";
import { findNodeId } from "./find-node-id.js";

const ids = new Set([
    "src/price.ts",
    "src/price.ts#withTax",
    "src/cart.ts",
    "src/cart.ts#total",
]);
const root = path.resolve("repo");

function find(name: string, cwd = root): ReturnType<typeof findNodeId> {
    return findNodeId({ name, ids, root, cwd });
}

describe("findNodeId", () => {
    it("takes an id as written", () => {
        expect(find("src/price.ts#withTax")).toEqual({
            id: "src/price.ts#withTax",
        });
    });

    it("reads a path with ./, backslashes or from the working folder", () => {
        expect(find("./src/price.ts")).toEqual({ id: "src/price.ts" });
        expect(find("src\\price.ts#withTax")).toEqual({
            id: "src/price.ts#withTax",
        });
        expect(find("price.ts#withTax", path.join(root, "src"))).toEqual({
            id: "src/price.ts#withTax",
        });
    });

    it.each([
        ["withtax", "src/price.ts#withTax"],
        ["src/shop.ts#total", "src/cart.ts#total"],
        ["cart", "src/cart.ts"],
        ["widthTax", "src/price.ts#withTax"],
    ])("suggests the closest ids for %s", (name, first) => {
        const found = find(name);

        expect(found.id).toBeUndefined();
        expect("closest" in found && found.closest[0]).toBe(first);
    });

    it("suggests nothing when the map is empty", () => {
        expect(
            findNodeId({ name: "x", ids: new Set(), root, cwd: root }),
        ).toEqual({ id: undefined, closest: [] });
    });
});
