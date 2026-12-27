import { afterEach, describe, expect, it, vi } from "vitest";
import { decodeText } from "./decode-text.js";

/** The bytes of `values`. */
function bytesOf(...values: number[]): Uint8Array {
    return new Uint8Array(values);
}

describe("decodeText", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("reads UTF-8 with and without a byte order mark", () => {
        expect(decodeText({ bytes: bytesOf(0xc3, 0xa9) })).toBe("é");
        expect(
            decodeText({ bytes: bytesOf(0xef, 0xbb, 0xbf, 0xc3, 0xa9) }),
        ).toBe("é");
        expect(decodeText({ bytes: new Uint8Array() })).toBe("");
        expect(decodeText({ bytes: new Uint8Array([65]).buffer })).toBe("A");
    });

    it("reads UTF-16 by its byte order mark", () => {
        expect(decodeText({ bytes: bytesOf(0xff, 0xfe, 0xe9, 0) })).toBe("é");
        expect(decodeText({ bytes: bytesOf(0xfe, 0xff, 0, 0xe9) })).toBe("é");
    });

    it("reads other bytes as windows-1252", () => {
        expect(
            decodeText({ bytes: bytesOf(0x80, 0x93, 0xe9, 0x94, 0x9f) }),
        ).toBe("€“é”Ÿ");
    });

    it("reads windows-1252 where the runtime reads ISO-8859-1", () => {
        class Latin1Decoder {
            encoding = "windows-1252";
            decode(bytes: Uint8Array): string {
                return String.fromCharCode(...bytes);
            }
        }
        const Native = TextDecoder;
        vi.stubGlobal(
            "TextDecoder",
            function (label: string, options?: { fatal?: boolean }) {
                return label === "windows-1252"
                    ? new Latin1Decoder()
                    : new Native(label, options);
            },
        );
        const bytes = Uint8Array.from({ length: 32 }, (_, i) => 0x80 + i);
        expect(decodeText({ bytes })).toBe(
            new Native("windows-1252").decode(bytes),
        );
    });

    it("reads other bytes with the given encoding", () => {
        expect(
            decodeText({
                bytes: bytesOf(0x82, 0xa0),
                fallbackEncoding: "shift_jis",
            }),
        ).toBe("あ");
        expect(
            decodeText({ bytes: bytesOf(0xe9), fallbackEncoding: "utf-8" }),
        ).toBe("\uFFFD");
    });

    it("needs a known encoding only when the bytes are not UTF-8", () => {
        const fallbackEncoding = "no-such-encoding";
        expect(decodeText({ bytes: bytesOf(65), fallbackEncoding })).toBe("A");
        expect(
            decodeText({ bytes: bytesOf(0xe9), fallbackEncoding }),
        ).toBeUndefined();
    });

    it.each([
        ["ïb", [0xef, 0x62]],
        ["ï»b", [0xef, 0xbb, 0x62]],
        ["ÿb", [0xff, 0x62]],
        ["þb", [0xfe, 0x62]],
    ])("does not take the start of %j for a byte order mark", (text, codes) => {
        expect(decodeText({ bytes: bytesOf(...codes) })).toBe(text);
    });

    it.each([
        [[0xff, 0x41], "ÿA"],
        [[0xfe, 0x41], "þA"],
        [[0xef, 0xbb, 0x41], "ï»A"],
        [[0xef, 0x41, 0xbf], "ïA¿"],
    ])(
        "does not take a part of a byte order mark in %j for one",
        (bytes, text) => {
            expect(decodeText({ bytes: new Uint8Array(bytes) })).toBe(text);
        },
    );
});
