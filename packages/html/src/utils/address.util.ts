import { getUrlScheme } from "../get-url-scheme/get-url-scheme.js";

/** The longest `<base href>` that is used. */
const maximumBaseLength = 2000;

/**
 * The address relative ones are read against. A very long `<base href>` is
 * passed over, as it is read again for every address. A `baseUrl` that is not
 * a URL is returned as it is, so that nothing is resolved.
 */
export function resolveBase(
    href: string | undefined,
    baseUrl: string | undefined,
): string | undefined {
    if (baseUrl === undefined || href === undefined) return baseUrl;
    if (href.length > maximumBaseLength || !URL.canParse(baseUrl)) {
        return baseUrl;
    }

    return resolveAddress(href, baseUrl) ?? baseUrl;
}

/** An `http`, `https` or relative address, resolved when there is a base. */
export function resolveAddress(
    value: string,
    base: string | undefined,
): string | undefined {
    // Refused before the base is read, so many refused tags cost no more.
    const scheme = getUrlScheme(value);
    const isWeb =
        scheme === undefined || scheme === "http" || scheme === "https";
    if (value === "" || !isWeb) return undefined;

    if (base === undefined) return value;
    if (URL.canParse(value, base)) return new URL(value, base).href;

    // With a base that cannot be read itself, nothing can be resolved.
    return URL.canParse(base) ? undefined : value;
}
