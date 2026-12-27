import type { HeaderSourceType } from "../get-rate-limit-reset/get-rate-limit-reset.type.js";

/** Arguments for {@link isCrossSiteRequest}. */
export type IsCrossSiteRequestArgumentsType = {
    /** The method of the request, in any case. */
    method: string;
    /** The headers of the request. */
    headers: HeaderSourceType;
    /**
     * Other origins that may send such a request, such as
     * `https://admin.example.com`.
     */
    allowedOrigins?: readonly string[];
};
