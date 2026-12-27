import { afterEach, describe, expect, it, vi } from "vitest";
import type { KeyPressEventType } from "../types/shortcut.type.js";
import { matchesShortcut } from "./matches-shortcut.js";

/** A key event; `held` names the modifiers by their first letters. */
function press(key: string, code: string, held = ""): KeyPressEventType {
    return {
        key,
        code,
        ctrlKey: held.includes("c"),
        metaKey: held.includes("m"),
        altKey: held.includes("a"),
        shiftKey: held.includes("s"),
    };
}

const onWindows = { isApple: false };
const onMac = { isApple: true };

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("matchesShortcut", () => {
    it("reads mod as Command on a Mac and Control elsewhere", () => {
        const control = press("k", "KeyK", "c");
        const command = press("k", "KeyK", "m");
        const shortcut = "mod+k";

        expect(
            matchesShortcut({ event: control, shortcut, ...onWindows }),
        ).toBe(true);
        expect(
            matchesShortcut({ event: command, shortcut, ...onWindows }),
        ).toBe(false);
        expect(matchesShortcut({ event: command, shortcut, ...onMac })).toBe(
            true,
        );
        expect(matchesShortcut({ event: control, shortcut, ...onMac })).toBe(
            false,
        );
    });

    it.each([
        ["one more modifier", "ctrl+k", press("K", "KeyK", "cs"), false],
        ["one modifier less", "ctrl+shift+k", press("k", "KeyK", "c"), false],
        ["Caps Lock", "ctrl+k", press("K", "KeyK", "c"), true],
        ["another key", "ctrl+k", press("j", "KeyJ", "c"), false],
        ["a named key", "enter", press("Enter", "NumpadEnter"), true],
        ["Space", "ctrl+space", press(" ", "Space", "c"), true],
        ["an arrow", "alt+left", press("ArrowLeft", "ArrowLeft", "a"), true],
        ["a sign that needs Shift", "?", press("?", "Slash", "s"), true],
        ["a sign by its own key", "shift+/", press("?", "Slash", "s"), true],
        ["a sign without its Shift", "/", press("?", "Slash", "s"), false],
        [
            "a German _ at the place of the English /",
            "shift+/",
            press("_", "Slash", "s"),
            true,
        ],
        ["a plus", "ctrl++", press("+", "Equal", "cs"), true],
        [
            "a digit with Shift",
            "ctrl+shift+1",
            press("!", "Digit1", "cs"),
            true,
        ],
        ["a digit without Shift", "1", press("!", "Digit1", "s"), false],
        ["a French digit", "ctrl+1", press("&", "Digit1", "c"), true],
        ["a French digit alone", "1", press("&", "Digit1"), true],
        [
            "a French digit with its Shift",
            "1",
            press("1", "Digit1", "s"),
            false,
        ],
        ["a French A", "ctrl+a", press("a", "KeyQ", "c"), true],
        ["a French Q place", "ctrl+q", press("a", "KeyQ", "c"), false],
        ["a French comma", "ctrl+m", press(",", "KeyM", "c"), false],
        ["a German Z", "alt+z", press("z", "KeyY", "a"), true],
        ["a German Z place", "alt+y", press("z", "KeyY", "a"), false],
        ["a German minus place", "alt+/", press("-", "Slash", "a"), false],
        ["a German Ö", ";", press("ö", "Semicolon"), false],
        [
            "a German Ö with Shift",
            "shift+;",
            press("Ö", "Semicolon", "s"),
            false,
        ],
        ["an Arabic B", "ctrl+b", press("لا", "KeyB", "c"), true],
        ["a named key at its place", "f", press("Enter", "KeyF"), false],
        ["a Turkish İ", "ctrl+shift+i", press("İ", "Quote", "cs"), true],
        ["a German Ü", "ctrl+[", press("ü", "BracketLeft", "c"), false],
        ["a Turkish I", "ctrl+i", press("ı", "KeyI", "c"), false],
        ["a sign that waits for a letter", "'", press("Dead", "Quote"), true],
        ["a Russian K", "ctrl+k", press("л", "KeyK", "c"), true],
        [
            "a Russian letter as written",
            "ctrl+л",
            press("л", "KeyK", "c"),
            true,
        ],
        [
            "an event without a code",
            "k",
            { ...press("k", ""), code: undefined! },
            true,
        ],
    ])("on Windows, %s", (_name, shortcut, event, expected) => {
        expect(matchesShortcut({ event, shortcut, ...onWindows })).toBe(
            expected,
        );
    });

    it.each([
        ["alt+k", press("˚", "KeyK", "a")],
        ["alt+s", press("ß", "KeyS", "a")],
        ["alt+n", press("Dead", "KeyN", "a")],
        ["alt+shift+2", press("€", "Digit2", "as")],
        ["alt+space", press("\u00a0", "Space", "a")],
        ["mod+alt+/", press("÷", "Slash", "ma")],
    ])(
        "finds %s on a Mac, where Option writes another sign",
        (shortcut, event) => {
            expect(matchesShortcut({ event, shortcut, ...onMac })).toBe(true);
        },
    );

    it.each([
        ["a German [", "[", press("[", "Digit5", "a"), true],
        ["a German @", "@", press("@", "KeyL", "a"), true],
        ["a Spanish [", "[", press("[", "BracketLeft", "a"), true],
        [
            "a sign that needs Shift too",
            "\\",
            press("\\", "Digit7", "as"),
            true,
        ],
        ["the key itself", "alt+5", press("[", "Digit5", "a"), true],
        ["the key without its Option", "5", press("[", "Digit5", "a"), false],
        ["a letter", "ß", press("ß", "KeyS", "a"), false],
        ["a named key", "enter", press("Enter", "Enter", "a"), false],
        ["Space", "space", press("\u00a0", "Space", "a"), false],
        ["Command held too", "[", press("[", "Digit5", "ma"), false],
        ["Option beside Command", "mod+/", press("/", "Slash", "ma"), false],
        ["Option beside Control", "ctrl+/", press("/", "Slash", "ca"), false],
    ])("with Option on a Mac, %s", (_name, shortcut, event, expected) => {
        expect(matchesShortcut({ event, shortcut, ...onMac })).toBe(expected);
    });

    it("does not take a sign with Alt for the sign on Windows", () => {
        const event = press("/", "Slash", "a");

        expect(matchesShortcut({ event, shortcut: "/", ...onWindows })).toBe(
            false,
        );
    });

    it("does not take a character written with AltGr for Control and Alt", () => {
        const event = {
            ...press("@", "KeyQ", "ca"),
            getModifierState: (key: string) => key === "AltGraph",
        };

        expect(
            matchesShortcut({ event, shortcut: "ctrl+alt+q", ...onWindows }),
        ).toBe(false);
        expect(matchesShortcut({ event, shortcut: "@", ...onWindows })).toBe(
            true,
        );
        const brace = { ...event, key: "{", code: "Digit7" };
        expect(
            matchesShortcut({ event: brace, shortcut: "7", ...onWindows }),
        ).toBe(false);
        // Firefox on a Mac says AltGraph for Option.
        const option = {
            ...press("˚", "KeyK", "a"),
            getModifierState: () => true,
        };
        expect(
            matchesShortcut({ event: option, shortcut: "alt+k", ...onMac }),
        ).toBe(true);
    });

    it.each([
        [{ platform: "MacIntel" }, "m"],
        [{ platform: "iPhone" }, "m"],
        [{ platform: "iPad" }, "m"],
        [{ platform: "Win32" }, "c"],
        [{ platform: "" }, "c"],
    ])("finds the computer from %j", (navigator, held) => {
        vi.stubGlobal("document", {});
        vi.stubGlobal("navigator", navigator);

        expect(
            matchesShortcut({
                event: press("k", "KeyK", held),
                shortcut: "mod+k",
            }),
        ).toBe(true);
    });

    it("does not take the computer of a server for that of the reader", () => {
        vi.stubGlobal("navigator", { platform: "MacIntel" });

        expect(
            matchesShortcut({
                event: press("k", "KeyK", "c"),
                shortcut: "mod+k",
            }),
        ).toBe(true);
    });

    it("does not take an event without a key, as filling in a form sends", () => {
        const event = new Event("keydown") as unknown as KeyPressEventType;

        expect(matchesShortcut({ event, shortcut: "k" })).toBe(false);
    });

    it("counts an Enter that is part of writing a word", () => {
        const event = { ...press("Enter", "Enter"), isComposing: true };

        expect(matchesShortcut({ event, shortcut: "enter" })).toBe(true);
    });

    it.each(["", "mod+entr", "g i"])("refuses %j", (shortcut) => {
        expect(() =>
            matchesShortcut({ event: press("k", "KeyK"), shortcut }),
        ).toThrow(RangeError);
    });
});
