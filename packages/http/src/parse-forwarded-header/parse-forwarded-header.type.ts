/** One hop of a `Forwarded` header. */
export type ForwardedEntryType = {
    /** Who sent the request to the proxy. */
    for?: string;
    /** The address the proxy received it on. */
    by?: string;
    /** The `Host` the proxy received. */
    host?: string;
    /** The protocol the proxy received, lowercased, such as `https`. */
    proto?: string;
};
