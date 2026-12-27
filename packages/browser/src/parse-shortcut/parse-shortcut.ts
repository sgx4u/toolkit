import type {
    ShortcutModifierType,
    ShortcutPressType,
} from "../types/shortcut.type.js";

/** The names of the modifiers. */
const modifierNames: ReadonlyMap<string, ShortcutModifierType> = new Map([
    ["mod", "mod"],
    ["ctrl", "ctrl"],
    ["control", "ctrl"],
    ["alt", "alt"],
    ["option", "alt"],
    ["shift", "shift"],
    ["meta", "meta"],
    ["cmd", "meta"],
    ["command", "meta"],
    ["win", "meta"],
]);

/** The modifiers in the order of a result. */
const modifierOrder = ["mod", "ctrl", "alt", "shift", "meta"] as const;

/** The names of the keys that write no character, and their short forms. */
const keyNames: ReadonlyMap<string, string> = new Map([
    ["enter", "enter"],
    ["escape", "escape"],
    ["space", "space"],
    ["tab", "tab"],
    ["backspace", "backspace"],
    ["delete", "delete"],
    ["insert", "insert"],
    ["home", "home"],
    ["end", "end"],
    ["pageup", "pageup"],
    ["pagedown", "pagedown"],
    ["arrowup", "arrowup"],
    ["arrowdown", "arrowdown"],
    ["arrowleft", "arrowleft"],
    ["arrowright", "arrowright"],
    ["return", "enter"],
    ["esc", "escape"],
    ["del", "delete"],
    ["up", "arrowup"],
    ["down", "arrowdown"],
    ["left", "arrowleft"],
    ["right", "arrowright"],
    ["plus", "+"],
]);

/**
 * Reads the text of a keyboard shortcut into its presses.
 *
 * Keys pressed together are joined by `+`, as in `"mod+shift+k"`, and presses
 * that follow each other are split by a space, as in `"g i"`. `mod` is Command
 * on a Mac and Control elsewhere; the other modifiers are `ctrl` or `control`,
 * `alt` or `option`, `shift`, and `meta`, `cmd`, `command` or `win`. A key is
 * one character or a name: `enter`, `escape`, `space`, `tab`, `backspace`,
 * `delete`, `insert`, `home`, `end`, `pageup`, `pagedown`, `up`, `down`,
 * `left`, `right`, `plus` and `f1` to `f24`; `return`, `esc`, `del` and
 * `arrowup` to `arrowright` are read too. Capitals do not matter. Text that is
 * no shortcut, also a modifier alone, gives `undefined`, so it can check one
 * that a user typed.
 *
 * @example
 * parseShortcut("Cmd+Shift+K") // [{ modifiers: ["shift", "meta"], key: "k" }]
 * parseShortcut("g i") // [{ modifiers: [], key: "g" }, { modifiers: [], key: "i" }]
 * parseShortcut("mod+entr") // undefined
 * @see {@link formatShortcut} Writes a shortcut for a person.
 */
export function parseShortcut(text: string): ShortcutPressType[] | undefined {
    const presses: ShortcutPressType[] = [];
    for (const part of text.trim().split(/\s+/)) {
        const press = parsePress(part.toLowerCase());
        if (press === undefined) return undefined;
        presses.push(press);
    }

    return presses;
}

/** Reads one press, in lower case. */
function parsePress(text: string): ShortcutPressType | undefined {
    // The last `+` is a key itself in `ctrl++`.
    const keyStart =
        text.length < 2 ? 0 : text.lastIndexOf("+", text.length - 2) + 1;
    const name = text.slice(keyStart);
    const isKey = /^(?:.|f(?:[1-9]|1\d|2[0-4]))$/su.test(name);
    const key = isKey ? name : keyNames.get(name);
    if (key === undefined) return undefined;

    const found = new Set<ShortcutModifierType>();
    if (keyStart > 0) {
        for (const part of text.slice(0, keyStart - 1).split("+")) {
            const modifier = modifierNames.get(part);
            if (modifier === undefined) return undefined;
            found.add(modifier);
        }
    }

    return { modifiers: modifierOrder.filter((name) => found.has(name)), key };
}
