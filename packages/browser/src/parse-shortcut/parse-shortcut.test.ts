import { describe, expect, it } from "vitest";
import { parseShortcut } from "./parse-shortcut.js";

describe("parseShortcut", () => {
    it("reads a key with its modifiers, in one order and each once", () => {
        const expected = [{ modifiers: ["mod", "shift"], key: "k" }];

        expect(parseShortcut("mod+shift+k")).toEqual(expected);
        expect(parseShortcut(" Shift+MOD+shift+K ")).toEqual(expected);
    });

    it.each([
        ["control+a", "ctrl", "a"],
        ["option+a", "alt", "a"],
        ["cmd+a", "meta", "a"],
        ["command+a", "meta", "a"],
        ["win+a", "meta", "a"],
        ["ctrl+esc", "ctrl", "escape"],
        ["ctrl+return", "ctrl", "enter"],
        ["ctrl+Up", "ctrl", "arrowup"],
        ["ctrl+ArrowRight", "ctrl", "arrowright"],
        ["ctrl+Del", "ctrl", "delete"],
        ["ctrl+F1", "ctrl", "f1"],
        ["ctrl+F12", "ctrl", "f12"],
        ["ctrl+F24", "ctrl", "f24"],
        ["ctrl+plus", "ctrl", "+"],
        ["ctrl++", "ctrl", "+"],
        ["ctrl+-", "ctrl", "-"],
        ["ctrl+é", "ctrl", "é"],
        ["ctrl+😀", "ctrl", "😀"],
    ])("reads %j", (text, modifier, key) => {
        expect(parseShortcut(text)).toEqual([{ modifiers: [modifier], key }]);
    });

    it("reads presses that follow each other", () => {
        expect(parseShortcut("mod+k  mod+s")).toEqual([
            { modifiers: ["mod"], key: "k" },
            { modifiers: ["mod"], key: "s" },
        ]);
        expect(parseShortcut("+")).toEqual([{ modifiers: [], key: "+" }]);
    });

    it.each([
        "",
        " ",
        "mod",
        "mod+",
        "+k",
        "+++",
        "mod++k",
        "mod+entr",
        "hyper+k",
        "k+mod",
        "f0",
        "f25",
        "mod + k",
        "constructor",
    ])("gives undefined for %j", (text) => {
        expect(parseShortcut(text)).toBeUndefined();
    });
});
