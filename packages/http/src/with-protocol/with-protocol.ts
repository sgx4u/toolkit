import { isHostWithPort } from "../utils/url-text.util.js";
import type { WithProtocolArgumentsType } from "./with-protocol.type.js";

/**
 * Adds a scheme to a host or URL that has none.
 *
 * Use it for an address a person typed, such as `example.com`. A host with a
 * port, such as `localhost:3000`, and a `//host` address get the scheme too.
 * Text with a scheme, such as `mailto:`, stays as it is, and so does a
 * relative reference: a path that starts with `/` or `.`, a query, a
 * fragment and empty text. Spaces around the text are removed. A bare word
 * is read as a host.
 *
 * @throws {RangeError} When `protocol` is not a scheme name.
 * @example
 * withProtocol("example.com/docs") // "https://example.com/docs"
 * withProtocol({ url: "localhost:3000", protocol: "http" }) // "http://localhost:3000"
 * withProtocol("//cdn.example.com/a.js") // "https://cdn.example.com/a.js"
 * withProtocol("/docs") // "/docs"
 * @see {@link normalizeUrl} Writes a URL in one canonical form.
 */
export function withProtocol(
    input: string | WithProtocolArgumentsType,
): string {
    const { url, protocol = "https" } =
        typeof input === "string" ? { url: input } : input;
    const scheme = /^([a-z][a-z\d+.-]*):?$/i.exec(protocol)?.[1];
    if (scheme === undefined) {
        throw new RangeError(
            `withProtocol: protocol must be a scheme name, received ${protocol}`,
        );
    }

    const text = url.trim();
    if (text.startsWith("//")) return `${scheme}:${text}`;
    if (text === "" || /^[/\\.?#]/.test(text)) return text;
    if (/^[a-z][a-z\d+.-]*:/i.test(text) && !isHostWithPort(text)) return text;

    return `${scheme}://${text}`;
}
