import {
    maximumSitemapBytes,
    maximumSitemapEntries,
} from "../constants/sitemap.constant.js";
import { writeSitemapHeader } from "./sitemap-writer.util.js";
import type { WrittenSitemapEntryType } from "./sitemap-writer.util.js";

/** What differs between a sitemap and a sitemap index. */
type DocumentType<Entry> = {
    functionName: string;
    /** The name of the list argument. */
    argument: string;
    rootName: "urlset" | "sitemapindex";
    /** What to add to the message of a limit. */
    advice: string;
    write: (
        entry: Entry,
        source: { functionName: string; argument: string },
    ) => WrittenSitemapEntryType;
};

/**
 * Writes a whole sitemap or index, or throws a `RangeError` for more entries
 * or bytes than the protocol allows.
 */
export function writeSitemapDocument<Entry>(
    entries: Entry[],
    { functionName, argument, rootName, advice, write }: DocumentType<Entry>,
): string {
    if (entries.length > maximumSitemapEntries) {
        throw new RangeError(
            `${functionName}: ${argument} must be at most ${String(maximumSitemapEntries)} entries, received ${String(entries.length)}${advice}`,
        );
    }

    const closing = `</${rootName}>\n`;
    const namespaces = { hasAlternates: false, hasImages: false };
    let header = writeSitemapHeader(rootName);
    let body = "";
    let byteLength = 0;
    for (const [index, entry] of entries.entries()) {
        const written = write(entry, {
            functionName,
            argument: `${argument}[${String(index)}]`,
        });
        namespaces.hasAlternates ||= written.hasAlternates;
        namespaces.hasImages ||= written.hasImages;
        header = writeSitemapHeader(rootName, namespaces);
        byteLength += written.byteLength;
        // The header and the closing tag are ASCII: a character is a byte.
        if (header.length + byteLength + closing.length > maximumSitemapBytes) {
            throw new RangeError(
                `${functionName}: ${argument} must be at most ${String(maximumSitemapBytes)} bytes when written, received more from ${argument}[${String(index)}] on${advice}`,
            );
        }

        body += `${written.xml}\n`;
    }

    return `${header}${body}${closing}`;
}
