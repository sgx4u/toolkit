export type RedactUrlArgumentsType = {
    /** The URL to redact: absolute or relative, of any scheme. */
    url: string;
    /**
     * More parameter names whose values are secrets, compared like the
     * built-in ones: without case, `-`, `_` or `.`.
     *
     * @defaultValue `[]`
     */
    parameters?: readonly string[];
    /**
     * The text written in place of each secret, as it is, without
     * percent-encoding.
     *
     * @defaultValue `"[REDACTED]"`
     */
    replacement?: string;
};
