import type { AwsSigningScopeType } from "../types/aws.type.js";

/** The arguments of `presignAwsUrl`. */
export type PresignAwsUrlArgumentsType = AwsSigningScopeType & {
    /**
     * The absolute `http`, `https`, `ws` or `wss` URL, without a user or
     * password and without the query parameters of a presigned URL. Its
     * fragment is dropped, so write `#`, `?` and `%` of an object key encoded,
     * as `formatS3ObjectUrl` does. A download name goes here, as the
     * `response-content-disposition` parameter.
     */
    url: string;
    /**
     * The name the service signs under: letters, digits, `_` and `-`.
     *
     * @defaultValue "s3"
     */
    service?: string;
    /**
     * The HTTP method the URL will be used with.
     *
     * @defaultValue "GET"
     */
    method?: string;
    /**
     * How long the URL works, in whole seconds from 1 to 604800 (seven days).
     *
     * @defaultValue 900
     */
    expiresIn?: number;
    /**
     * Headers the sender must send with these values, all of them signed.
     * `content-length` is allowed and fixes the size of an upload. A name is a
     * header token and unique ignoring case; a value holds visible ASCII,
     * spaces and tabs only. `host`, `authorization`, `x-amz-date`,
     * `x-amz-security-token` and `x-amz-content-sha256` are refused. Give a
     * plain object: a `Headers` or a `Map` is refused.
     *
     * @defaultValue no headers beyond `host`
     */
    headers?: Readonly<Record<string, string>>;
};
