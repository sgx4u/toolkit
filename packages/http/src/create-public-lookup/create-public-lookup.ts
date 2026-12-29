import { lookup as systemLookup } from "node:dns";
import type { LookupFunction } from "node:net";
import { PublicUrlError } from "../public-url-error/public-url-error.js";
import { isPublicAddress } from "../utils/public-address.util.js";
import type { CreatePublicLookupArgumentsType } from "./create-public-lookup.type.js";

/**
 * Creates a `lookup` for a connection that refuses every name with an address
 * that is not public.
 *
 * An IP address as the host never calls a `lookup`, so check each URL,
 * redirects included, with `parsePublicUrl`.
 *
 * Give it to `new http.Agent({ lookup })`, `new https.Agent({ lookup })` or an
 * undici `new Agent({ connect: { lookup } })`. The connection can then use only
 * the addresses that were checked. Give it an agent of its own, without a
 * proxy: a proxy resolves the name itself, and a kept-alive socket that was
 * opened without this check is reused without it.
 *
 * Every address of the name must be public, as `isPublicIp` of
 * `@sgx4u/validate` says, and `168.63.129.16`, Azure's platform
 * endpoint, is refused in every form. The `family` and `hints` options reach
 * the base `lookup`, and the answer has the form that was asked for, all
 * addresses or one. A refusal is a `PublicUrlError` given to the callback, with
 * `details.reason` `"private-address"`; undici reports it as `error.cause`. An
 * empty answer is an `ENOTFOUND` error.
 *
 * @example
 * const agent = new https.Agent({ lookup: createPublicLookup() });
 * https.get("https://localhost/", { agent }) // "error" event: PublicUrlError
 * @see {@link parsePublicUrl} Checks a URL, and an IP address as its host.
 * @see {@link fetchPublicUrl} Does both checks and follows redirects.
 */
export function createPublicLookup({
    lookup = systemLookup as LookupFunction,
}: CreatePublicLookupArgumentsType = {}): LookupFunction {
    return (hostname, options, callback) => {
        lookup(hostname, { ...options, all: true }, (error, answer, family) => {
            if (error) {
                callback(error, []);
                return;
            }

            const addresses =
                typeof answer === "string"
                    ? [{ address: answer, family: family! }]
                    : answer;
            const [first] = addresses;
            if (first === undefined) {
                callback(createNotFoundError(hostname), []);
            } else if (
                !addresses.every(({ address }) => isPublicAddress(address))
            ) {
                callback(
                    new PublicUrlError(
                        "The host resolves to an address that is not public",
                        {
                            details: {
                                reason: "private-address",
                                hostname,
                            },
                        },
                    ),
                    [],
                );
            } else if (options.all) {
                callback(null, addresses);
            } else {
                callback(null, first.address, first.family);
            }
        });
    };
}

/**
 * The error `dns.lookup` gives for a name without an address. Node crashes on
 * an empty answer, so an error takes its place.
 */
function createNotFoundError(hostname: string): NodeJS.ErrnoException {
    return Object.assign(new Error(`getaddrinfo ENOTFOUND ${hostname}`), {
        code: "ENOTFOUND",
        syscall: "getaddrinfo",
        hostname,
    });
}
