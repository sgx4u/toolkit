/** Arguments of `normalizeUrl`. */
export type NormalizeUrlArgumentsType = {
    /** A full URL or a relative reference. */
    url: string;
    /**
     * Removes the fragment.
     *
     * @defaultValue false
     */
    removeHash?: boolean;
    /**
     * Removes a leading `www.` of the host.
     *
     * @defaultValue false
     */
    removeWww?: boolean;
    /**
     * Keeps, removes or adds the slash at the end of the path. The path `/`
     * keeps its slash.
     *
     * @defaultValue "keep"
     */
    trailingSlash?: "keep" | "remove" | "add";
};
