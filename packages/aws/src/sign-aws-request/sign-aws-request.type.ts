import type { AwsSigningScopeType } from "../types/aws.type.js";

/** The arguments of `signAwsRequest`. */
export type SignAwsRequestArgumentsType = AwsSigningScopeType & {
    /**
     * The name the service signs under, such as `"s3"`, `"ses"` or
     * `"execute-api"`: letters, digits, `_` and `-`. It can differ from the
     * host: SES (`email.…`) is `ses`, and Bedrock (`bedrock-runtime.…`) is
     * `bedrock`.
     */
    service: string;
    /**
     * The absolute `http` or `https` URL, without a user or password and
     * without the query parameters of a presigned URL. Its fragment is
     * dropped, so write `#`, `?` and `%` of an object key encoded, as
     * `formatS3ObjectUrl` does.
     */
    url: string;
    /**
     * The HTTP method, returned in uppercase.
     *
     * @defaultValue "GET"
     */
    method?: string;
    /**
     * The headers to send. A name is a header token and unique ignoring case; a
     * value holds visible ASCII, spaces and tabs only, because `fetch` sends
     * other characters as other bytes than were signed. `host`,
     * `authorization`, `x-amz-date`, `x-amz-security-token` and
     * `x-amz-content-sha256` are set by the function and refused. These are
     * returned but not signed, because `fetch` or a proxy changes them:
     * `accept-encoding`, `connection`, `content-length`, `expect`,
     * `keep-alive`, `proxy-authenticate`, `proxy-authorization`, `te`,
     * `trailer`, `transfer-encoding`, `upgrade`, `user-agent` and
     * `x-amzn-trace-id`. Give a plain object: a `Headers` or a `Map` is refused.
     *
     * @defaultValue no headers of your own
     */
    headers?: Readonly<Record<string, string>>;
    /**
     * The body to send, as text taken as UTF-8 or as bytes. For another body,
     * such as a `Blob` or a stream, give its `bodyHash` instead.
     *
     * @defaultValue an empty body
     */
    body?: string | Uint8Array | ArrayBuffer;
    /**
     * The SHA-256 of a body you send yourself, such as a stream, as 64
     * lowercase hexadecimal digits, or `"UNSIGNED-PAYLOAD"` where the service
     * allows an unsigned body. Not together with `body`.
     */
    bodyHash?: string;
};

/**
 * A signed request. Give `url` to `fetch`, and the whole object, with your
 * body, as its options.
 */
export type SignAwsRequestResultType = {
    /** The method, in uppercase. */
    method: string;
    /** The URL that was signed. */
    url: string;
    /**
     * Your headers with lowercase names, and `x-amz-date`, `authorization`
     * and, when used, `x-amz-security-token` and `x-amz-content-sha256`.
     */
    headers: Record<string, string>;
};
