import { describe, expect, it } from "vitest";
import * as typesPackage from "./index.js";

/**
 * The package exports types only, so there is no function to sweep. This
 * keeps it so: a runtime export would need its own tests and a size budget.
 */
describe("input sweep", () => {
    it("has no runtime export", () => {
        expect(Object.keys(typesPackage)).toEqual([]);
    });
});
