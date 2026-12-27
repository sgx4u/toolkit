import { describe, expect, it } from "vitest";
import { formatShortcut } from "./format-shortcut.js";

describe("formatShortcut", () => {
    it.each([
        ["mod+k", "⌘K", "Ctrl+K"],
        ["shift+mod+alt+ctrl+k", "⌃⌥⇧⌘K", "Ctrl+Alt+Shift+K"],
        ["meta+enter", "⌘↩", "Win+Enter"],
        ["escape", "⎋", "Esc"],
        ["ctrl+up", "⌃↑", "Ctrl+↑"],
        ["alt+pageup", "⌥⇞", "Alt+Page Up"],
        ["ctrl++", "⌃+", "Ctrl++"],
        ["shift+f5", "⇧F5", "Shift+F5"],
        ["mod+ß", "⌘ß", "Ctrl+ß"],
        ["space", "Space", "Space"],
        ["mod+k mod+s", "⌘K ⌘S", "Ctrl+K Ctrl+S"],
    ])("writes %j", (shortcut, apple, other) => {
        expect(formatShortcut({ shortcut, isApple: true })).toBe(apple);
        expect(formatShortcut({ shortcut, isApple: false })).toBe(other);
    });

    it("writes for a computer that is not a Mac on a server", () => {
        expect(formatShortcut({ shortcut: "mod+k" })).toBe("Ctrl+K");
    });

    it("refuses text that is no shortcut", () => {
        expect(() => formatShortcut({ shortcut: "mod+entr" })).toThrow(
            new RangeError(
                'formatShortcut: shortcut must be keys such as "mod+k" or "g i", received "mod+entr"',
            ),
        );
    });
});
