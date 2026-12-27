/** Arguments of `listenForShortcuts`. */
export type ListenForShortcutsArgumentsType = {
    /**
     * What to run for each shortcut, such as `{ "mod+k": openSearch }`.
     *
     * When two match one press, the one of more presses runs. Of two as long,
     * the first one runs, as of `"mod+k"` and `"ctrl+k"` on Windows. A shortcut
     * that is one digit, such as `"1"`, counts as first wherever it is written.
     *
     * Pass shortcuts that begin with the same press, such as `"g i"` and
     * `"g h"`, in one call: with `preventsDefault`, a press that one call has
     * used is skipped by the others.
     */
    shortcuts: Readonly<Record<string, (event: KeyboardEvent) => void>>;
    /**
     * Where to listen: the page, or one element and what is in it.
     *
     * @defaultValue `document`
     */
    target?: EventTarget;
    /**
     * Whether the browser's own action for the key is stopped, such as its
     * dialog to save the page.
     *
     * @defaultValue true
     */
    preventsDefault?: boolean;
    /**
     * The most milliseconds between the presses of a shortcut such as `"g i"`,
     * 0 or more. `Infinity` waits without an end.
     *
     * @defaultValue 1000
     */
    maximumDelay?: number;
    /**
     * Whether `mod` is Command.
     *
     * @defaultValue Whether the page is shown on a Mac, an iPhone or an iPad.
     */
    isApple?: boolean;
};
