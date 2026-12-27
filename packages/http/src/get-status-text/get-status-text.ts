import { statusTexts } from "../data/status-texts.data.js";

/**
 * Returns the reason phrase of a status code, such as `Not Found` for 404.
 *
 * The phrases are the registered ones, so 413 is `Content Too Large`. A code
 * that is not registered, such as 299 or 529, gives `undefined`. Nothing
 * throws.
 *
 * @example
 * getStatusText(404) // "Not Found"
 * getStatusText(599) // undefined
 * @see {@link isRetryableStatus} Tells whether a status is worth a retry.
 */
export function getStatusText(status: number): string | undefined {
    return Object.hasOwn(statusTexts, status) ? statusTexts[status] : undefined;
}
