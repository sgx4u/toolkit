import { afterEach, describe, expect, it } from "vitest";
import { escapeRegExp } from "./escape-reg-exp.js";

describe("escapeRegExp", () => {
    it("escapes text as a regular-expression literal", () => {
        expect(escapeRegExp("")).toBe("");
        expect(escapeRegExp("foo.bar")).toBe("\\x66oo\\.bar");
        expect(escapeRegExp("a+b")).toBe("\\x61\\+b");
        expect(escapeRegExp("e\u0301")).toBe("\\x65\u0301");
        expect(escapeRegExp("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(escapeRegExp("\uD800")).toBe("\\ud800");
        expect(escapeRegExp("a\r\nb")).toBe("\\x61\\r\\nb");
    });

    it("matches the native method when it exists", () => {
        const nativeEscape = (RegExp as { escape?: (text: string) => string })
            .escape;
        if (typeof nativeEscape !== "function") return;

        for (let codePoint = 0; codePoint < 128; codePoint += 1) {
            const character = String.fromCodePoint(codePoint);
            expect(escapeRegExp(character)).toBe(nativeEscape(character));
        }
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(escapeRegExp(".".repeat(100_000)).includes("\\.")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

describe("escapeRegExp with a replaced native method", () => {
    const holder = RegExp as unknown as { escape?: unknown };
    const original = Object.getOwnPropertyDescriptor(RegExp, "escape");

    afterEach(() => {
        if (original === undefined) {
            delete holder.escape;
        } else {
            Object.defineProperty(RegExp, "escape", original);
        }
    });

    it("returns what the native function returns", () => {
        Object.defineProperty(RegExp, "escape", {
            value: () => "native-result",
            configurable: true,
            writable: true,
        });
        expect(escapeRegExp("a")).toBe("native-result");
    });

    it("escapes the ES2025 set when the native function is missing", () => {
        Object.defineProperty(RegExp, "escape", {
            value: undefined,
            configurable: true,
            writable: true,
        });
        expect(escapeRegExp("")).toBe("");
        expect(escapeRegExp("a")).toBe("\\x61");
        expect(escapeRegExp("1")).toBe("\\x31");
        expect(escapeRegExp(" ")).toBe("\\x20");
        expect(escapeRegExp("$")).toBe("\\$");
        expect(escapeRegExp("/")).toBe("\\/");
        expect(escapeRegExp("\n")).toBe("\\n");
        expect(escapeRegExp("\t")).toBe("\\t");
        expect(escapeRegExp("-")).toBe("\\x2d");
        expect(escapeRegExp("é")).toBe("é");
        expect(escapeRegExp("\uD800")).toBe("\\ud800");
        expect(escapeRegExp("\uFEFF")).toBe("\\ufeff");
        expect(escapeRegExp("\u2028")).toBe("\\u2028");
        expect(escapeRegExp("\u2029")).toBe("\\u2029");
        expect(escapeRegExp("\u00A0")).toBe("\\xa0");
        expect(escapeRegExp("_")).toBe("_");
        expect(escapeRegExp("\b")).toBe("\b");
        expect(escapeRegExp("hello world")).toBe("\\x68ello\\x20world");
        expect(escapeRegExp("😀")).toBe("😀");
    });

    it("matches the native method without calling it", () => {
        const nativeEscape = holder.escape as
            ((text: string) => string) | undefined;
        if (nativeEscape === undefined) return;

        const texts = Array.from({ length: 0x10000 }, (_, code) =>
            String.fromCharCode(code),
        ).flatMap((character) => [character, `_${character}`]);
        const expected = texts.map((text) => nativeEscape(text));
        Object.defineProperty(RegExp, "escape", {
            value: undefined,
            configurable: true,
            writable: true,
        });
        expect(texts.map((text) => escapeRegExp(text))).toEqual(expected);
    });
});
