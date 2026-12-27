/** Arguments of `formatShortcut`. */
export type FormatShortcutArgumentsType = {
    /** The shortcut, such as `"mod+k"`. */
    shortcut: string;
    /**
     * Whether to write it as a Mac does. Pass it when a server renders the
     * page, which cannot know the computer of the reader.
     *
     * @defaultValue Whether the page is shown on a Mac, an iPhone or an iPad.
     */
    isApple?: boolean;
};
