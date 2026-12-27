import {
    mimeTypeAliases,
    mimeTypeExtensions,
} from "../data/mime-types.data.js";
import { parseContentType } from "../parse-content-type/parse-content-type.js";

/**
 * Returns the usual file extension for a media type, without the dot.
 *
 * Parameters and case do not matter, and common other names, such as
 * `image/jpg` and `application/javascript`, are known. A type that is not in
 * the table of common types gives `undefined`. Nothing throws.
 *
 * @example
 * getExtension("image/jpeg") // "jpg"
 * getExtension("text/html; charset=utf-8") // "html"
 * getExtension("application/x-unknown") // undefined
 * @see {@link getMimeType} Returns the type for a file name.
 */
export function getExtension(mimeType: string): string | undefined {
    const mediaType = parseContentType(mimeType)?.mediaType ?? "";

    return mimeTypeExtensions.get(
        mimeTypeAliases.get(mediaType) ?? mediaType,
    )?.[0];
}
