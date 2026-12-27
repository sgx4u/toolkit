/** The arguments of `formatS3ObjectUrl`. */
export type FormatS3ObjectUrlArgumentsType = {
    /**
     * The absolute `http` or `https` URL of the service, such as
     * `"https://s3.eu-west-1.amazonaws.com"`. A path of its own is kept and its
     * fragment is dropped. It has no query, user or password.
     */
    endpoint: string;
    /**
     * The name of the bucket: 3 to 63 lowercase letters, digits, dots or
     * hyphens.
     */
    bucket: string;
    /**
     * The key of the object, as it is stored, not encoded: at most 1024 bytes
     * of UTF-8, without a `.` or `..` segment. Left out, the result is the URL
     * of the bucket.
     */
    key?: string;
    /**
     * Where the bucket goes: `"path"` puts it first in the path, which Amazon
     * S3, Cloudflare R2 and MinIO all accept; `"virtual-host"` puts it in front
     * of the host name, which the endpoint must then not give as an IP address.
     *
     * @defaultValue "path"
     */
    addressing?: "path" | "virtual-host";
};
