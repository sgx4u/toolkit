import type { CloudFrontSigningType } from "../types/cloudfront.type.js";

/** The arguments of `createCloudFrontCookies`. */
export type CreateCloudFrontCookiesArgumentsType = CloudFrontSigningType & {
    /**
     * The URL of the file, or a pattern of URLs where `*` stands for any
     * characters and `?` for one, such as
     * `https://d111111abcdef8.cloudfront.net/videos/*`. It starts with
     * `http://` or `https://`, is in visible ASCII and is percent-encoded as
     * the requested URL is. A `*` or `?` makes a custom policy, also the `?`
     * of a query. Without them, write the URL exactly as it is requested.
     * A `#fragment` is never requested, so it is refused.
     */
    resource: string;
};
