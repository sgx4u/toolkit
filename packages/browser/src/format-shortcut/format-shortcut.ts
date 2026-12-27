import { isApplePage } from "../utils/platform.util.js";
import { readShortcut, resolveModifiers } from "../utils/shortcut.util.js";
import type { FormatShortcutArgumentsType } from "./format-shortcut.type.js";

/** The modifiers in the order of a menu, for a Mac and for the rest. */
const appleModifiers = [
    ["ctrl", "⌃"],
    ["alt", "⌥"],
    ["shift", "⇧"],
    ["meta", "⌘"],
] as const;
const otherModifiers = [
    ["ctrl", "Ctrl"],
    ["alt", "Alt"],
    ["shift", "Shift"],
    ["meta", "Win"],
] as const;

/** The names a person knows for the keys that write no character. */
const otherKeys: ReadonlyMap<string, string> = new Map([
    ["enter", "Enter"],
    ["escape", "Esc"],
    ["space", "Space"],
    ["tab", "Tab"],
    ["backspace", "Backspace"],
    ["delete", "Delete"],
    ["insert", "Insert"],
    ["home", "Home"],
    ["end", "End"],
    ["pageup", "Page Up"],
    ["pagedown", "Page Down"],
    ["arrowup", "↑"],
    ["arrowdown", "↓"],
    ["arrowleft", "←"],
    ["arrowright", "→"],
]);

/** The signs a Mac shows in its menus instead. */
const appleKeys: ReadonlyMap<string, string> = new Map([
    ["enter", "↩"],
    ["escape", "⎋"],
    ["tab", "⇥"],
    ["backspace", "⌫"],
    ["delete", "⌦"],
    ["home", "↖"],
    ["end", "↘"],
    ["pageup", "⇞"],
    ["pagedown", "⇟"],
]);

/**
 * Writes a shortcut as the computer of the reader shows it, such as `⌘K` or
 * `Ctrl+K`.
 *
 * Use it in a menu, a tooltip or a list of shortcuts. The presses of `"g i"`
 * are split by a space. The names of keys are English.
 *
 * @throws {RangeError} When `shortcut` is not a shortcut.
 *
 * @example
 * formatShortcut({ shortcut: "mod+shift+k", isApple: true }) // "⇧⌘K"
 * formatShortcut({ shortcut: "mod+shift+k", isApple: false }) // "Ctrl+Shift+K"
 * formatShortcut({ shortcut: "g i", isApple: false }) // "G I"
 * @see {@link parseShortcut} Says how a shortcut is written.
 */
export function formatShortcut({
    shortcut,
    isApple = isApplePage(),
}: FormatShortcutArgumentsType): string {
    return readShortcut("formatShortcut", shortcut)
        .map((press) => {
            const held = resolveModifiers(press, isApple);
            const names = (isApple ? appleModifiers : otherModifiers)
                .filter(([modifier]) => held.has(modifier))
                .map(([, name]) => name);
            const capital = press.key.toUpperCase();
            const key =
                (isApple ? appleKeys.get(press.key) : undefined) ??
                otherKeys.get(press.key) ??
                // The capital of `ß` is `SS`, which is on no key.
                (capital.length === press.key.length ? capital : press.key);

            return [...names, key].join(isApple ? "" : "+");
        })
        .join(" ");
}
