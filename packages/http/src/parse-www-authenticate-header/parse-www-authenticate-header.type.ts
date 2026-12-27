/** One challenge of a `WWW-Authenticate` or `Proxy-Authenticate` header. */
export type AuthenticationChallengeType = {
    /** The scheme, lowercased, such as `bearer` or `basic`. */
    scheme: string;
    /** The single credential after the scheme, as `NTLM` sends one. */
    token?: string;
    /**
     * The `name=value` pairs, such as `realm`: names lowercased, values
     * unquoted.
     */
    parameters: Record<string, string>;
};
