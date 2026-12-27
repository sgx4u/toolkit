import type { CloudFrontSigningType } from "../types/cloudfront.type.js";

/** The arguments of `presignCloudFrontUrl`. */
export type PresignCloudFrontUrlArgumentsType = CloudFrontSigningType & {
    /**
     * The absolute `http` or `https` URL of the file on the distribution,
     * without a user or password. Its query is kept and its fragment dropped.
     * It may not have a query parameter named `Expires`, `Policy`,
     * `Signature`, `Key-Pair-Id` or `Hash-Algorithm`.
     */
    url: string;
    /**
     * The URLs the signature holds for, when that is more than `url`: a
     * pattern where `*` stands for any characters and `?` for one. It starts
     * with `http://`, `https://`, `*://` or `*`, is in visible ASCII and is
     * percent-encoded as the URL is, without a `#fragment`. Giving it makes
     * a custom policy.
     *
     * @defaultValue the signed URL only
     */
    resource?: string;
};
