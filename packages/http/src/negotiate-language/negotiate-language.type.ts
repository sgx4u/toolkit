/** Arguments for {@link negotiateLanguage}. */
export type NegotiateLanguageArgumentsType = {
    /** The `Accept-Language` header, such as `headers.get("accept-language")`. */
    header: string | null | undefined;
    /** Language tags the caller can serve, in preference order. */
    supported: readonly string[];
};
