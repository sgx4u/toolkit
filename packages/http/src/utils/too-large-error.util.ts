import { ResponseBodyError } from "../response-body-error/response-body-error.js";

/** Makes the error for a body above `maximumSize`. */
export function createTooLargeError(maximumSize: number): Error {
    return new ResponseBodyError(
        `The body is larger than ${maximumSize} bytes`,
        { details: { reason: "too-large", maximumSize } },
    );
}
