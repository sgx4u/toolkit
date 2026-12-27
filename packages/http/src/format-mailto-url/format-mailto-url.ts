import { encodePercent } from "../utils/percent.util.js";
import type { FormatMailtoUrlArgumentsType } from "./format-mailto-url.type.js";

/**
 * Writes a `mailto:` URL that opens a ready message.
 *
 * A space is written as `%20`, which mail programs show as a space, where
 * `URLSearchParams` writes a `+` that they show. Line breaks of the body are
 * written as `%0D%0A` and those of the subject as a space. Every part is
 * encoded, so text from a user cannot add a recipient or a field. Empty parts
 * are left out. Addresses are not checked.
 *
 * @example
 * formatMailtoUrl({ to: "a@example.com", subject: "Hi there" }) // "mailto:a@example.com?subject=Hi%20there"
 * formatMailtoUrl({ to: ["a@example.com", "b@example.com"], body: "1\n2" }) // "mailto:a@example.com,b@example.com?body=1%0D%0A2"
 * @see {@link buildUrl} Builds a web URL with a query.
 * @see {@link createShareLink} Writes a link that opens a share page.
 */
export function formatMailtoUrl(
    formatMailtoUrlArguments: FormatMailtoUrlArgumentsType,
): string {
    const { to, cc, bcc, subject, body } = formatMailtoUrlArguments;
    const fields = [
        ["cc", writeAddresses(cc)],
        ["bcc", writeAddresses(bcc)],
        ["subject", encodePercent(subject?.replaceAll(/[\r\n]+/g, " ") ?? "")],
        ["body", encodePercent(body?.replaceAll(/\r\n?|\n/g, "\r\n") ?? "")],
    ]
        .filter(([, value]) => value !== "")
        .map(([name, value]) => `${name}=${value}`);

    return `mailto:${writeAddresses(to)}${fields.length === 0 ? "" : `?${fields.join("&")}`}`;
}

/** Encodes one address or a list, joined with commas. */
function writeAddresses(
    addresses: string | readonly string[] | undefined,
): string {
    return [addresses ?? []]
        .flat()
        .map((address) => address.trim())
        .filter((address) => address !== "")
        .map((address) => encodePercent(address).replaceAll("%40", "@"))
        .join(",");
}
