import type {
    AutomatedEmailTypeType,
    EmailHeadersType,
} from "./get-automated-email-type.type.js";

/**
 * Tells from its headers that a mail was sent by a program, so an inbox does
 * not answer it or open a ticket for it.
 *
 * - `"bounce"` is a delivery report: `X-Failed-Recipients`, a `Content-Type`
 *   of a delivery status, or an empty `Return-Path` on a mail without an
 *   `Auto-Submitted` value.
 * - `"reply"` is an automatic reply, such as an out-of-office note:
 *   `Auto-Submitted: auto-replied`, `X-Autoreply`, `X-Autorespond` or
 *   `Precedence: auto_reply`. Outlook marks such a note only as
 *   `auto-generated`, so it is `"generated"`.
 * - `"bulk"` is a newsletter or a mailing list: `List-Id`, `List-Unsubscribe`,
 *   or a `Precedence` of `bulk`, `list` or `junk`.
 * - `"generated"` is any other mail with an `Auto-Submitted` value but `no`,
 *   such as a notification.
 *
 * The first one that fits is the answer. Two programs that answer each other
 * never stop, so mark your own automatic mail with `Auto-Submitted` too.
 * `X-Auto-Response-Suppress` only asks others not to answer, so it is not
 * read. Nothing throws and no input is mutated.
 *
 * @returns What sent the mail, or `undefined` when no header says that a
 * program did. Not every program says so.
 * @example
 * getAutomatedEmailType({ "Auto-Submitted": "auto-replied" }) // "reply"
 * getAutomatedEmailType([["List-Id", "<news.example.com>"]]) // "bulk"
 * getAutomatedEmailType({ Subject: "Hello" }) // undefined
 * @see {@link extractEmailReply} Keeps the text that a person wrote.
 * @see {@link formatEmailReply} Gives the recipients and headers of a reply.
 * @see {@link isRoleEmail} Reports an address such as `noreply@example.com`.
 */
export function getAutomatedEmailType(
    headers: EmailHeadersType,
): AutomatedEmailTypeType | undefined {
    const values = readHeaders(headers);
    const submitted = values.get("auto-submitted")?.split(/[\s;(]/, 1)[0];
    const precedence = values.get("precedence");
    const contentType = values.get("content-type") ?? "";

    if (
        values.has("x-failed-recipients") ||
        (contentType.startsWith("multipart/report") &&
            contentType.includes("delivery-status"))
    ) {
        return "bounce";
    }
    if (
        submitted === "auto-replied" ||
        isSet(values.get("x-autoreply")) ||
        isSet(values.get("x-autorespond")) ||
        precedence === "auto_reply"
    ) {
        return "reply";
    }
    if (!isSet(submitted) && values.get("return-path") === "<>") {
        return "bounce";
    }
    if (
        values.has("list-id") ||
        values.has("list-unsubscribe") ||
        precedence === "bulk" ||
        precedence === "list" ||
        precedence === "junk"
    ) {
        return "bulk";
    }

    return isSet(submitted) ? "generated" : undefined;
}

/** The first value of each header, both in lower case and trimmed. */
function readHeaders(headers: EmailHeadersType): Map<string, string> {
    const entries = isIterable(headers) ? headers : Object.entries(headers);
    const values = new Map<string, string>();
    for (const [name, value] of entries) {
        const text = typeof value === "string" ? value : value?.[0];
        const key = name.trim().toLowerCase();
        if (text === undefined || values.has(key)) continue;
        values.set(key, text.trim().toLowerCase());
    }

    return values;
}

/** Whether `headers` lists pairs. */
function isIterable(
    headers: EmailHeadersType,
): headers is Iterable<readonly [string, string | readonly string[]]> {
    return Symbol.iterator in headers;
}

/** Whether a mark has a value that does not deny it. */
function isSet(value: string | undefined): boolean {
    return (
        value !== undefined &&
        value !== "" &&
        value !== "no" &&
        value !== "false"
    );
}
