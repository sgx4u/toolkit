/** Arguments for {@link negotiateContentType}. */
export type NegotiateContentTypeArgumentsType = {
    /** The `Accept` header of the request, such as `headers.get("accept")`. */
    header: string | null | undefined;
    /** The media types the server can send, in preference order. */
    supported: readonly string[];
};
