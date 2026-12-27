/** One cookie of a `Set-Cookie` header. */
export type SetCookieEntryType = {
    /** The name of the cookie. */
    name: string;
    /** The value, decoded. */
    value: string;
    /** Seconds the cookie lives; 0 or less deletes it. Wins over `expires`. */
    maxAge?: number;
    /** When the cookie ends. */
    expires?: Date;
    /** The domain, lowercased, without a leading dot. */
    domain?: string;
    /** The path, which starts with `/`. */
    path?: string;
    /** Sent over HTTPS only. */
    isSecure: boolean;
    /** Hidden from scripts. */
    isHttpOnly: boolean;
    /** When the cookie is sent with requests from other sites. */
    sameSite?: "strict" | "lax" | "none";
    /** Kept apart for each top-level site. */
    isPartitioned: boolean;
};
