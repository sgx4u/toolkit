import type { HeaderSourceType } from "../get-rate-limit-reset/get-rate-limit-reset.type.js";

/** Arguments for {@link isFreshRequest}. */
export type IsFreshRequestArgumentsType = {
    /** The headers of the request. */
    headers: HeaderSourceType;
    /** The `ETag` of the current body, with its quotes, such as `"v1"`. */
    etag?: string;
    /** When the current body last changed. */
    lastModified?: Date;
};
