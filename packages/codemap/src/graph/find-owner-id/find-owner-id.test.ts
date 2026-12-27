import { describe, expect, it } from "vitest";
import { findOwnerId } from "./find-owner-id.js";

describe("findOwnerId", () => {
    it("finds the class of a member, and nothing for any other id", () => {
        const parents = new Map([["src/a.ts#Cart", "src/a.ts"]]);
        const find = (id: string): string | undefined =>
            findOwnerId(id, { parents });
        expect(find("src/a.ts#Cart.add")).toBe("src/a.ts#Cart");
        expect(find("src/a.ts#Cart")).toBeUndefined();
        expect(find("src/a.ts#Other.add")).toBeUndefined();
        expect(find("src/a.ts")).toBeUndefined();
    });
});

describe("findOwnerId on member names with a dot", () => {
    it.each(["src/a.ts#List.[Symbol.iterator]", "src/a.ts#List.static.of"])(
        "gives the class of %s",
        (id) => {
            const parents = new Map([["src/a.ts#List", "src/a.ts"]]);

            expect(findOwnerId(id, { parents })).toBe("src/a.ts#List");
        },
    );
});
