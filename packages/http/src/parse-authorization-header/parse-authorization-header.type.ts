/** The parts of an `Authorization` value. */
export type AuthorizationEntryType = {
    /** The scheme, lowercased, such as `bearer` or `basic`. */
    scheme: string;
    /** The single credential after the scheme, such as a bearer token. */
    token?: string;
    /** The user name of `basic`. */
    username?: string;
    /** The password of `basic`. */
    password?: string;
    /** The `name=value` credentials of schemes such as `digest`. */
    parameters: Record<string, string>;
};
