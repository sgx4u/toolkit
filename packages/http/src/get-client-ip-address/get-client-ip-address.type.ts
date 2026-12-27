import type { HeaderSourceType } from "../get-rate-limit-reset/get-rate-limit-reset.type.js";

/** Arguments for {@link getClientIpAddress}. */
export type GetClientIpAddressArgumentsType = {
    /** The headers of the request. */
    headers: HeaderSourceType;
    /**
     * How many proxies of your own stand in front of the server: a whole
     * number, 1 or more.
     */
    trustedProxyCount: number;
    /**
     * The header your proxies add to. Name only that one: a client can send
     * the other with any address in it.
     *
     * @defaultValue "x-forwarded-for"
     */
    headerName?: "x-forwarded-for" | "forwarded";
};
