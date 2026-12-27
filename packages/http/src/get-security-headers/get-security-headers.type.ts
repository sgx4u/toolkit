/** Options for {@link getSecurityHeaders}. */
export type GetSecurityHeadersArgumentsType = {
    /**
     * The `Content-Security-Policy` value, such as
     * `formatContentSecurityPolicy` writes. By default there is none.
     */
    contentSecurityPolicy?: string;
    /**
     * Which pages may show this one in a frame. `"any"` sends no header.
     *
     * @defaultValue "deny"
     */
    frames?: "deny" | "same-origin" | "any";
    /**
     * Whole seconds a browser uses only HTTPS for the site. `0` ends it, and
     * `false` sends no header.
     *
     * @defaultValue 31536000, a year
     */
    httpsMaximumAge?: number | false;
    /**
     * Use only HTTPS for every subdomain too.
     *
     * @defaultValue false
     */
    includeSubdomains?: boolean;
    /**
     * Who may use a browser feature, such as `{ camera: ["self"] }`. An empty
     * list is nobody, `"*"` everybody, `"self"` (or `"'self'"`) the page
     * itself, and `undefined` leaves a feature to the browser. The camera, the
     * location and the microphone are off by default.
     */
    permissions?: Readonly<Record<string, "*" | readonly string[] | undefined>>;
    /**
     * What a link or a request tells other sites about this page.
     *
     * @defaultValue "strict-origin-when-cross-origin"
     */
    referrerPolicy?:
        | "no-referrer"
        | "no-referrer-when-downgrade"
        | "origin"
        | "origin-when-cross-origin"
        | "same-origin"
        | "strict-origin"
        | "strict-origin-when-cross-origin"
        | "unsafe-url";
    /**
     * Which windows of other sites stay connected to this page.
     * `"unsafe-none"` suits a page that others open as a pop-up, such as a
     * sign-in page.
     *
     * @defaultValue "same-origin-allow-popups"
     */
    openerPolicy?:
        | "same-origin"
        | "same-origin-allow-popups"
        | "noopener-allow-popups"
        | "unsafe-none";
    /** Which sites may load this answer, such as an image. By default there is no header. */
    resourcePolicy?: "same-origin" | "same-site" | "cross-origin";
};
