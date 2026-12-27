import type { LookupFunction } from "node:net";

/** Arguments for {@link fetchPublicUrl}. */
export type FetchPublicUrlArgumentsType = {
    /** The absolute `http` or `https` URL. Its fragment is not sent. */
    url: string;
    /**
     * The method, in any case. `CONNECT`, `TRACE` and `TRACK` are refused.
     *
     * @defaultValue `"GET"`
     */
    method?: string | undefined;
    /**
     * Headers to send. `host`, `content-length`, `connection`,
     * `transfer-encoding`, `upgrade`, `expect`, `te`, `trailer`, `keep-alive`
     * and `proxy-*` are refused. A record entry that is `undefined` is left
     * out. No `content-type` is added for a body.
     */
    headers?:
        | Headers
        | readonly (readonly [string, string])[]
        | Readonly<Record<string, string | undefined>>
        | undefined;
    /**
     * The body, which is sent again after a 307 or 308. `GET` and `HEAD` take
     * none.
     */
    body?: string | Uint8Array | undefined;
    /**
     * The ports a URL may name, from 1 to 65535, on every hop.
     *
     * @defaultValue `[80, 443]`
     */
    allowedPorts?: readonly number[] | undefined;
    /**
     * Refuses a URL by returning `false`, such as one outside a host allowlist.
     * It is asked before every hop, after the other checks of the URL.
     */
    isUrlAllowed?: ((url: URL) => boolean) | undefined;
    /**
     * The most redirects to follow, a whole number of 0 or more. 0 refuses any
     * redirect.
     *
     * @defaultValue `5`
     */
    maximumRedirects?: number | undefined;
    /**
     * The most bytes of the body, counted as it arrives and after each content
     * coding is decoded. `Infinity` takes the limit away.
     *
     * @defaultValue `10485760` (10 MiB)
     */
    maximumSize?: number | undefined;
    /**
     * The most milliseconds for the whole call: name lookups, every hop and the
     * body. `Infinity` waits as long as a timer can.
     *
     * @defaultValue `30000`
     */
    timeout?: number | undefined;
    /**
     * What resolves a name. Its answers are checked.
     *
     * @defaultValue `lookup` of `node:dns`
     */
    lookup?: LookupFunction | undefined;
    /** Stops the call, which rejects with the abort reason. */
    signal?: AbortSignal | undefined;
};
