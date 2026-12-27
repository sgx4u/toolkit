/** Arguments for {@link createTokenHook}. */
export type CreateTokenHookArgumentsType = {
    /**
     * Returns the current access token, or `undefined` to send none. It is
     * called before every send.
     */
    getToken: () => string | undefined | Promise<string | undefined>;
    /**
     * Gets a new token and stores it where `getToken` reads it. It must send
     * its own request with a client that does not use this hook, or it waits
     * for itself.
     */
    refreshToken?: () => Promise<void>;
};
