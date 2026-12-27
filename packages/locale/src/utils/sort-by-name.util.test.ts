import { describe, expect, it } from "vitest";
import { sortByName } from "./sort-by-name.util.js";

describe("sortByName", () => {
    it("sorts a copy in the order of the locale", () => {
        const items = ["z", "ö", "a"];
        const nameOf = (item: string) => item;
        expect(sortByName({ items, nameOf })).toEqual(["a", "ö", "z"]);
        expect(sortByName({ items, nameOf, locale: "sv" })).toEqual([
            "a",
            "z",
            "ö",
        ]);
        expect(items).toEqual(["z", "ö", "a"]);
    });
});
