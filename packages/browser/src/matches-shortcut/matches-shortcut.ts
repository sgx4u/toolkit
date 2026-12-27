import { isApplePage } from "../utils/platform.util.js";
import { matchesPress, readShortcut } from "../utils/shortcut.util.js";
import type { MatchesShortcutArgumentsType } from "./matches-shortcut.type.js";

/**
 * Tells whether a pressed key is a shortcut, for a handler you already have.
 *
 * The modifiers must be the ones named and no others. Letters are compared as
 * written, so `mod+a` follows the keyboard of the user; for a key that writes a
 * letter of another alphabet, and with Option on a Mac, its place counts. The
 * place of a digit counts too: `"1"` is the key of `&` on a French keyboard,
 * without the Shift that writes `1` there. `"?"` needs no `shift`, although most
 * keyboards need Shift to write it, and `"["` no `alt` on a Mac that writes it
 * with Option; `"mod+["` does not match there. A sign named with Shift, such as
 * `"shift+/"`, also matches at its place on an English keyboard, whatever is
 * written there.
 * The Enter that ends a Japanese, Chinese or Korean word counts as `"enter"`
 * too, so check `isComposing` of the browser's event first where Enter sends a
 * text, and `keyCode` 229 for Safari.
 *
 * @throws {RangeError} When `shortcut` is not a shortcut, or has more than one
 * press.
 *
 * @example
 * const event = { key: "K", code: "KeyK", ctrlKey: true, shiftKey: true, altKey: false, metaKey: false };
 * matchesShortcut({ event, shortcut: "mod+shift+k", isApple: false }) // true
 * matchesShortcut({ event, shortcut: "mod+k", isApple: false }) // false
 * @see {@link listenForShortcuts} Listens for several shortcuts, also of several presses.
 */
export function matchesShortcut({
    event,
    shortcut,
    isApple = isApplePage(),
}: MatchesShortcutArgumentsType): boolean {
    const [press, next] = readShortcut("matchesShortcut", shortcut);
    if (press === undefined || next !== undefined) {
        throw new RangeError(
            `matchesShortcut: shortcut must be one press, received "${shortcut}"`,
        );
    }

    return matchesPress({ event, press, isApple });
}
