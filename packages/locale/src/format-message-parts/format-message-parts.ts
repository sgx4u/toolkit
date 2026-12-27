import { renderMessage } from "../utils/message-renderer.util.js";
import type { FormatMessagePartsArgumentsType } from "./format-message-parts.type.js";

/**
 * Writes an ICU message as a list of parts, keeping what the tag handlers
 * return, such as React elements.
 *
 * It follows the rules of `formatMessage`. Text next to text is joined and
 * empty text is left out. An object that is not a `Date` in a plain `{x}` is a
 * part of its own, as it is.
 *
 * @throws `RangeError` as `formatMessage` does, apart from such an object. An
 * error of a tag handler passes through.
 *
 * @example
 * formatMessageParts({
 *     message: "Read the <link>terms</link>.",
 *     locale: "en",
 *     tags: { link: (children) => ({ href: "/terms", children }) },
 * });
 * // ["Read the ", { href: "/terms", children: ["terms"] }, "."]
 *
 * @example
 * formatMessageParts({ message: "Hi {name}", locale: "en", values: { name: "Ada" } });
 * // ["Hi Ada"]
 *
 * @see {@link formatMessage}
 */
export function formatMessageParts<NodeType>({
    message,
    locale,
    values,
    tags,
    timeZone,
}: FormatMessagePartsArgumentsType<NodeType>): (string | NodeType)[] {
    return renderMessage({
        functionName: "formatMessageParts",
        message,
        locale,
        values,
        tags,
        timeZone,
        isTextOnly: false,
    }) as (string | NodeType)[];
}
