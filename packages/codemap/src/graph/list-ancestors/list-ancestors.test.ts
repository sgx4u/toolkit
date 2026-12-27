import { expect, it } from "vitest";
import { listAncestors } from "./list-ancestors.js";

it("lists a node and what holds it, nearest first", () => {
    const parents = new Map([
        ["src/a.ts", "dir:src"],
        ["dir:src", "project:root"],
    ]);

    expect(listAncestors("src/a.ts", { parents })).toEqual([
        "src/a.ts",
        "dir:src",
        "project:root",
    ]);
    expect(listAncestors("project:root", { parents })).toEqual([
        "project:root",
    ]);
});
