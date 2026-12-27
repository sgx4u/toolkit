import { describe, expect, it } from "vitest";
import {
    listFieldTexts,
    readFieldValues,
    toFieldKey,
} from "./search-field.util.js";

describe("search field", () => {
    it("reads texts and numbers of a field value", () => {
        expect(listFieldTexts(["a", 2])).toEqual(["a", "2"]);
        expect(listFieldTexts("a")).toEqual(["a"]);
        expect(listFieldTexts(null)).toEqual([]);
        expect(listFieldTexts(undefined)).toEqual([]);
    });

    it("reads a property or the result of a function", () => {
        const item = { tags: ["a", 2], isOpen: true };

        expect(readFieldValues(item, "tags")).toEqual(["a", 2]);
        expect(readFieldValues(item, "isOpen")).toEqual([]);
        expect(readFieldValues(item, ({ isOpen }) => String(isOpen))).toEqual([
            "true",
        ]);
    });

    it("compares names without case and invisible characters", () => {
        expect(toFieldKey("La\u00ADbel")).toBe("label");
    });

    it("compares names in any width and encoding of an accent", () => {
        expect(toFieldKey("cate\u0301gorie")).toBe("cat\u00E9gorie");
        expect(toFieldKey("ＬＡＢＥＬ")).toBe("label");
    });
});
