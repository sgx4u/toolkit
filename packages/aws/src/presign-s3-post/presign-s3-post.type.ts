import type { AwsSigningScopeType } from "../types/aws.type.js";

/** The arguments of `presignS3Post`: give `key` or `keyPrefix`, not both. */
export type PresignS3PostArgumentsType = AwsSigningScopeType & {
    /**
     * The `http` or `https` URL the form is posted to, which is the bucket's
     * own URL, such as `formatS3ObjectUrl` writes without a key. It has no
     * query, user or password.
     */
    url: string;
    /** The name of the bucket. */
    bucket: string;
    /**
     * The most bytes the file may have, 1 or more. It is required, so that no
     * upload is unlimited by accident.
     */
    maxBytes: number;
    /**
     * The fewest bytes the file may have, at most `maxBytes`.
     *
     * @defaultValue 0
     */
    minBytes?: number;
    /**
     * How long the form works, in whole seconds from 1 to 604800 (seven days).
     *
     * @defaultValue 900
     */
    expiresIn?: number;
    /**
     * Form fields with exact values, such as `acl` or `Content-Type`. They are
     * returned with the other fields. A field the function sets, `bucket`,
     * `file`, and a name also in `fieldPrefixes`, ignoring case, are refused.
     * A name that starts with `x-ignore-` gets no condition. A value of any
     * other field has no line break, because a form sends it as CR and LF.
     * Give a plain object: a `Map` or a `URLSearchParams` is refused.
     *
     * @defaultValue no fields of your own
     */
    fields?: Readonly<Record<string, string>>;
    /**
     * Form fields whose value must start with the given text, `""` for any
     * value. The page adds each of them to the form itself. The names refused
     * are those `fields` refuses, and a text has no line break. It is a plain
     * object, as `fields` is.
     *
     * @defaultValue no such fields
     */
    fieldPrefixes?: Readonly<Record<string, string>>;
} & (
        | {
              /**
               * The key the file is stored under: at most 1024 bytes of UTF-8,
               * without `${filename}` or a line break.
               */
              key: string;
              keyPrefix?: never;
          }
        | {
              key?: never;
              /**
               * The start every key must have, such as `"user/42/"`, within the
               * limits of `key`. It is not empty, which would let an upload
               * replace any object of the bucket. The key field is this text
               * and `${filename}`, which S3 replaces with the name of the file.
               */
              keyPrefix: string;
          }
    );

/** An upload form that a browser can post without credentials. */
export type PresignS3PostResultType = {
    /** The `action` of the form. */
    url: string;
    /**
     * The form fields: `key`, your `fields`, the `x-amz-` fields, `policy` and
     * `x-amz-signature`. Add them to the form before `file`.
     */
    fields: Record<string, string>;
};
