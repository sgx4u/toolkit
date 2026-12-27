import { readMessage } from "../utils/message-parser.util.js";
import type { ParseMessageResultType } from "./parse-message.type.js";

/**
 * Reads an ICU MessageFormat message with FormatJS tags into nodes, or says
 * why it cannot.
 *
 * The arguments are `{name}`, `number`, `date`, `time`, `plural`,
 * `selectordinal` and `select`. A number style is `integer`, `percent` or a
 * `::` skeleton; a date or time style is `short`, `medium` (the default),
 * `long`, `full` or a `::` skeleton. `''` is one apostrophe, and a single `'`
 * quotes only directly before `{`, `}`, `<`, `>`, or `#` in a plural branch;
 * a quote that is not closed runs to the end. `#` is the count only directly in
 * a plural branch or a tag inside one. `<` opens a tag only before an ASCII
 * letter, and a tag takes no attributes.
 *
 * Refused, with a reason: a missing `other` branch, a branch written twice,
 * tags that do not match, more than 64 levels of branches and tags, the types
 * `choice`, `spellout`, `ordinal`, `duration` and any other, a style or
 * skeleton part that `Intl` cannot do, date patterns such as `yyyy-MM-dd`, and
 * a `::percent` skeleton without a scale.
 *
 * It takes time in line with the length of the message and never throws.
 *
 * @decision A `::percent` skeleton without a scale is refused, because ICU writes 0.25 as `0.25%` and FormatJS as `25%`.
 *
 * @example
 * parseMessage("Hi {name}");
 * // { success: true, nodes: [{ type: "text", text: "Hi " }, { type: "argument", name: "name" }] }
 *
 * @example
 * parseMessage("Hi {name");
 * // { success: false, reason: "The argument is not closed.", index: 3 }
 *
 * @see {@link formatMessage}
 */
export function parseMessage(message: string): ParseMessageResultType {
    const read = readMessage(message);

    return read.success ? { success: true, nodes: read.nodes } : read;
}
