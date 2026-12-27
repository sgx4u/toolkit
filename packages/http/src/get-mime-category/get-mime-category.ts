import { isTextMimeType } from "../is-text-mime-type/is-text-mime-type.js";
import { parseContentType } from "../parse-content-type/parse-content-type.js";
import type { MimeCategoryType } from "./get-mime-category.type.js";

/** Office, PDF and book types. */
const documentPattern =
    /^(?:application\/(?:pdf|rtf|msword|epub\+zip|vnd\.ms-(?:excel|powerpoint|word)|vnd\.openxmlformats-officedocument\.|vnd\.oasis\.opendocument\.|vnd\.apple\.(?:pages|numbers|keynote))|text\/rtf$)/;

/** Archive and compressed file types. */
const archivePattern =
    /^application\/(?:zip|x-zip-compressed|gzip|x-gzip|x-tar|x-7z-compressed|vnd\.rar|x-rar-compressed|x-bzip2|x-xz|zstd)$/;

/** Font types outside `font/`. */
const fontPattern = /^application\/(?:font-|x-font-|vnd\.ms-fontobject$)/;

/**
 * Returns the group of a media type: `image`, `video`, `audio`, `text`,
 * `font`, `document`, `archive` or `other`.
 *
 * `document` is PDF, RTF, EPUB and the office formats. `text` is what
 * `isTextMimeType` accepts and no other group takes, so JSON is text, while
 * `image/svg+xml` is an image and `application/rtf` a document. Anything else,
 * and text that is not a media type, is `other`. Nothing throws.
 *
 * @example
 * getMimeCategory("image/svg+xml") // "image"
 * getMimeCategory("application/json") // "text"
 * getMimeCategory("application/pdf") // "document"
 * @see {@link isTextMimeType} Tells whether a type is text.
 * @see {@link getMimeType} Returns the type for a file name.
 */
export function getMimeCategory(mimeType: string): MimeCategoryType {
    const parsed = parseContentType(mimeType);
    if (parsed === undefined) return "other";

    const { type, mediaType } = parsed;
    if (type === "image" || type === "video" || type === "audio") return type;
    if (type === "font" || fontPattern.test(mediaType)) return "font";
    if (documentPattern.test(mediaType)) return "document";
    if (archivePattern.test(mediaType)) return "archive";

    return isTextMimeType(mediaType) ? "text" : "other";
}
