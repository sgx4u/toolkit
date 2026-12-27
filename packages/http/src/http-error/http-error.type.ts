import type { HeadersInputType } from "../headers-to-object/headers-to-object.type.js";

/** Arguments for {@link HttpError}. */
export type HttpErrorArgumentsType = {
    /** The status code of the answer. */
    status: number;
    /**
     * The reason phrase. `""` counts as not given.
     *
     * @defaultValue The registered phrase of `status`, or `""`.
     */
    statusText?: string;
    /**
     * What went wrong.
     *
     * @defaultValue The status and its phrase, such as `404 Not Found`.
     */
    message?: string;
    /**
     * The headers of the answer, such as `response.headers`.
     *
     * @defaultValue `{}`
     */
    headers?: HeadersInputType;
    /** More about the failure, such as the parsed body. */
    details?: unknown;
    /** The error that led to this one. */
    cause?: unknown;
};
