import { describe, expect, it } from "vitest";
import { convertProgrammingCase } from "./case-convert.util.js";

describe("convertProgrammingCase", () => {
    it("converts the bare form and the object form", () => {
        expect(convertProgrammingCase("foo bar", "camel")).toBe("fooBar");
        expect(
            convertProgrammingCase(
                { text: "foo bar", mergeAmbiguousCharacters: false },
                "snake",
            ),
        ).toBe("foo_bar");
        expect(
            convertProgrammingCase(
                {
                    text: "userID",
                    keepConsecutiveUppercase: true,
                    locale: "en_US",
                },
                "camel",
            ),
        ).toBe("userID");
    });
});
