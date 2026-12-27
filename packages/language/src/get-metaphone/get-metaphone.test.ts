import { describe, expect, it } from "vitest";
import { getMetaphone } from "./get-metaphone.js";

describe("getMetaphone", () => {
    it("encodes Smith, Robert, and Rupert", () => {
        expect(getMetaphone("Smith")).toBe("SM0");
        expect(getMetaphone("Robert")).toBe("RBRT");
        expect(getMetaphone("Rupert")).toBe("RPRT");
        expect(getMetaphone("")).toBeUndefined();
        expect(getMetaphone("Knight")).toBe("NT");
    });

    it("handles empty text, emoji, combining marks and other scripts", () => {
        expect(getMetaphone("👨‍👩‍👧")).toBeUndefined();
        expect(getMetaphone("e\u0301")).toBe("E");
        expect(getMetaphone("مرحبا")).toBeUndefined();
        expect(getMetaphone("你好")).toBeUndefined();
        expect(getMetaphone("a\r\nb")).toBe("AB");
        expect(getMetaphone("\uD800A")).toBe("A");
        expect(getMetaphone("y")).toBeUndefined();
        expect(getMetaphone("123")).toBeUndefined();
    });

    it.each([
        { text: "Gem", expected: "JM" },
        { text: "Ah", expected: "A" },
        { text: "Asia", expected: "AX" },
        { text: "Cia", expected: "X" },
        { text: "Wa", expected: "W" },
        { text: "Awe", expected: "AW" },
        { text: "Thumb", expected: "0M" },
        { text: "This", expected: "0S" },
        { text: "Gnome", expected: "NM" },
        { text: "Pneumonia", expected: "NMN" },
        { text: "Write", expected: "RT" },
        { text: "Whisper", expected: "WSPR" },
        { text: "Why", expected: "W" },
        { text: "Xavier", expected: "SFR" },
        { text: "Xylophone", expected: "SLFN" },
        { text: "Zebra", expected: "SBR" },
        { text: "Queen", expected: "KN" },
        { text: "Cheese", expected: "XS" },
        { text: "Celt", expected: "SLT" },
        { text: "Dodge", expected: "TJ" },
        { text: "Joke", expected: "JK" },
        { text: "Lamp", expected: "LMP" },
        { text: "Lamb", expected: "LM" },
        { text: "Comb", expected: "KM" },
        { text: "Back", expected: "BK" },
        { text: "Ratio", expected: "RX" },
        { text: "Match", expected: "MX" },
        { text: "Phone", expected: "FN" },
        { text: "Photo", expected: "FT" },
        { text: "Ship", expected: "XP" },
        { text: "Shell", expected: "XL" },
        { text: "Chat", expected: "XT" },
        { text: "Yellow", expected: "YL" },
        { text: "Spatial", expected: "SPXL" },
        { text: "Sign", expected: "SN" },
        { text: "School", expected: "SKL" },
        { text: "Edge", expected: "EJ" },
        { text: "Taxi", expected: "TKS" },
        { text: "Gym", expected: "JM" },
        { text: "Gin", expected: "JN" },
        { text: "Gate", expected: "KT" },
        { text: "Hello", expected: "HL" },
        { text: "ahead", expected: "AHT" },
        { text: "Ghost", expected: "KST" },
        { text: "high", expected: "HK" },
        { text: "signed", expected: "SNT" },
        { text: "resigned", expected: "RSNT" },
        { text: "egg", expected: "EK" },
        { text: "bigger", expected: "BKR" },
        { text: "aggressive", expected: "AKRSF" },
        { text: "gigged", expected: "JKT" },
        { text: "agned", expected: "ANT" },
        { text: "gnedx", expected: "NTKS" },
    ])("encodes $text as $expected", ({ text, expected }) => {
        expect(getMetaphone(text)).toBe(expected);
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = `${"b".repeat(50_000)}${"!".repeat(50_000)}`;
        const started = Date.now();
        expect(getMetaphone(text)).toBe("B");
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("drops the C of SCI, SCE and SCY", () => {
        expect(getMetaphone("science")).toBe("SNS");
        expect(getMetaphone("scene")).toBe("SN");
        expect(getMetaphone("scythe")).toBe("S0");
        expect(getMetaphone("fascia")).toBe("FSX");
    });
});
