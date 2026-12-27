/** Arguments for {@link getCorsHeaders}. */
export type GetCorsHeadersArgumentsType = {
    /** The `Origin` header of the request, such as `headers.get("origin")`. */
    origin: string | null | undefined;
    /**
     * The origins that may read the answer, such as `https://example.com`, or
     * `"*"` for any origin.
     */
    allowedOrigins: "*" | readonly string[];
    /** Methods a preflight allows, such as `PUT`. */
    allowedMethods?: readonly string[];
    /** Request headers a preflight allows, such as `Authorization`. */
    allowedHeaders?: readonly string[];
    /** Response headers a page may read, such as `ETag`. */
    exposedHeaders?: readonly string[];
    /**
     * Let the request carry cookies and `Authorization`. Cannot go with `"*"`.
     *
     * @defaultValue false
     */
    allowCredentials?: boolean;
    /** Whole seconds a browser may keep the preflight answer. */
    maximumAge?: number;
};
