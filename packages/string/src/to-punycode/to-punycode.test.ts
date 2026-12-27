import { describe, expect, it } from "vitest";
import { toPunycode } from "./to-punycode.js";

describe("toPunycode", () => {
    it("encodes international labels and keeps ASCII labels", () => {
        expect(toPunycode("hi")).toBe("hi");
        expect(toPunycode("münchen")).toBe("xn--mnchen-3ya");
        expect(toPunycode("bücher.example")).toBe("xn--bcher-kva.example");
        expect(toPunycode("3")).toBe("3");
        expect(toPunycode("Example.COM")).toBe("example.com");
        expect(toPunycode("xn--mnchen-3ya")).toBe("xn--mnchen-3ya");
        expect(toPunycode("e\u0301")).toBe("xn--9ca");
        expect(toPunycode("مرحبا")).toBe("xn--mgbbop3h");
        expect(toPunycode("你好")).toBe("xn--6qq79v");
        expect(toPunycode("mu\u0308nchen")).toBe("xn--mnchen-3ya");
        expect(toPunycode("ｅｘａｍｐｌｅ")).toBe("example");
        expect(toPunycode("ß")).toBe("xn--zca");
    });

    it("maps a name the way browsers do", () => {
        expect(toPunycode("i❤️.ws")).toBe("xn--i-7iq.ws");
        expect(toPunycode("❤️.com")).toBe("xn--qei.com");
        expect(toPunycode("1️⃣.com")).toBe("xn--1-2sn.com");
        for (const invisible of [
            "\u00AD",
            "\u034F",
            "\u115F",
            "\u17B4",
            "\u180B",
            "\u180E",
            "\u200B",
            "\u2063",
            "\u3164",
            "\uFE0F",
            "\uFFA0",
            "\u{E0100}",
        ]) {
            expect(toPunycode(`a${invisible}b.com`)).toBe("ab.com");
        }
    });

    // The expected names are what `domainToASCII` of Node gives.
    it.each([
        ["ᏣᎳᎩ.com", "xn--f9dt7l.com"],
        ["ꮳꮃꭹ.com", "xn--f9dt7l.com"],
        ["ᾳ.gr", "xn--mxaq.gr"],
        ["\u{345}.gr", "xn--uxa.gr"],
        ["ϲ.gr", "xn--4xa.gr"],
        ["a\u{1D6D3}.gr", "xn--a-0mb.gr"],
        ["\u{1C80}.ru", "xn--b1a.ru"],
        ["ẞ.de", "xn--zca.de"],
        ["ß.de", "xn--zca.de"],
        ["ς.gr", "xn--3xa.gr"],
        ["ı.com", "xn--cfa.com"],
        ["İ.com", "xn--i-9bb.com"],
    ])("folds the case of %s", (name, ascii) => {
        expect(toPunycode(name)).toBe(ascii);
    });

    it("returns undefined for a zero-width joiner or non-joiner", () => {
        expect(toPunycode("می\u200Cخواهم.ir")).toBeUndefined();
        expect(toPunycode("क्\u200Dष.com")).toBeUndefined();
    });

    it("reads the names DNS and certificates use", () => {
        expect(toPunycode("_dmarc.example.com")).toBe("_dmarc.example.com");
        expect(toPunycode("_sip._tcp.bücher.de")).toBe(
            "_sip._tcp.xn--bcher-kva.de",
        );
        expect(toPunycode("*.bücher.de")).toBe("*.xn--bcher-kva.de");
        expect(toPunycode("Example.com.")).toBe("example.com.");
        expect(toPunycode("例え。テスト")).toBe("xn--r8jz45g.xn--zckzah");
        expect(toPunycode("a｡b。")).toBe("a.b.");
    });

    it("returns undefined for a misplaced underscore, star or dot", () => {
        for (const name of [
            "*",
            "*.",
            "a.*.com",
            "*a.com",
            "a_b.com",
            "_",
            "__a.com",
            "_-a.com",
            "_bücher.de",
            `_${"a".repeat(63)}.com`,
            ".",
            "a..",
            ".a",
        ]) {
            expect(toPunycode(name)).toBeUndefined();
        }
    });

    it("returns undefined for text that is not a domain or label", () => {
        expect(toPunycode("")).toBeUndefined();
        expect(toPunycode("👨‍👩‍👧")).toBeUndefined();
        expect(toPunycode("a..b")).toBeUndefined();
        expect(toPunycode("not a domain")).toBeUndefined();
        expect(toPunycode("xn--z")).toBeUndefined();
        expect(toPunycode("\uD800")).toBeUndefined();
        expect(toPunycode("-a")).toBeUndefined();
        expect(toPunycode("a-")).toBeUndefined();
        expect(toPunycode("\u0301a")).toBeUndefined();
        expect(
            toPunycode(`a${"\u0301\u0316".repeat(100_000)}`),
        ).toBeUndefined();
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(toPunycode("a".repeat(100_000))).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("refuses the mark of wrongly decoded text", () => {
        expect(toPunycode("a\uFFFDb.com")).toBeUndefined();
        expect(toPunycode("\uFFFC.com")).toBeUndefined();
    });
});
