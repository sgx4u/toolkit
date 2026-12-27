import { describe, expect, it } from "vitest";
import {
    addNationalPrefix,
    findFormatRegion,
    spaceInternationalGroups,
} from "./phone-format.util.js";

describe("phone format helpers", () => {
    it("finds the region whose rules a number uses", () => {
        expect(findFormatRegion("44", "GB")).toBe("GB");
        expect(findFormatRegion("1", "CA")).toBe("US");
    });

    it("puts the national prefix at the first group", () => {
        expect(addNationalPrefix({ format: "$2 $3", prefixRule: "0$1" })).toBe(
            "0$2 $3",
        );
        expect(
            addNationalPrefix({ format: "$1 $2", prefixRule: undefined }),
        ).toBe("$1 $2");
    });

    it("spaces the international groups", () => {
        expect(spaceInternationalGroups("(201) 555-0123")).toBe("201 555 0123");
    });
});
