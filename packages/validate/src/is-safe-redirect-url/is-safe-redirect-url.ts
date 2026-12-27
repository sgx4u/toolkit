import type { IsSafeRedirectUrlArgumentsType } from "./is-safe-redirect-url.type.js";

/**
 * Reports whether a redirect target stays on your own site.
 *
 * Use it for a `?next=` value before you redirect to it. A path, a query, a
 * hash and a full URL give `true` when a browser on a page of `origin` would
 * open them on `origin` or on one of `allowedOrigins`. Origins are compared
 * by scheme, host and port. Redirect to the same text you checked: decoding
 * or joining it afterwards can make another address of it.
 *
 * Text that some servers and browsers read as another address gives `false`,
 * even when the URL standard keeps it on the site: a backslash, a control
 * character, a space at either end, a path that starts with two slashes, and
 * `https:` without `//`. So do a user name or password in the URL, every
 * scheme but `http` and `https`, empty text and an `origin` that is not an
 * `http` or `https` URL.
 *
 * @example
 * isSafeRedirectUrl({ text: "/account?tab=1", origin: "https://example.com" }) // true
 * isSafeRedirectUrl({ text: "https://example.com/account", origin: "https://example.com" }) // true
 * isSafeRedirectUrl({ text: "//evil.com", origin: "https://example.com" }) // false
 * isSafeRedirectUrl({ text: "javascript:alert(1)", origin: "https://example.com" }) // false
 * @see {@link isUrl} Checks a URL without comparing its origin.
 */
export function isSafeRedirectUrl(
    isSafeRedirectUrlArguments: IsSafeRedirectUrlArgumentsType,
): boolean {
    const { text, origin, allowedOrigins = [] } = isSafeRedirectUrlArguments;
    const page = readHttpUrl({ text: origin });
    if (page === undefined || text === "" || isAmbiguous(text)) return false;

    const target = readHttpUrl({ text, base: page.origin });
    if (
        target === undefined ||
        target.username !== "" ||
        target.password !== "" ||
        target.pathname.startsWith("//")
    ) {
        return false;
    }

    return [origin, ...allowedOrigins].some(
        (allowed) => readHttpUrl({ text: allowed })?.origin === target.origin,
    );
}

/** Reads an `http` or `https` URL, or gives `undefined` for any other text. */
function readHttpUrl({
    text,
    base,
}: {
    text: string;
    base?: string;
}): URL | undefined {
    try {
        const url = new URL(text, base);

        return /^https?:$/.test(url.protocol) ? url : undefined;
    } catch {
        return undefined;
    }
}

/** Whether servers or browsers disagree on where the text leads. */
function isAmbiguous(text: string): boolean {
    return (
        text !== text.trim() ||
        /[\\\p{Cc}]/u.test(text) ||
        /^(?:\/\/|https?:(?!\/\/))/i.test(text)
    );
}
