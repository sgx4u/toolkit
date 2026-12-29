import { formatXml } from "@sgx4u/data-format";
import type { XmlElementNodeType } from "@sgx4u/data-format";
import {
    sitemapChangeFrequencies,
    sitemapUrlLengthLimit,
} from "../constants/sitemap.constant.js";
import type { SitemapIndexEntryInputType } from "../format-sitemap-index/format-sitemap-index.type.js";
import type { SitemapUrlInputType } from "../format-sitemap/format-sitemap.type.js";
import { parseHttpUrl } from "./http-url.util.js";
import { createElement, createTextElement } from "./xml-writer.util.js";

const protocolNamespace = "http://www.sitemaps.org/schemas/sitemap/0.9";
const xhtmlNamespace = "http://www.w3.org/1999/xhtml";
const imageNamespace = "http://www.google.com/schemas/sitemap-image/1.1";

/** The most images Google reads for one page. */
const maximumImages = 1000;

/** A W3C date: a year, a month, a day, or a time with a zone. */
const datePattern =
    /^(\d{4})(?:-(\d{2})(?:-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-](\d{2}):(\d{2})))?)?)?$/;

/** A character no language tag has, and XML may not be able to hold. */
const unwritableLanguagePattern = /[\p{Cc}\p{Cs}\uFFFE\uFFFF]/u;

const textEncoder = /* @__PURE__ */ new TextEncoder();

/** Who is writing which argument, for the messages of errors. */
type SourceType = { functionName: string; argument: string };

/** One written entry of a sitemap. */
export type WrittenSitemapEntryType = {
    xml: string;
    /** The UTF-8 bytes of the entry and the line break after it. */
    byteLength: number;
    hasAlternates: boolean;
    hasImages: boolean;
};

/** Writes one `url` element, or throws a `RangeError` naming what is wrong. */
export function writeSitemapUrlEntry(
    entry: SitemapUrlInputType,
    source: SourceType,
): WrittenSitemapEntryType {
    const { changeFrequency, priority, alternates, images } = entry;
    const children = writeLocation(entry, source);
    if (changeFrequency !== undefined) {
        if (!sitemapChangeFrequencies.includes(changeFrequency)) {
            throwRange(
                source,
                ".changeFrequency",
                `one of ${sitemapChangeFrequencies.join(", ")}`,
                JSON.stringify(changeFrequency),
            );
        }

        children.push(createTextElement("changefreq", changeFrequency));
    }
    if (priority !== undefined) {
        if (!(priority >= 0 && priority <= 1)) {
            throwRange(source, ".priority", "from 0 to 1", String(priority));
        }

        const rounded = Math.round(priority * 100) / 100;
        children.push(createTextElement("priority", String(rounded)));
    }

    const links = writeAlternates(alternates, source);
    const pictures = writeImages(images, source);

    return writeEntry(
        createElement("url", [...children, ...links, ...pictures]),
        links.length > 0,
        pictures.length > 0,
    );
}

/** Writes one `sitemap` element of an index. */
export function writeSitemapIndexEntry(
    entry: SitemapIndexEntryInputType,
    source: SourceType,
): WrittenSitemapEntryType {
    const element = createElement("sitemap", writeLocation(entry, source));

    return writeEntry(element, false, false);
}

/** The declaration and the opening tag of a sitemap or an index. */
export function writeSitemapHeader(
    rootName: "urlset" | "sitemapindex",
    {
        hasAlternates = false,
        hasImages = false,
    }: { hasAlternates?: boolean; hasImages?: boolean } = {},
): string {
    const xhtml = hasAlternates ? ` xmlns:xhtml="${xhtmlNamespace}"` : "";
    const image = hasImages ? ` xmlns:image="${imageNamespace}"` : "";

    return `<?xml version="1.0" encoding="UTF-8"?>\n<${rootName} xmlns="${protocolNamespace}"${xhtml}${image}>\n`;
}

/** The `loc` element and, when there is a date, the `lastmod` element. */
function writeLocation(
    { url, lastModified }: SitemapIndexEntryInputType,
    source: SourceType,
): (XmlElementNodeType | undefined)[] {
    const elements = [createTextElement("loc", readUrl(url, source, ".url"))];
    if (lastModified !== undefined) {
        const date = readDate(lastModified, source);
        elements.push(createTextElement("lastmod", date));
    }

    return elements;
}

/** The URL as it is written. */
function readUrl(url: string, source: SourceType, field: string): string {
    const href = parseHttpUrl(url)?.href;
    if (href === undefined) {
        throwRange(
            source,
            field,
            "an absolute http(s) URL",
            JSON.stringify(url),
        );
    }
    if (href.length >= sitemapUrlLengthLimit) {
        throwRange(
            source,
            field,
            `shorter than ${String(sitemapUrlLengthLimit)} characters`,
            `${String(href.length)} characters`,
        );
    }

    return href;
}

/** The date as it is written: a string as given, a `Date` in UTC. */
function readDate(value: string | Date, source: SourceType): string {
    const text =
        value instanceof Date && !Number.isNaN(value.getTime())
            ? value.toISOString()
            : String(value);
    if (!isW3cDate(text)) {
        throwRange(
            source,
            ".lastModified",
            "a W3C date such as 2026-12-01 or 2026-12-01T10:30:00Z",
            JSON.stringify(text),
        );
    }

    return text;
}

/** Whether the text is a W3C date of a day and time that exist. */
function isW3cDate(text: string): boolean {
    const match = datePattern.exec(text);
    if (match === null) return false;
    const [year, month, day, hour, minute, second, zoneHour, zoneMinute] = match
        .slice(1)
        .map((part: string | undefined) =>
            part === undefined ? undefined : Number(part),
        );

    return (
        isWithin(month, 1, 12) &&
        isWithin(day, 1, countDays(year ?? 0, month ?? 1)) &&
        isWithin(hour, 0, 23) &&
        isWithin(minute, 0, 59) &&
        isWithin(second, 0, 59) &&
        isWithin(zoneHour, 0, 23) &&
        isWithin(zoneMinute, 0, 59)
    );
}

/** Whether a part that was written lies in its range. */
function isWithin(
    part: number | undefined,
    minimum: number,
    maximum: number,
): boolean {
    return part === undefined || (part >= minimum && part <= maximum);
}

/** The days of a month of the Gregorian calendar. */
function countDays(year: number, month: number): number {
    if (month !== 2) return [4, 6, 9, 11].includes(month) ? 30 : 31;
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

    return isLeap ? 29 : 28;
}

/** The `xhtml:link` elements of a page. */
function writeAlternates(
    alternates: SitemapUrlInputType["alternates"] = [],
    source: SourceType,
): XmlElementNodeType[] {
    return alternates.map(({ language, url }, index) => {
        const field = `.alternates[${String(index)}]`;
        if (language === "" || unwritableLanguagePattern.test(language)) {
            throwRange(
                source,
                `${field}.language`,
                "a language such as de-CH",
                JSON.stringify(language),
            );
        }

        const href = readUrl(url, source, `${field}.url`);

        return createElement("xhtml:link", [], {
            rel: "alternate",
            hreflang: language,
            href,
        });
    });
}

/** The `image:image` elements of a page. */
function writeImages(
    images: string[] = [],
    source: SourceType,
): XmlElementNodeType[] {
    if (images.length > maximumImages) {
        throwRange(
            source,
            ".images",
            `at most ${String(maximumImages)} URLs`,
            String(images.length),
        );
    }

    return images.map((image, index) => {
        const url = readUrl(image, source, `.images[${String(index)}]`);

        return createElement("image:image", [
            createTextElement("image:loc", url),
        ]);
    });
}

/** Throws the `RangeError` of one field. */
function throwRange(
    { functionName, argument }: SourceType,
    field: string,
    requirement: string,
    received: string,
): never {
    throw new RangeError(
        `${functionName}: ${argument}${field} must be ${requirement}, received ${received}`,
    );
}

/** Writes an entry on one line and measures it. */
function writeEntry(
    element: XmlElementNodeType,
    hasAlternates: boolean,
    hasImages: boolean,
): WrittenSitemapEntryType {
    const xml = formatXml({ element, indent: 0, declaration: false });

    return {
        xml,
        byteLength: textEncoder.encode(xml).length + 1,
        hasAlternates,
        hasImages,
    };
}
