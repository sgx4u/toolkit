import { fromPunycode } from "@sgx4u/string";
import { encodePercent } from "../utils/percent.util.js";
import {
    cleanUrlText,
    isHostWithPort,
    readUrl,
    removeWwwPrefix,
    splitUrl,
    trimSlashes,
    writeUrlParts,
} from "../utils/url-text.util.js";
import type { FormatUrlForDisplayArgumentsType } from "./format-url-for-display.type.js";

/** The part that is never cut and the rest. */
type DisplayPartsType = { head: string; rest: string };

/** Schemes without a host whose address is never cut. */
const addressSchemes: readonly string[] = [
    "callto:",
    "fax:",
    "sip:",
    "sips:",
    "sms:",
    "xmpp:",
];

/** Scripts whose letters may be shown together in one host label. */
const hostScripts: readonly RegExp[] = [
    /^[a-z\d\-\u00DF-\u00F6\u00F8-\u0130\u0132-\u017F]+$/u,
    /^[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\u30FC\d-]+$/u,
    /^[\p{sc=Han}\p{sc=Hangul}\d-]+$/u,
    /^[\p{sc=Arabic}\d-]+$/u,
    /^[\p{sc=Hebrew}\d-]+$/u,
    /^[\p{sc=Thai}\d-]+$/u,
    /^[\p{sc=Devanagari}\d-]+$/u,
];

/** Scripts with letters that look Latin, shown only under their own domains. */
const lookalikeScripts: readonly RegExp[] = [
    /^[\p{sc=Cyrillic}\d-]+$/u,
    /^[\p{sc=Greek}\d-]+$/u,
];

/**
 * Writes a URL short and readable, such as `example.com/docs`.
 *
 * For `http` and `https` the scheme, a user name and password, a leading `www.`
 * and a trailing slash of the path are removed. Escaped letters are shown as
 * letters, while spaces, control characters and characters with a meaning in a
 * URL stay encoded. A label of an international host is shown in its own
 * letters only when it keeps to one of these: Western and Central European
 * Latin, Chinese with Japanese kana, Chinese with Korean Hangul, Arabic,
 * Hebrew, Thai or Devanagari, and Cyrillic or Greek under a domain of that
 * script. Any other label stays in punycode, such as one in Bengali or Tamil,
 * one that mixes scripts or one with a dotless `ı`. Accented Latin letters can
 * still look like plain ones. `mailto:` and `tel:` give the address, and the
 * domain of an address is shown as a host is. Another URL with a host keeps its
 * scheme, host and port and loses the user name and password. A relative reference stays relative, and only `//host` and
 * `host:port` are hosts without a scheme: `example.com` is a relative path, so
 * it can be cut and punycode is not checked. Add a scheme with {@link
 * withProtocol} first for a host a person typed. A cut result ends in `…`, and
 * the host, or the address of a scheme such as `mailto:` or `sms:`, stays
 * whole. A URL with a scheme that the platform cannot read gives `undefined`.
 * The result is for people, not for a link.
 *
 * @throws {RangeError} When `maximumLength` is not a positive integer.
 * @example
 * formatUrlForDisplay("https://www.example.com/docs/") // "example.com/docs"
 * formatUrlForDisplay({ url: "https://example.com/a/very/long/path", maximumLength: 16 }) // "example.com/a/v…"
 * formatUrlForDisplay("https://xn--bcher-kva.de/caf%C3%A9") // "bücher.de/café"
 * @see {@link normalizeUrl} Writes the canonical form for comparing.
 */
export function formatUrlForDisplay(
    input: string | FormatUrlForDisplayArgumentsType,
): string | undefined {
    const { url, maximumLength } =
        typeof input === "string" ? { url: input } : input;
    if (
        maximumLength !== undefined &&
        !(Number.isInteger(maximumLength) && maximumLength > 0)
    ) {
        throw new RangeError(
            `formatUrlForDisplay: maximumLength must be a positive integer, received ${maximumLength}`,
        );
    }

    const parts = readParts(cleanUrlText(url));
    if (parts === undefined) return undefined;

    return maximumLength === undefined
        ? `${parts.head}${parts.rest}`
        : cutParts(parts, maximumLength);
}

/** Reads the host or address and what follows it, both readable. */
function readParts(text: string): DisplayPartsType | undefined {
    const isHost = isHostWithPort(text);
    // A browser reads backslashes here as slashes, so a host follows.
    const isProtocolRelative = /^[/\\]{2}/.test(text);
    if (!isHost && !isProtocolRelative && !/^[a-z][a-z\d+.-]*:/i.test(text)) {
        const { path, query, hash } = splitUrl(text);
        const rest = writeUrlParts({
            path: trimSlashes(path) || path.slice(0, 1),
            query,
            hash,
        });

        return { head: "", rest: readable(rest) };
    }

    const url = readUrl(
        isHost ? `http://${text}` : isProtocolRelative ? `http:${text}` : text,
    );
    if (url === undefined) return undefined;
    const { protocol, host, hostname, port, pathname, search, hash } = url;
    const portText = port === "" ? "" : `:${port}`;
    if (protocol === "http:" || protocol === "https:") {
        return {
            head: `${readHost(removeWwwPrefix(hostname))}${portText}`,
            rest: readable(`${trimSlashes(pathname)}${search}${hash}`),
        };
    }
    if (protocol === "mailto:" || protocol === "tel:") {
        return { head: readAddress(pathname), rest: readable(search) };
    }
    if (host !== "") {
        return {
            head: `${protocol}//${readHost(hostname)}${portText}`,
            rest: readable(`${pathname}${search}${hash}`),
        };
    }
    if (addressSchemes.includes(protocol)) {
        return {
            head: `${protocol}${readAddress(pathname)}`,
            rest: readable(`${search}${hash}`),
        };
    }

    return { head: protocol, rest: readable(url.href.slice(protocol.length)) };
}

/** The addresses or the number of a URL such as `mailto:`, made readable. */
function readAddress(text: string): string {
    return text
        .split(/(@[^@,;:/]+)/)
        .map((part, index) => {
            // A `+` is part of an address or a number, so it is shown.
            if (index % 2 === 0) return readable(part).replaceAll("%2B", "+");
            const host = readUrl(`http://${part.slice(1)}`)?.hostname;

            // Text that is no host stays encoded, so it cannot look like one.
            return host === undefined ? part : `@${readHost(host)}`;
        })
        .join("");
}

/** Decodes the escapes that are safe to show, and encodes unseen characters. */
function readable(text: string): string {
    const unseen = /[\p{C}\p{Z}\p{Default_Ignorable_Code_Point}]/gu;

    return text
        .replaceAll(unseen, encodePercent)
        .replaceAll(/(?:%[\da-f]{2})+/gi, (run) => {
            let decoded;
            try {
                decoded = decodeURIComponent(run);
            } catch {
                return run;
            }

            return decoded.replaceAll(
                /[\p{C}\p{Z}\p{Default_Ignorable_Code_Point}%;/?:@&=+$,#\\]/gu,
                encodePercent,
            );
        });
}

/** The host in its own letters when that is safe. */
function readHost(host: string): string {
    const labels = host.split(".");
    const domain = labels.at(-1)!;
    const domainText = fromPunycode(domain) ?? domain;

    return labels
        .map((label) => {
            if (!label.startsWith("xn--")) return label;
            const text = fromPunycode(label);
            const isShown =
                text !== undefined &&
                (hostScripts.some((script) => script.test(text)) ||
                    lookalikeScripts.some(
                        (script) =>
                            script.test(text) &&
                            domain.startsWith("xn--") &&
                            script.test(domainText),
                    ));

            return isShown ? text : label;
        })
        .join(".");
}

/** Cuts the rest so the whole fits, and keeps the head. */
function cutParts(
    { head, rest }: DisplayPartsType,
    maximumLength: number,
): string {
    const characters = Array.from(rest);
    const headLength = Array.from(head).length;
    if (rest === "" || headLength + characters.length <= maximumLength) {
        return `${head}${rest}`;
    }

    const room = Math.max(0, maximumLength - headLength - 1);

    return `${head}${characters.slice(0, room).join("")}…`;
}
