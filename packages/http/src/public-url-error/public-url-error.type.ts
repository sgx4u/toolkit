/** Why a URL or a response was refused. */
export type PublicUrlErrorReasonType =
    /** The text is not a URL. */
    | "invalid-url"
    /** The scheme is not `http` or `https`. */
    | "scheme"
    /** The URL holds a user name or a password. */
    | "credentials"
    /** The port is not one of the allowed ports. */
    | "port"
    /** The host is, or resolves to, an address that is not public. */
    | "private-address"
    /** `isUrlAllowed` refused the URL. */
    | "not-allowed"
    /** The server redirected more often than `maximumRedirects`. */
    | "too-many-redirects"
    /** The body has a content coding that is not decoded, or more than five. */
    | "unsupported-encoding"
    /** The response cannot be used: its status, headers or compressed body. */
    | "invalid-response";

/** What a {@link PublicUrlError} says about the refusal. */
export type PublicUrlErrorDetailsType = {
    /** Why it was refused. */
    reason: PublicUrlErrorReasonType;
    /** The host of the refused URL, when the URL could be read. */
    hostname?: string;
};
