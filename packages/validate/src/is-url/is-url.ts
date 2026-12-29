import { httpUrl, url } from "zod/mini";
import type { ZodMiniURL } from "zod/mini";
import { readTextArguments } from "../utils/arguments.util.js";
import type { IsUrlArgumentsType } from "./is-url.type.js";

let anySchema: ZodMiniURL | undefined;
let httpSchema: ZodMiniURL | undefined;

/**
 * Reports whether text is a URL, by the rules of Zod's `url`.
 *
 * The call takes the text itself or one arguments object. The answer is the
 * one `z.url()` gives, so it agrees with a Zod schema in the same
 * application. The text is a URL when the platform URL parser can read
 * it, so text the parser repairs, such as `http:example.com`, is accepted.
 * Spaces around the text are ignored. Any protocol is accepted, such as
 * `mailto:` or `ftp:`, and so are `localhost`, an IP host and credentials.
 * When `requireHttp` is `true` the rules are those of `z.httpUrl()`: the
 * text starts with `http://` or `https://` and the host is a domain name.
 * Empty text gives `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isUrl("https://example.com/path") // true
 * isUrl("mailto:user@example.com") // true
 * isUrl("example.com") // false
 * isUrl({ text: "ftp://example.com", requireHttp: true }) // false
 * isUrl({ text: "http://localhost:3000", requireHttp: true }) // false
 * @see {@link isFqdn} Checks a hostname without a protocol.
 * @see {@link isIp} Checks an IP address that a URL host may carry.
 * @see {@link isMailtoUri} Checks a `mailto:` URL.
 * @see {@link isDataUri} Checks a `data:` URL.
 * @see {@link isSafeRedirectUrl} Checks that a redirect stays on this origin.
 */
export function isUrl(input: string | IsUrlArgumentsType): boolean {
    const { text, requireHttp = false } =
        readTextArguments<IsUrlArgumentsType>(input);
    if (requireHttp) {
        httpSchema ??= httpUrl();

        return httpSchema.safeParse(text).success;
    }

    anySchema ??= url();

    return anySchema.safeParse(text).success;
}
