import type { KeyPressEventType } from "../types/shortcut.type.js";

/** Arguments of `matchesShortcut`. */
export type MatchesShortcutArgumentsType = {
    /** The event of a pressed key, from the browser or from React. */
    event: KeyPressEventType;
    /** The shortcut, such as `"mod+k"`. */
    shortcut: string;
    /**
     * Whether `mod` is Command.
     *
     * @defaultValue Whether the page is shown on a Mac, an iPhone or an iPad.
     */
    isApple?: boolean;
};
