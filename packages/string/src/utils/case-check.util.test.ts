import { describe, expect, it } from "vitest";
import { isConvertedForm } from "./case-check.util.js";

describe("isConvertedForm", () => {
    it("passes when any boundary setting returns the same text", () => {
        expect(
            isConvertedForm({
                text: "userID",
                convert: ({ text, keepConsecutiveUppercase }) =>
                    keepConsecutiveUppercase ? text : "userId",
            }),
        ).toBe(true);
        expect(
            isConvertedForm({
                text: "fooBar",
                convert: () => "foo_bar",
            }),
        ).toBe(false);
    });
});
