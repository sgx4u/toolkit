/**
 * A key held down with another one. `mod` is Command on a Mac, an iPhone or an
 * iPad and Control elsewhere.
 */
export type ShortcutModifierType = "mod" | "ctrl" | "alt" | "shift" | "meta";

/** One press of a shortcut: a key with the modifiers held down. */
export type ShortcutPressType = {
    /** The modifiers, each one once, in the order `mod`, `ctrl`, `alt`, `shift`, `meta`. */
    modifiers: ShortcutModifierType[];
    /** The key in lower case: a character, or a name such as `"enter"` or `"arrowup"`. */
    key: string;
};

/** What is read of a key event. The events of a browser and of React fit. */
export type KeyPressEventType = {
    /** The character or the name of the key. */
    key: string;
    /** The place of the key on the keyboard, such as `"KeyK"`. */
    code?: string;
    /** Whether Control is held down. */
    ctrlKey: boolean;
    /** Whether Command or the Windows key is held down. */
    metaKey: boolean;
    /** Whether Alt or Option is held down. */
    altKey: boolean;
    /** Whether Shift is held down. */
    shiftKey: boolean;
    /** Tells whether AltGr is held down, which looks like Control and Alt. */
    getModifierState?(key: "AltGraph"): boolean;
};
