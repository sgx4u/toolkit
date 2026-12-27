import { parseShortcut } from "../parse-shortcut/parse-shortcut.js";
import type {
    KeyPressEventType,
    ShortcutModifierType,
    ShortcutPressType,
} from "../types/shortcut.type.js";

/**
 * Reads the presses of a shortcut the caller wrote.
 *
 * @throws {RangeError} When it is not a shortcut.
 */
export function readShortcut(
    functionName: string,
    shortcut: string,
): ShortcutPressType[] {
    const presses = parseShortcut(shortcut);
    if (presses !== undefined) return presses;

    throw new RangeError(
        `${functionName}: shortcut must be keys such as "mod+k" or "g i", received "${shortcut}"`,
    );
}

/** The modifiers of a press on this kind of computer, each one once. */
export function resolveModifiers(
    { modifiers }: ShortcutPressType,
    isApple: boolean,
): Set<Exclude<ShortcutModifierType, "mod">> {
    return new Set(
        modifiers.map((modifier) =>
            modifier === "mod" ? (isApple ? "meta" : "ctrl") : modifier,
        ),
    );
}

/** The arguments of `matchesPress`. */
type MatchesPressArgumentsType = {
    event: KeyPressEventType;
    press: ShortcutPressType;
    isApple: boolean;
};

/** Whether a key event is this press, with these modifiers and no others. */
export function matchesPress({
    event,
    press,
    isApple,
}: MatchesPressArgumentsType): boolean {
    const modifiers = resolveModifiers(press, isApple);
    // AltGr writes a character, and Windows may report it as Control and Alt.
    const isAltGraph =
        !isApple && event.getModifierState?.("AltGraph") === true;
    // On a Mac, Option writes signs, such as `[` on a German one. Beside Control
    // or Command it may write nothing, so there it must be named.
    const isOptionSign = isApple && event.altKey && modifiers.size === 0;
    // A browser that fills in a form sends events without a key. They have no
    // modifiers to compare either, so they stop here.
    if (
        modifiers.has("meta") !== event.metaKey ||
        modifiers.has("ctrl") !== (event.ctrlKey && !isAltGraph) ||
        modifiers.has("alt") !== (event.altKey && !isAltGraph && !isOptionSign)
    ) {
        return false;
    }

    // The small letter of a Turkish `İ` is an `i` and a dot of its own.
    const key =
        event.key === " "
            ? "space"
            : event.key.toLowerCase().replace("\u0307", "");
    if (isOptionSign || (!modifiers.has("shift") && event.shiftKey)) {
        // Many signs, such as `?`, are only written with Shift.
        return key === press.key && isSign(key);
    }
    if (modifiers.has("shift") !== event.shiftKey) return false;

    return (
        key === press.key ||
        (!isAltGraph && getKeyByPlace(event, key, isApple) === press.key)
    );
}

/** The signs of a keyboard by the place of their key. */
const signs: Readonly<Record<string, string>> = {
    Backquote: "`",
    Backslash: "\\",
    BracketLeft: "[",
    BracketRight: "]",
    Comma: ",",
    Equal: "=",
    Minus: "-",
    Period: ".",
    Quote: "'",
    Semicolon: ";",
    Slash: "/",
    Space: "space",
};

/**
 * The key at the place of an event, when the character does not say it: Option
 * writes `˚` for K, Shift writes `!` for 1, and a Russian keyboard `л` for K.
 * A Latin letter counts as itself, `ö` too, unless Option writes it.
 */
function getKeyByPlace(
    { code = "", altKey, shiftKey }: KeyPressEventType,
    key: string,
    isApple: boolean,
): string | undefined {
    const digit = /^Digit(\d)$/.exec(code)?.[1];
    if (digit !== undefined) return digit;

    const isOption = isApple && altKey;
    if (!isOption && /^\p{Script=Latin}$/u.test(key)) return undefined;

    const isOtherWriting =
        isOption || key === "dead" || /^[^\0-\x7f]+$/u.test(key);
    if (isOtherWriting) {
        const letter = /^Key([A-Z])$/.exec(code)?.[1];
        if (letter !== undefined) return letter.toLowerCase();
    }

    return shiftKey || isOtherWriting ? signs[code] : undefined;
}

/** Whether a key writes one character that is no letter and no digit. */
function isSign(key: string): boolean {
    return /^[^\p{L}\p{N}]$/u.test(key);
}
