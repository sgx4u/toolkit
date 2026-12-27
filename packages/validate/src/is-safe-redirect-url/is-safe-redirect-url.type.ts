export type IsSafeRedirectUrlArgumentsType = {
    /**
     * The `next` value a browser would resolve on a page of `origin`. Check
     * this same text, and do not decode it again afterwards.
     */
    text: string;
    /**
     * The origin of the page that would follow the redirect, such as
     * `"https://example.com"`. Compared by scheme, host and port. An
     * unusable origin gives `false`.
     */
    origin: string;
    /**
     * Extra origins the redirect may land on, each compared by scheme, host
     * and port. An unusable entry is ignored.
     */
    allowedOrigins?: readonly string[];
};
