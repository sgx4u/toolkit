/** Arguments for {@link formatSetCookieHeader}. */
export type FormatSetCookieHeaderArgumentsType = {
    /** The name of the cookie: one word without spaces or separators. */
    name: string;
    /** The value. Any text; it is percent-encoded. */
    value: string;
    /** Whole seconds the cookie lives; 0 deletes it. */
    maxAge?: number;
    /** When the cookie ends. */
    expires?: Date;
    /** The domain that gets the cookie, with its subdomains. */
    domain?: string;
    /** The path that gets the cookie. Starts with `/`. */
    path?: string;
    /**
     * Send over HTTPS only.
     *
     * @defaultValue false
     */
    isSecure?: boolean;
    /**
     * Hide from scripts.
     *
     * @defaultValue false
     */
    isHttpOnly?: boolean;
    /** When to send with requests from other sites. */
    sameSite?: "strict" | "lax" | "none";
    /**
     * Keep apart for each top-level site.
     *
     * @defaultValue false
     */
    isPartitioned?: boolean;
};
