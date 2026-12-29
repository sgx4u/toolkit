import type { ContentSecurityPolicyType } from "./format-content-security-policy.type.js";

/** Words that only mean their keyword between single quotes. */
const keywords = /* @__PURE__ */ new Set([
    "self",
    "none",
    "unsafe-inline",
    "unsafe-eval",
    "unsafe-hashes",
    "unsafe-allow-redirects",
    "wasm-unsafe-eval",
    "trusted-types-eval",
    "unsafe-webtransport-hashes",
    "report-sha256",
    "report-sha384",
    "report-sha512",
    "strict-dynamic",
    "report-sample",
    "inline-speculation-rules",
    "allow-duplicates",
    "script",
]);

/**
 * Writes a `Content-Security-Policy` value.
 *
 * Names may be in camel case. Keywords such as `self`, and nonces and hashes
 * such as `nonce-abc123` and `sha256-…`, get their single quotes; a source that
 * is quoted already is kept. `allow` and `block` are quoted in `webrtc` only.
 * An empty list writes `'none'`, except for `sandbox`, which is then written
 * alone. `false` and `undefined` leave a directive out. It gives `undefined`
 * for a name that is not a directive name, a directive given twice, and a
 * source that is empty or holds `;`, `,`, a space, a line break or a character
 * outside ASCII, so data cannot add a directive or a source. Nothing throws and
 * nothing is mutated.
 *
 * @example
 * formatContentSecurityPolicy({ defaultSrc: ["self"], scriptSrc: ["self", "nonce-r4nd0m"], objectSrc: [], upgradeInsecureRequests: true })
 * // "default-src 'self'; script-src 'self' 'nonce-r4nd0m'; object-src 'none'; upgrade-insecure-requests"
 * formatContentSecurityPolicy({ imgSrc: ["https://a.example; script-src *"] }) // undefined
 * @see {@link getSecurityHeaders} Returns this header with the others that protect a page.
 */
export function formatContentSecurityPolicy(
    directives: ContentSecurityPolicyType,
): string | undefined {
    const parts = new Map<string, string>();
    for (const [key, sources] of Object.entries(directives)) {
        if (sources === undefined || sources === false) continue;
        const name = key
            .replace(/[A-Z]/g, (letter) => `-${letter}`)
            .toLowerCase();
        if (!/^[a-z][a-z0-9-]*$/.test(name) || parts.has(name)) {
            return undefined;
        }

        if (sources === true) {
            parts.set(name, name);
            continue;
        }
        // Visible ASCII but `,` and `;`.
        if (!sources.every((source) => /^[!-+\--:<-~]+$/.test(source))) {
            return undefined;
        }

        const empty = name === "sandbox" ? [] : ["'none'"];
        const written =
            sources.length === 0
                ? empty
                : sources.map((source) => quoteSource(source, name));
        parts.set(name, [name, ...written].join(" "));
    }

    return [...parts.values()].join("; ");
}

/** Puts the single quotes on a keyword, a nonce or a hash. */
function quoteSource(source: string, directive: string): string {
    // Elsewhere `allow` and `block` are names, as of a Trusted Types policy.
    const isWebrtcKeyword =
        directive === "webrtc" && (source === "allow" || source === "block");

    return isWebrtcKeyword ||
        keywords.has(source) ||
        /^(?:nonce|sha256|sha384|sha512)-[A-Za-z0-9+/_-]+={0,2}$/.test(source)
        ? `'${source}'`
        : source;
}
