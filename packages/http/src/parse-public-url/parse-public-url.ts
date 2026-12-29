import { isIP } from "node:net";
import { assertPorts, defaultPorts } from "../utils/ports.util.js";
import { isPublicAddress } from "../utils/public-address.util.js";
import { readUrl } from "../utils/url-text.util.js";
import type {
    ParsePublicUrlArgumentsType,
    ParsePublicUrlResultType,
} from "./parse-public-url.type.js";

/**
 * Checks a URL without resolving its host. Success does not mean that the host
 * is public: a name can resolve to a private address.
 *
 * The checks run in this order: the text is an absolute URL, its scheme is
 * `http` or `https`, it has no user name or password, its port is allowed, and
 * a host that is an IP address is public. The host is read after the `URL`
 * parser, so `http://2130706433/`, `http://0x7f.1/` and `http://127.1/` are all
 * `127.0.0.1`. A name such as `localhost` passes: only the address check of
 * `fetchPublicUrl` or `createPublicLookup` sees where a name leads. Use this to
 * check a webhook URL when it is saved, and before every request made with
 * `createPublicLookup`, which is never asked about an IP address.
 *
 * @returns `success` with the parsed `url`, or a `reason`.
 * @throws A `RangeError` for a port in `allowedPorts` that is not from 1 to
 * 65535.
 * @example
 * parsePublicUrl({ url: "http://0x7f.1/" })
 * // { success: false, reason: "private-address" }
 * parsePublicUrl({ url: "ftp://example.com/" })
 * // { success: false, reason: "scheme" }
 * @see {@link fetchPublicUrl} Fetches a URL with the address check.
 * @see {@link createPublicLookup} Checks the addresses a name resolves to.
 */
export function parsePublicUrl({
    url,
    allowedPorts = defaultPorts,
}: ParsePublicUrlArgumentsType): ParsePublicUrlResultType {
    assertPorts("parsePublicUrl", allowedPorts);
    const parsed = readUrl(url);
    if (parsed === undefined) return { success: false, reason: "invalid-url" };

    const { protocol, hostname } = parsed;
    if (protocol !== "http:" && protocol !== "https:") {
        return { success: false, reason: "scheme" };
    }
    if (parsed.username !== "" || parsed.password !== "") {
        return { success: false, reason: "credentials" };
    }

    const port = Number(parsed.port || (protocol === "http:" ? 80 : 443));
    if (!allowedPorts.includes(port)) {
        return { success: false, reason: "port" };
    }

    const host = hostname.replace(/^\[|\]$/g, "");
    if (isIP(host) !== 0 && !isPublicAddress(host)) {
        return { success: false, reason: "private-address" };
    }

    return { success: true, url: parsed };
}
