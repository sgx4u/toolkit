import { expect, it, vi } from "vitest";

vi.mock("zod/mini", () => {
    throw new Error("the path entry must not load Zod");
});

it("gives the two path checks without loading Zod", async () => {
    const entry = await import("./path.js");

    expect(Object.keys(entry).sort()).toEqual([
        "isFileName",
        "isSafeRelativePath",
    ]);
    expect(entry.isFileName("a.txt")).toBe(true);
    expect(entry.isSafeRelativePath("../a.txt")).toBe(false);
});
