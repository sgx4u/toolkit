import { describe, expect, it } from "vitest";
import { stripAnsi } from "../strip-ansi/strip-ansi.js";
import { splitByAnsiStyles } from "./split-by-ansi-styles.js";

const plain = {
    isBold: false,
    isDim: false,
    isItalic: false,
    isUnderlined: false,
    isInverse: false,
    isStruckThrough: false,
};

/** An SGR sequence with the given parameters. */
function sgr(parameters: string): string {
    return `\u001B[${parameters}m`;
}

describe("splitByAnsiStyles", () => {
    it("splits colored text", () => {
        expect(splitByAnsiStyles(`${sgr("31")}fail${sgr("0")} ok`)).toEqual([
            { text: "fail", foreground: "red", ...plain },
            { text: " ok", ...plain },
        ]);
    });

    it("gives no part for empty text or sequences alone", () => {
        expect(splitByAnsiStyles("")).toEqual([]);
        expect(splitByAnsiStyles(`${sgr("1")}${sgr("0")}`)).toEqual([]);
    });

    it("carries a style across lines and resets parts of it", () => {
        const parts = splitByAnsiStyles(
            `${sgr("1;2;33;44")}a\nb${sgr("22")}c${sgr("39")}d${sgr("49")}e`,
        );
        expect(parts).toEqual([
            {
                ...plain,
                text: "a\nb",
                isBold: true,
                isDim: true,
                foreground: "yellow",
                background: "blue",
            },
            { ...plain, text: "c", foreground: "yellow", background: "blue" },
            { ...plain, text: "d", background: "blue" },
            { ...plain, text: "e" },
        ]);
    });

    it.each([
        ["1", "isBold", "22"],
        ["2", "isDim", "22"],
        ["3", "isItalic", "23"],
        ["4", "isUnderlined", "24"],
        ["4:3", "isUnderlined", "4:0"],
        ["21", "isUnderlined", "24"],
        ["7", "isInverse", "27"],
        ["9", "isStruckThrough", "29"],
    ])("turns %s on and off", (on, flag, off) => {
        const parts = splitByAnsiStyles(`${sgr(on)}a${sgr(off)}b`);
        expect(parts).toEqual([
            { ...plain, text: "a", [flag]: true },
            { ...plain, text: "b" },
        ]);
    });

    it.each([
        ["30", "black"],
        ["37", "white"],
        ["90", "brightBlack"],
        ["97", "brightWhite"],
        ["38;5;1", "red"],
        ["38;5;15", "brightWhite"],
        ["38;5;16", "#000000"],
        ["38;5;208", "#ff8700"],
        ["38;5;231", "#ffffff"],
        ["38;5;232", "#080808"],
        ["38;5;255", "#eeeeee"],
        ["38;2;1;2;255", "#0102ff"],
        ["38:2::1:2:255", "#0102ff"],
        ["38:2:1:2:255", "#0102ff"],
        ["38:5:208", "#ff8700"],
    ])("reads the foreground %s", (parameters, color) => {
        expect(splitByAnsiStyles(`${sgr(parameters)}a`)[0]?.foreground).toBe(
            color,
        );
    });

    it.each([
        ["40", "black"],
        ["107", "brightWhite"],
        ["48;5;9", "brightRed"],
        ["48:2::0:0:0", "#000000"],
    ])("reads the background %s", (parameters, color) => {
        expect(splitByAnsiStyles(`${sgr(parameters)}a`)[0]?.background).toBe(
            color,
        );
    });

    it("reads the codes after an extended color", () => {
        expect(splitByAnsiStyles(`${sgr("38;5;2;1")}a`)).toEqual([
            { ...plain, text: "a", foreground: "green", isBold: true },
        ]);
    });

    it.each([
        "58;5;1",
        "58:2::1:1:1",
        "38;5",
        "38;2;1;1",
        "38;7;1",
        "38:9",
        "38;5;999",
        "38;2;300;0;0",
        "53",
        "?1",
        ">4;2",
    ])("ignores %s", (parameters) => {
        expect(splitByAnsiStyles(`${sgr(parameters)}a`)).toEqual([
            { ...plain, text: "a" },
        ]);
    });

    it("reads an empty parameter list as a reset", () => {
        expect(splitByAnsiStyles(`${sgr("1")}a${sgr("")}b`)[1]).toEqual({
            ...plain,
            text: "b",
        });
    });

    it("gives the address of an OSC 8 link, also through a reset", () => {
        const text = `\u001B]8;;https://a.com/x;y\u0007go${sgr("0")}on\u001B]8;;\u001B\\ done`;
        expect(splitByAnsiStyles(text)).toEqual([
            { ...plain, text: "goon", url: "https://a.com/x;y" },
            { ...plain, text: " done" },
        ]);
    });

    it("drops an escape character that starts no sequence", () => {
        expect(splitByAnsiStyles("\u001B")).toEqual([]);
    });

    it("drops cursor movement and keeps one part", () => {
        expect(splitByAnsiStyles("a\u001B[2Kb\r\u001B[1Ac")).toEqual([
            { ...plain, text: "ab\rc" },
        ]);
    });

    it.each([
        "a\u001Bb",
        "a\u001B[31",
        "\u001B]8;;x",
        "a\u001B",
        `${sgr("31")}r\u001B(Bs\u001B]0;title\u0007t`,
    ])("joins to the text without sequences for %j", (text) => {
        const joined = splitByAnsiStyles(text)
            .map((part) => part.text)
            .join("");
        expect(joined).toBe(stripAnsi(text));
    });

    it("reads the code after a 24-bit color and the last basic background", () => {
        expect(splitByAnsiStyles(`${sgr("38;2;1;2;3;1;47")}a`)).toEqual([
            {
                ...plain,
                text: "a",
                foreground: "#010203",
                background: "white",
                isBold: true,
            },
        ]);
    });

    it("reads the first number of each color range and none past 255", () => {
        expect(splitByAnsiStyles(`${sgr("100;38;5;0")}a`)).toEqual([
            {
                ...plain,
                text: "a",
                foreground: "black",
                background: "brightBlack",
            },
        ]);
        expect(splitByAnsiStyles(`${sgr("38;5;256")}a`)).toEqual([
            { ...plain, text: "a" },
        ]);
    });
});
