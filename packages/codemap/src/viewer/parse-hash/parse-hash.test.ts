import { expect, it } from "vitest";
import { formatHash, parseHash } from "./parse-hash.js";

it("keeps a plain address readable", () => {
    expect(formatHash({ layer: "dir:src/bookmarks" })).toBe(
        "#dir:src/bookmarks",
    );
    expect(parseHash("#dir:src/bookmarks")).toEqual({
        layer: "dir:src/bookmarks",
    });
});

it.each([
    "src/app/(marketing)/[id]/page.tsx#default",
    "more:dir:src",
    "src/a&from=b%20c?.ts#é ü",
])("reads back %s as a layer and as an origin", (id) => {
    expect(parseHash(formatHash({ layer: id }))).toEqual({ layer: id });
    expect(parseHash(formatHash({ layer: "x", from: id, node: id }))).toEqual({
        layer: "x",
        from: id,
        node: id,
    });
});

it("reads an address somebody typed by hand", () => {
    expect(parseHash("")).toBeUndefined();
    expect(parseHash("#")).toBeUndefined();
    expect(parseHash("#src/a.ts#run")).toEqual({ layer: "src/a.ts#run" });
    expect(parseHash("#100%&other=1")).toEqual({ layer: "100%" });
});

it("writes an id with a lone surrogate as a replacement character", () => {
    expect(parseHash(formatHash({ layer: "src/a\uD83D.ts" }))).toEqual({
        layer: "src/a\uFFFD.ts",
    });
});
