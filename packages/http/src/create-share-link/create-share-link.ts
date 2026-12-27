import { encodePercent } from "../utils/percent.util.js";
import { readUrl } from "../utils/url-text.util.js";
import type { CreateShareLinkArgumentsType } from "./create-share-link.type.js";

/** How each provider writes the address of its share page. */
const linkWriters: Record<
    CreateShareLinkArgumentsType["provider"],
    (url: string, text: string) => string
> = {
    x: (url, text) => writeLink("https://x.com/intent/tweet", { text, url }),
    facebook: (url) =>
        writeLink("https://www.facebook.com/sharer/sharer.php", { u: url }),
    linkedin: (url) =>
        writeLink("https://www.linkedin.com/sharing/share-offsite/", { url }),
    whatsapp: (url, text) =>
        writeLink("https://wa.me/", { text: joinMessage(url, text) }),
    telegram: (url, text) => writeLink("https://t.me/share/url", { url, text }),
    reddit: (url, text) =>
        writeLink("https://www.reddit.com/submit", { url, title: text }),
    bluesky: (url, text) =>
        writeLink("https://bsky.app/intent/compose", {
            text: joinMessage(url, text),
        }),
    threads: (url, text) =>
        writeLink("https://www.threads.com/intent/post", { text, url }),
};

/**
 * Writes the web address that opens the share page of a service with a link
 * and a message filled in, for a share button or a link in an email.
 *
 * `url` is written as a browser reads it: a lower-case host, a `/` after a
 * bare host and escapes for spaces and letters outside ASCII. WhatsApp and
 * Bluesky take only a message, so the link follows `text` after one space.
 * Spaces are written as `%20`, never as `+`. `text` is not shortened, so it
 * can be longer than a service accepts.
 *
 * @throws {RangeError} When `url` is not a full `http` or `https` URL, or
 * `provider` is not one of those listed.
 * @example
 * createShareLink({ provider: "whatsapp", url: "https://example.com/a?b=1", text: "Read this" })
 * // "https://wa.me/?text=Read%20this%20https%3A%2F%2Fexample.com%2Fa%3Fb%3D1"
 * createShareLink({ provider: "linkedin", url: "https://example.com/a" })
 * // "https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fexample.com%2Fa"
 * @see {@link formatMailtoUrl} Writes a link that shares by email.
 */
export function createShareLink({
    provider,
    url,
    text = "",
}: CreateShareLinkArgumentsType): string {
    const page = readUrl(url);
    if (page?.protocol !== "http:" && page?.protocol !== "https:") {
        throw new RangeError(
            `createShareLink: url must be an absolute http or https URL, received ${url}`,
        );
    }
    if (!Object.hasOwn(linkWriters, provider)) {
        throw new RangeError(
            `createShareLink: provider must be one of ${Object.keys(linkWriters).join(", ")}, received ${String(provider)}`,
        );
    }

    return linkWriters[provider](page.href, text.trim());
}

/** An address with the parameters that have a value, percent-encoded. */
function writeLink(
    endpoint: string,
    parameters: Record<string, string>,
): string {
    const query = Object.entries(parameters)
        .filter(([, value]) => value !== "")
        .map(([name, value]) => `${name}=${encodePercent(value)}`)
        .join("&");

    return `${endpoint}?${query}`;
}

/** The message with the link after it. */
function joinMessage(url: string, text: string): string {
    return text === "" ? url : `${text} ${url}`;
}
