import { describe, expect, it } from "vitest";
import { fromPunycode } from "./from-punycode.js";

describe("fromPunycode", () => {
    it("decodes punycode labels", () => {
        expect(fromPunycode("hi")).toBe("hi");
        expect(fromPunycode("xn--mnchen-3ya")).toBe("münchen");
        expect(fromPunycode("xn--bcher-kva.example")).toBe("bücher.example");
        expect(fromPunycode("xn--bcher-kva.de")).toBe("bücher.de");
        expect(fromPunycode("XN--BCHER-KVA.DE")).toBe("bücher.de");
        expect(fromPunycode("e\u0301")).toBe("é");
        expect(fromPunycode("xn--e28h")).toBe("😀");
        expect(fromPunycode("example.com")).toBe("example.com");
    });

    it("maps a name the way browsers do", () => {
        expect(fromPunycode("❤️.com")).toBe("❤.com");
        expect(fromPunycode("a\u034Fb.com")).toBe("ab.com");
        expect(fromPunycode("ꮳꮃꭹ.com")).toBe("ᏣᎳᎩ.com");
    });

    it("returns undefined for a label that no mapped name encodes to", () => {
        // These labels hold U+FE0F, which mapping drops.
        expect(fromPunycode("xn--qei9934e.com")).toBeUndefined();
        expect(fromPunycode("xn--i-7iqv272g.ws")).toBeUndefined();
    });

    it("returns undefined for a zero-width joiner or non-joiner", () => {
        expect(fromPunycode("می\u200Cخواهم.ir")).toBeUndefined();
        expect(fromPunycode("क्\u200Dष.com")).toBeUndefined();
    });

    it("reads the names DNS and certificates use", () => {
        expect(fromPunycode("_dmarc.example.com")).toBe("_dmarc.example.com");
        expect(fromPunycode("*.xn--bcher-kva.de")).toBe("*.bücher.de");
        expect(fromPunycode("xn--bcher-kva.de.")).toBe("bücher.de.");
        expect(fromPunycode("xn--bcher-kva。de")).toBe("bücher.de");
    });

    it("returns undefined for text that is not a domain or label", () => {
        expect(fromPunycode("")).toBeUndefined();
        expect(fromPunycode("👨‍👩‍👧")).toBeUndefined();
        expect(fromPunycode("xn--")).toBeUndefined();
        expect(fromPunycode("xn--z")).toBeUndefined();
        expect(fromPunycode("a..b")).toBeUndefined();
        expect(fromPunycode("xn--abc-")).toBeUndefined();
        expect(fromPunycode("xn--99999a")).toBeUndefined();
        expect(fromPunycode("xn--bcher-kva")).toBe("bücher");
        expect(fromPunycode("\uD800")).toBeUndefined();
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(fromPunycode(`xn--${"a".repeat(100_000)}`)).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it.each([
        ["xn--r8jz45g.xn--zckzah", "例え.テスト"],
        ["xn--e1afmkfd.xn--p1ai", "пример.рф"],
        ["xn--fiqs8s", "中国"],
        ["xn--fsqu00a.xn--0zwm56d", "例子.测试"],
    ])(
        "reads %j, which has several characters outside ASCII",
        (ascii, name) => {
            expect(fromPunycode(ascii)).toBe(name);
        },
    );
});
