import {
    icannPublicSuffixes,
    privatePublicSuffixes,
} from "../data/public-suffixes.data.js";
import {
    cleanUrlText,
    isHostWithPort,
    readUrl,
} from "../utils/url-text.util.js";
import type { GetRegistrableDomainArgumentsType } from "./get-registrable-domain.type.js";

/** The longest host name DNS allows. */
const maximumHostLength = 253;

/** The rules of each part of the list, read on first use. */
const ruleSets = new Map<string, Set<string>>();

/**
 * Gives the registrable domain of a URL or a host, such as `example.co.uk`.
 *
 * It is the public suffix and the one label before it: the part that somebody
 * registers. Use it to group links by site, to tell whether two hosts belong
 * to the same site and to find the widest domain a cookie may name. The
 * suffixes come from a copy of the Public Suffix List kept in the package, so
 * one added later is not known until the package is updated. The private part
 * of the list counts, as in browsers: `a.github.io` and `b.github.io` are two
 * sites. An ending that is not on the list counts as a suffix.
 *
 * The result is in lower case, in punycode as `URL` writes a host, and has no
 * trailing dot. A relative path, an IP address, `localhost`, a public suffix
 * by itself, an e-mail address and text that is not a host give `undefined`,
 * so compare two results only when they are not `undefined`. A same-site
 * check in a browser also compares the scheme.
 *
 * @example
 * getRegistrableDomain("https://shop.example.co.uk/a") // "example.co.uk"
 * getRegistrableDomain("WWW.Bücher.de.") // "xn--bcher-kva.de"
 * getRegistrableDomain("my-app.vercel.app") // "my-app.vercel.app"
 * getRegistrableDomain({ url: "my-app.vercel.app", ignorePrivateSuffixes: true }) // "vercel.app"
 * getRegistrableDomain("co.uk") // undefined
 * @see {@link isExternalUrl} Compares exact origins.
 * @see {@link matchesUrlPattern} Checks a URL against an allowlist.
 */
export function getRegistrableDomain(
    input: string | GetRegistrableDomainArgumentsType,
): string | undefined {
    const { url, ignorePrivateSuffixes = false } =
        typeof input === "string" ? { url: input } : input;
    const host = readHost(url);
    if (host === undefined) return undefined;

    const rules = [readRules(icannPublicSuffixes)];
    if (!ignorePrivateSuffixes) rules.push(readRules(privatePublicSuffixes));
    const labels = host.split(".");
    const length = countSuffixLabels(labels, rules) + 1;

    return length > labels.length ? undefined : labels.slice(-length).join(".");
}

/**
 * The host name of a URL or a host, in ASCII and without a trailing dot, or
 * `undefined` when there is none or it is an IP address.
 */
function readHost(url: string): string | undefined {
    const text = cleanUrlText(url);
    const isProtocolRelative = /^[/\\]{2}/.test(text);
    // A relative path, or a host that starts with a dot.
    if (!isProtocolRelative && /^[/\\.?#]/.test(text)) return undefined;

    const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(text) && !isHostWithPort(text);
    // Without a scheme, `name@example.com` is an e-mail address, not a URL.
    if (!isProtocolRelative && !hasScheme && /^[^/?#\\]*@/.test(text)) {
        return undefined;
    }

    const written = readUrl(
        isProtocolRelative
            ? `http:${text}`
            : hasScheme
              ? text
              : `http://${text}`,
    )?.hostname;
    // A scheme such as `ssh` leaves the host as written, so read it once more.
    const host = written
        ? readUrl(`http://${written}`)?.hostname.replace(/\.$/, "")
        : undefined;
    if (host === undefined || host.length > maximumHostLength) return undefined;

    const labels = host.split(".");

    // `URL` writes every IPv4 address with a number as its last label, and
    // IPv6 in brackets.
    return labels.every((label) => /^[a-z\d_-]+$/.test(label)) &&
        !/^\d+$/.test(labels.at(-1)!)
        ? host
        : undefined;
}

/** The rules of one part of the list, such as `co.uk`, `*.ck` and `!www.ck`. */
function readRules(data: string): Set<string> {
    let rules = ruleSets.get(data);
    if (rules === undefined) {
        rules = new Set();
        for (const group of data.split(" ")) {
            const [parent, names = ""] = group.split(":");
            const ending = parent ? `.${parent}` : "";
            for (const name of names.split(",")) rules.add(`${name}${ending}`);
        }

        ruleSets.set(data, rules);
    }

    return rules;
}

/** How many labels at the end of a host are its public suffix. */
function countSuffixLabels(labels: string[], rules: Set<string>[]): number {
    const has = (rule: string): boolean => rules.some((set) => set.has(rule));

    // From the longest ending, so the longest rule wins.
    for (let start = 0; start < labels.length; start += 1) {
        const ending = labels.slice(start).join(".");
        const parent = labels.slice(start + 1).join(".");
        // An exception names a domain under a wildcard that is no suffix.
        if (has(`!${ending}`)) return labels.length - start - 1;
        if (has(ending) || has(`*.${parent}`)) return labels.length - start;
    }

    return 1;
}
