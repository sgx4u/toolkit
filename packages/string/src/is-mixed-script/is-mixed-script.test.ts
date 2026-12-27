import { describe, expect, it } from "vitest";
import { isMixedScript } from "./is-mixed-script.js";

describe("isMixedScript", () => {
    it.each([
        "hello",
        "",
        "123",
        "東京あ",
        "Tokyo 東京",
        "helloあア",
        "hello한글",
        "helloㄅ",
        "東京한글",
        "コーヒー",
        "\u078B\u07A8\u0661",
        "\u{11083}\u0966",
        "\u{11107}\u09E7",
        "\u0661\u0662",
        "\u30FC\u30FC",
        "a\u0301, b.",
    ])("allows %j", (text) => {
        expect(isMixedScript(text)).toBe(false);
    });

    it.each([
        "p\u0430ypal",
        "helloΩ",
        "αб",
        "あ한",
        "ㄅあ",
        "helloעברית",
        "абв\u30FC",
        "abc\u0640",
    ])("reports %j", (text) => {
        expect(isMixedScript(text)).toBe(true);
    });
});
