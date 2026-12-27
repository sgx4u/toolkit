import { describe, expect, it } from "vitest";
import { negotiateLanguage } from "./negotiate-language.js";

describe("negotiateLanguage", () => {
    it("reads q with spaces around =", () => {
        expect(
            negotiateLanguage({
                header: "fr; q = 1, en;q=0.5",
                supported: ["en", "fr"],
            }),
        ).toBe("fr");
    });

    it("does not cut a q=0 range back to a shorter tag", () => {
        expect(
            negotiateLanguage({ header: "en-US;q=0, en", supported: ["en"] }),
        ).toBe("en");
        expect(
            negotiateLanguage({
                header: "en;q=0, *",
                supported: ["en-US", "fr"],
            }),
        ).toBe("fr");
    });

    it("reads the qualities 0. and 1.", () => {
        expect(
            negotiateLanguage({
                header: "fr;q=1., en;q=0.5",
                supported: ["en", "fr"],
            }),
        ).toBe("fr");
        expect(
            negotiateLanguage({
                header: "en;q=0., *",
                supported: ["en", "fr"],
            }),
        ).toBe("fr");
    });

    it.each<[string, string[], string | undefined]>([
        ["en-GB", ["fr", "en-US"], "en-US"],
        ["pt-BR", ["pt-PT"], "pt-PT"],
        ["en-GB", ["en-US", "en"], "en"],
        ["en-GB", ["en-AU", "en-GB"], "en-GB"],
        ["en-GB,en-US;q=0.9", ["en-AU", "en-US"], "en-US"],
        ["en-GB,fr;q=0.9", ["fr", "en-US"], "en-US"],
        ["en-GB,*;q=0.9", ["fr", "en-US"], "en-US"],
        ["en-GB,en;q=0.9", ["en-US"], "en-US"],
        ["en-US;q=0, en-GB", ["en-US"], undefined],
        ["zh-TW", ["zh-Hans", "zh-Hant"], "zh-Hant"],
        ["zh-CN", ["zh-Hant", "zh-Hans"], "zh-Hans"],
        ["zh-TW", ["zh", "zh-Hant"], "zh-Hant"],
        ["zh-HK", ["zh-TW", "zh-Hant-HK"], "zh-Hant-HK"],
        ["zh-CN", ["zh-TW"], undefined],
        ["zh-TW", ["zh", "en"], "zh"],
        ["zh-Hant", ["zh-Hans"], undefined],
        ["de-CH", ["en_US", "de-DE"], "de-DE"],
        ["de-CH", ["en_US"], undefined],
    ])("reads %s with %o", (header, supported, expected) => {
        expect(negotiateLanguage({ header, supported })).toBe(expected);
    });

    it("matches exactly, then by prefix, then by cutting the range", () => {
        expect(
            negotiateLanguage({
                header: "en-US",
                supported: ["en-US", "en"],
            }),
        ).toBe("en-US");
        expect(
            negotiateLanguage({ header: "en", supported: ["en-US", "fr"] }),
        ).toBe("en-US");
        expect(
            negotiateLanguage({ header: "en-GB", supported: ["en", "en-US"] }),
        ).toBe("en");
        expect(negotiateLanguage({ header: "en", supported: ["EN-US"] })).toBe(
            "EN-US",
        );
    });

    it("uses quality, * and q=0 exclusions", () => {
        expect(
            negotiateLanguage({
                header: "fr, en;q=0.8",
                supported: ["en", "de"],
            }),
        ).toBe("en");
        expect(
            negotiateLanguage({ header: "*", supported: ["en", "fr"] }),
        ).toBe("en");
        expect(
            negotiateLanguage({
                header: "de;q=0, *",
                supported: ["de", "en"],
            }),
        ).toBe("en");
        expect(
            negotiateLanguage({ header: "de", supported: ["en"] }),
        ).toBeUndefined();
        expect(
            negotiateLanguage({ header: "en", supported: [] }),
        ).toBeUndefined();
        expect(
            negotiateLanguage({
                header: "zh-Hans-CN",
                supported: ["zh-Hans", "en"],
            }),
        ).toBe("zh-Hans");
        expect(
            negotiateLanguage({
                header: "*;q=0",
                supported: ["en"],
            }),
        ).toBeUndefined();
        expect(
            negotiateLanguage({
                header: "en-US,en;q=0",
                supported: ["en"],
            }),
        ).toBeUndefined();
        expect(
            negotiateLanguage({
                header: "en, en-US;q=0",
                supported: ["en-US"],
            }),
        ).toBeUndefined();
    });

    it("takes a later range of a sibling's language past another language", () => {
        const header = "en-GB, fr;q=0.9, en-US;q=0.8";
        const supported = ["en-AU", "en-US", "fr"];
        expect(negotiateLanguage({ header, supported })).toBe("en-US");
        expect(
            negotiateLanguage({
                header: "en-GB, *;q=0.9, fr;q=0.8",
                supported: ["fr", "en-US"],
            }),
        ).toBe("en-US");
    });

    it.each([null, undefined])(
        "gives undefined for a header of %o",
        (header) => {
            expect(
                negotiateLanguage({ header, supported: ["en"] }),
            ).toBeUndefined();
        },
    );

    it.each([
        ["en, *;q=0", ["en", "fr"], "en"],
        ["fr-CH, fr;q=0.9, *;q=0", ["de", "fr"], "fr"],
        ["en-US, *;q=0", ["en-US"], "en-US"],
        ["en-US, *;q=0", ["en-GB", "de"], undefined],
        ["*;q=0", ["en"], undefined],
    ])("reads %s as only the languages it names", (header, supported, tag) => {
        expect(negotiateLanguage({ header, supported })).toBe(tag);
    });
});
