/** The credentials of an IAM user, a role or an S3-compatible service. */
export type AwsCredentialsType = {
    /**
     * The access key id, such as `AKIAIOSFODNN7EXAMPLE`: visible ASCII without
     * `/` or `,`.
     */
    accessKeyId: string;
    /** The secret access key. It is not empty and has no whitespace at either end. */
    secretAccessKey: string;
    /**
     * The session token of temporary credentials, such as `AWS_SESSION_TOKEN`:
     * visible ASCII without spaces. `undefined` and `""` mean there is none.
     */
    sessionToken?: string | undefined;
};

/** The credentials, and where and when a signature holds. */
export type AwsSigningScopeType = AwsCredentialsType & {
    /**
     * The region the request goes to, such as `"us-east-1"`, or `"auto"` for
     * Cloudflare R2: letters, digits, `_` and `-`.
     */
    region: string;
    /**
     * The moment of the signature, as a `Date` or as milliseconds (not
     * seconds) since 1970, in the years 1970 to 9999. A number of seconds is
     * read as a moment in January 1970, which AWS refuses.
     *
     * @defaultValue the current time
     */
    now?: Date | number;
};
