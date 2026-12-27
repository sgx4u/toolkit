import { mimeTypeExtensions } from "../data/mime-types.data.js";

const typesByExtension = /* @__PURE__ */ mapTypesByExtension();

/**
 * Returns the media type for a file name, a path or an extension.
 *
 * The extension is what follows the last `.`, in any case; text with no `.`
 * and no `/` or `\` is read as an extension. `ts` is MPEG transport video,
 * `video/mp2t`, as the registry says. An extension that is not in the table of
 * common types gives `undefined`, so choose your own fallback, such as
 * `application/octet-stream`. Nothing throws.
 *
 * @example
 * getMimeType("photos/Cat.JPG") // "image/jpeg"
 * getMimeType("woff2") // "font/woff2"
 * getMimeType("README") // undefined
 * @see {@link getExtension} Returns the extension for a type.
 * @see {@link parseContentType} Reads the parts of a media type.
 */
export function getMimeType(fileNameOrExtension: string): string | undefined {
    const name = fileNameOrExtension.slice(
        Math.max(
            fileNameOrExtension.lastIndexOf("/"),
            fileNameOrExtension.lastIndexOf("\\"),
        ) + 1,
    );
    const isPath = name.length < fileNameOrExtension.length;
    const dot = name.lastIndexOf(".");
    if (dot === -1 && isPath) return undefined;

    return typesByExtension.get(name.slice(dot + 1).toLowerCase());
}

/** The type of each extension of the table. */
function mapTypesByExtension(): Map<string, string> {
    return new Map(
        Array.from(mimeTypeExtensions, ([mimeType, extensions]) =>
            extensions.map((extension) => [extension, mimeType] as const),
        ).flat(),
    );
}
