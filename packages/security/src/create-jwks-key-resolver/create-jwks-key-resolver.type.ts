import type { FetchClientOptionsType } from "@sgx4u/http";

/** The arguments of `createJwksKeyResolver`. */
export type CreateJwksKeyResolverArgumentsType = {
    /**
     * The address of the issuer's keys, the `jwks_uri` of its discovery
     * document. It comes from your configuration, never from a token.
     * An `https:` address, or an `http:` one on localhost: `localhost`,
     * `*.localhost`, `127.0.0.0/8` or `[::1]`. Give the final address, since a
     * redirect is not followed.
     */
    url: string;
    /**
     * For how long fetched keys are used, in milliseconds. A key the issuer
     * withdraws is accepted for at most this long.
     *
     * @defaultValue 600000
     */
    maximumAge?: number;
    /**
     * The least time between two requests that a token with an unknown key id
     * causes, in milliseconds, so made-up ids cannot flood the issuer. After a
     * failed request the wait is 5 seconds, or this when it is shorter.
     *
     * @defaultValue 30000
     */
    cooldown?: number;
    /**
     * How long one try may take, in milliseconds.
     *
     * @defaultValue 5000
     */
    timeout?: number;
    /** What sends the request, in place of the runtime's `fetch`. */
    fetch?: NonNullable<FetchClientOptionsType["fetch"]>;
};
