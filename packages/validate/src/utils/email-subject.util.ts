import { toSingleLine } from "./single-line.util.js";

/** The words mail programs mark a reply with. */
export const replyMarks = [
    "re",
    "aw",
    "sv",
    "vs",
    "antw",
    "res",
    "回复",
    "回覆",
    "答复",
] as const;

/** The words mail programs mark a forwarded mail with. */
export const forwardMarks = [
    "fwd",
    "fw",
    "wg",
    "tr",
    "rv",
    "enc",
    "doorst",
    "转发",
    "轉寄",
] as const;

/** A tag in square brackets, such as `[JIRA-12]`. */
const tag = /\[[^[\]]*\] ?/y;

/**
 * Writes a subject on one line without the `marks` at its start, also those
 * between and after the bracketed tags there. The tags stay.
 *
 * @example
 * removeSubjectMarks("[web] Re: AW: Hello", replyMarks) // "[web] Hello"
 */
export function removeSubjectMarks(
    subject: string,
    marks: readonly string[],
): string {
    const text = toSingleLine(subject);
    // A mark needs its colon, and can count the replies, as in `Re[2]:`.
    const mark = new RegExp(
        `(?:${marks.join("|")})(?: ?(?:\\[\\d+\\]|\\(\\d+\\)))? ?[:：] ?`,
        "iy",
    );
    let tags = "";
    // A flag, as reading the growing `tags` each time is quadratic.
    let endsWithTag = false;
    let position = 0;
    while (true) {
        mark.lastIndex = position;
        if (mark.test(text)) {
            position = mark.lastIndex;
            // A mark written against a tag must not glue the tag to the text.
            if (endsWithTag) tags += " ";
            endsWithTag = false;
            continue;
        }

        tag.lastIndex = position;
        const found = tag.exec(text);
        if (found === null) break;
        tags += found[0];
        endsWithTag = found[0].endsWith("]");
        position = tag.lastIndex;
    }

    return (tags + text.slice(position)).trim();
}
