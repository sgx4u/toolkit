import { quoteText } from "../utils/header-text.util.js";
import type { GetSecurityHeadersArgumentsType } from "./get-security-headers.type.js";

/** Features a page rarely needs and an attacker likes. */
const deniedFeatures = { camera: [], geolocation: [], microphone: [] };

const frameOptions = { deny: "DENY", "same-origin": "SAMEORIGIN" };

/**
 * Returns the response headers that protect a web page, as a plain object.
 *
 * Without options they are safe for an ordinary site on HTTPS: the browser
 * comes back only over HTTPS for a year (`Strict-Transport-Security`), does
 * not guess a content type, shows the page in no frame, sends other sites only
 * the origin as referrer, cuts the page off from the windows of other sites
 * except the pop-ups it opens, and gives no frame or script the camera, the
 * microphone or the location.
 *
 * Pass the `Content-Security-Policy` yourself, because it depends on what the
 * page loads. `includeSubdomains` is off, as it locks every subdomain to HTTPS;
 * turn it on when all of them have it. Over plain HTTP, as on `localhost`,
 * browsers ignore `Strict-Transport-Security`.
 *
 * It gives `undefined` for an `httpsMaximumAge` that is not a whole number of
 * 0 or more, for a policy with a line break, another control character or a
 * character outside ASCII, such as a curly quote, and for a feature or an
 * origin that cannot be written. Nothing throws and nothing is mutated.
 *
 * @returns The headers by name, or `undefined` when a value cannot be written.
 * @example
 * getSecurityHeaders()
 * // { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "Cross-Origin-Opener-Policy": "same-origin-allow-popups", "X-Frame-Options": "DENY", "Strict-Transport-Security": "max-age=31536000", "Permissions-Policy": "camera=(), geolocation=(), microphone=()" }
 * getSecurityHeaders({ frames: "same-origin", permissions: { camera: ["self"] } })?.["Permissions-Policy"] // "camera=(self), geolocation=(), microphone=()"
 * @see {@link formatContentSecurityPolicy} Writes the policy to pass.
 * @see {@link isCrossSiteRequest} Refuses a change that another site sends.
 * @see {@link getCorsHeaders} Returns the CORS headers of an answer.
 */
export function getSecurityHeaders({
    contentSecurityPolicy,
    frames = "deny",
    httpsMaximumAge = 31_536_000,
    includeSubdomains = false,
    permissions = {},
    referrerPolicy = "strict-origin-when-cross-origin",
    openerPolicy = "same-origin-allow-popups",
    resourcePolicy,
}: GetSecurityHeadersArgumentsType = {}): Record<string, string> | undefined {
    const permissionsPolicy = writePermissions({
        ...deniedFeatures,
        ...permissions,
    });
    if (
        permissionsPolicy === undefined ||
        (httpsMaximumAge !== false &&
            !(Number.isSafeInteger(httpsMaximumAge) && httpsMaximumAge >= 0)) ||
        /[^\t -~]/.test(contentSecurityPolicy ?? "")
    ) {
        return undefined;
    }

    return {
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": referrerPolicy,
        "Cross-Origin-Opener-Policy": openerPolicy,
        ...(resourcePolicy !== undefined && {
            "Cross-Origin-Resource-Policy": resourcePolicy,
        }),
        ...(frames !== "any" && { "X-Frame-Options": frameOptions[frames] }),
        ...(httpsMaximumAge !== false && {
            "Strict-Transport-Security": `max-age=${httpsMaximumAge}${includeSubdomains ? "; includeSubDomains" : ""}`,
        }),
        ...(permissionsPolicy !== "" && {
            "Permissions-Policy": permissionsPolicy,
        }),
        ...(contentSecurityPolicy && {
            "Content-Security-Policy": contentSecurityPolicy,
        }),
    };
}

/** Writes a `Permissions-Policy` value, or `undefined` for a bad name or origin. */
function writePermissions(
    permissions: NonNullable<GetSecurityHeadersArgumentsType["permissions"]>,
): string | undefined {
    const parts: string[] = [];
    for (const [feature, origins] of Object.entries(permissions)) {
        if (origins === undefined) continue;
        // The quotes of a Content-Security-Policy keyword are dropped.
        const list =
            origins === "*"
                ? ["*"]
                : origins.map((origin) =>
                      origin.replace(/^'(self|src)'$/, "$1"),
                  );
        if (
            !/^[a-z][a-z\d-]*$/.test(feature) ||
            !list.every((origin) => /^[!-~]+$/.test(origin))
        ) {
            return undefined;
        }

        // `self`, `src` and `*` are words, and an origin is text.
        const written = list.map((origin) =>
            /^(?:self|src|\*)$/.test(origin) ? origin : quoteText(origin),
        );
        parts.push(
            `${feature}=${written.includes("*") ? "*" : `(${written.join(" ")})`}`,
        );
    }

    return parts.join(", ");
}
