import { describe, expect, it } from "vitest";
import { isInNodeModules } from "./is-in-node-modules.util.js";

describe("isInNodeModules", () => {
    it("is true for a node_modules segment at any depth", () => {
        expect(isInNodeModules("node_modules/a/index.ts")).toBe(true);
        expect(isInNodeModules("src/node_modules/inner/i.ts")).toBe(true);
    });

    it("is false for a name that only contains the word", () => {
        expect(isInNodeModules("src/my_node_modules/a.ts")).toBe(false);
        expect(isInNodeModules("src/node_modules.ts")).toBe(false);
    });
});
