import { describe, expect, it } from "vitest";
import { getLocaleFallbacks } from "../index.js";

describe("getLocaleFallbacks", () => {
    it.each([
        ["en", ["en"]],
        ["EN-us", ["en-US", "en"]],
        ["en-GB", ["en-GB", "en-001", "en"]],
        ["en-DE", ["en-DE", "en-150", "en-001", "en"]],
        ["es-MX", ["es-MX", "es-419", "es"]],
        ["es-ES", ["es-ES", "es"]],
        ["es-Latn-MX", ["es-Latn-MX", "es-MX", "es-419", "es-Latn", "es"]],
        ["pt-AO", ["pt-AO", "pt-PT", "pt"]],
        ["pt-BR", ["pt-BR", "pt"]],
        ["zh-TW", ["zh-TW", "zh-Hant-TW", "zh-Hant"]],
        ["zh-Hant-TW", ["zh-Hant-TW", "zh-TW", "zh-Hant"]],
        ["zh-CN", ["zh-CN", "zh-Hans-CN", "zh-Hans", "zh"]],
        ["zh-MO", ["zh-MO", "zh-Hant-MO", "zh-Hant-HK", "zh-Hant"]],
        ["zh-Hant", ["zh-Hant"]],
        ["sr-ME", ["sr-ME", "sr-Latn-ME", "sr-Latn"]],
        ["sr-RS", ["sr-RS", "sr-Cyrl-RS", "sr-Cyrl", "sr"]],
        ["sr-Latn", ["sr-Latn"]],
        ["nb-NO", ["nb-NO", "nb", "no"]],
        ["hi-Latn", ["hi-Latn", "en-IN", "en-001", "en"]],
        ["ca-ES-valencia", ["ca-ES-valencia", "ca-ES", "ca"]],
        ["de-DE-u-co-phonebk-x-mine", ["de-DE", "de"]],
    ])("lists the fallbacks of %s", (locale, expected) => {
        expect(getLocaleFallbacks(locale)).toEqual(expected);
    });

    it.each(["", "en_US", "x", "not a tag"])("throws for %j", (locale) => {
        expect(() => getLocaleFallbacks(locale)).toThrow(
            /^getLocaleFallbacks: locale must be a BCP 47 language tag/,
        );
        expect(() => getLocaleFallbacks(locale)).toThrow(RangeError);
    });
});
