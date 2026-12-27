import { describe, expect, it } from "vitest";
import { parsePan } from "./parse-pan.js";

describe("parsePan", () => {
    it.each([
        ["P", "individual"],
        ["C", "company"],
        ["H", "Hindu undivided family"],
        ["F", "firm"],
        ["A", "association of persons"],
        ["T", "trust"],
        ["B", "body of individuals"],
        ["L", "local authority"],
        ["J", "artificial juridical person"],
        ["G", "government"],
    ])("reads holder %s as %s", (letter, holderType) => {
        const pan = `ABC${letter}D1234F`;
        expect(parsePan(pan)).toEqual({ pan, holderType });
    });

    it("ignores case, spaces and hyphens", () => {
        expect(parsePan(" abcpd1234f ")?.pan).toBe("ABCPD1234F");
        expect(parsePan("\tabcpd1234f\r\n")?.pan).toBe("ABCPD1234F");
        expect(parsePan("ABCPD 1234-F")?.pan).toBe("ABCPD1234F");
    });

    it.each([
        "",
        "ABCDD1234F",
        "ABCPD0000F",
        "ABCPD12345",
        "ABCPD1234FX",
        "ABCKD1234F",
        "ABCPD.1234F",
        "27ABCPD1234F1ZC",
    ])("rejects %j", (text) => {
        expect(parsePan(text)).toBeUndefined();
    });
});
