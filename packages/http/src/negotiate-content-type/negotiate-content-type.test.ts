import { describe, expect, it } from "vitest";
import { negotiateContentType } from "./negotiate-content-type.js";

const supported = Object.freeze(["application/json", "text/html"]);

describe("negotiateContentType", () => {
    it.each<[string | null | undefined, string | undefined]>([
        [undefined, "application/json"],
        [null, "application/json"],
        [" ", "application/json"],
        ["*/*", "application/json"],
        ["text/html,application/xhtml+xml,*/*;q=0.8", "text/html"],
        ["text/html, application/json", "text/html"],
        ["text/*, application/json;q=0.5", "text/html"],
        ["application/json;q=0, */*", "text/html"],
        ["text/*, */*", "text/html"],
        ["*/*, text/html", "text/html"],
        ["text/html;q=0.5, application/json", "application/json"],
        ["text/html;q=0.5, application/json;q=0.4", "text/html"],
        ["image/png", undefined],
        ["garbage", undefined],
    ])("picks for %o", (header, expected) => {
        expect(negotiateContentType({ header, supported })).toBe(expected);
    });

    it("matches parameters and returns the text as written", () => {
        expect(
            negotiateContentType({
                header: "text/html;level=1, text/html;q=0.2",
                supported: ["text/HTML; level=2", "text/html; level=1"],
            }),
        ).toBe("text/html; level=1");
    });

    it.each(["text/html;constructor=1", "*/*;__proto__=1"])(
        "does not match a parameter the offer does not have in %o",
        (header) => {
            expect(
                negotiateContentType({ header, supported: ["text/html"] }),
            ).toBeUndefined();
            expect(
                negotiateContentType({
                    header: `${header}, application/json;q=0.5`,
                    supported,
                }),
            ).toBe("application/json");
        },
    );

    it("skips a supported text that is no type", () => {
        expect(
            negotiateContentType({ header: "*/*", supported: ["json"] }),
        ).toBeUndefined();
        expect(
            negotiateContentType({ header: undefined, supported: [] }),
        ).toBeUndefined();
    });

    it("does not pick a type that q=0 refuses", () => {
        expect(
            negotiateContentType({
                header: "application/json;q=0",
                supported: ["application/json"],
            }),
        ).toBeUndefined();
    });
});
