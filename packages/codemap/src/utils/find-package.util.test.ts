import { describe, expect, it } from "vitest";
import { findPackage } from "./find-package.util.js";

describe("findPackage", () => {
    const packages = [{ path: "." }, { path: "apps/web" }, { path: "apps" }];

    it("gives the deepest folder that holds the file", () => {
        expect(findPackage("apps/web/src/a.ts", packages)).toBe(packages[1]);
        expect(findPackage("apps/website/a.ts", packages)).toBe(packages[2]);
        expect(findPackage("src/a.ts", packages)).toBe(packages[0]);
    });

    it("gives nothing for a file outside every package", () => {
        expect(findPackage("src/a.ts", [{ path: "apps" }])).toBeUndefined();
    });
});
