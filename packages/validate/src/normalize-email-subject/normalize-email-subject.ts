import {
    forwardMarks,
    removeSubjectMarks,
    replyMarks,
} from "../utils/email-subject.util.js";

const marks = /* @__PURE__ */ (() => [...replyMarks, ...forwardMarks])();

/**
 * Removes the reply and forward marks that mail programs put before a subject.
 *
 * Use it for the title of a ticket or a conversation, or to find the thread
 * of a mail that has no `In-Reply-To`. A mark is one of these words and a
 * `:` or `：`, with or without a count such as `Re[2]:` or `RE(3):`, in any
 * case:
 *
 * - replies: `Re`, `AW`, `SV`, `VS`, `Antw`, `RES`, `回复`, `回覆`, `答复`
 * - forwards: `Fwd`, `Fw`, `WG`, `TR`, `RV`, `ENC`, `Doorst`, `转发`, `轉寄`
 *
 * Stacked marks all go. A tag in square brackets such as `[JIRA-12]` stays,
 * and marks before and after a tag at the start are removed. A mark further
 * inside the subject stays. The one-letter Italian marks `R:` and `I:` are
 * not read, as they can be words of the subject.
 *
 * Line breaks, control characters and runs of spaces become one space, and
 * the ends are trimmed. Letter case is kept.
 *
 * @returns The subject, or `""` when it holds only marks.
 * @example
 * normalizeEmailSubject("Re: AW: Fwd: Invoice 42") // "Invoice 42"
 * normalizeEmailSubject("[JIRA-12] RE[2]: Login fails") // "[JIRA-12] Login fails"
 * normalizeEmailSubject("Re-order 7") // "Re-order 7"
 * @see {@link formatEmailReply} Gives the subject and recipients of a reply.
 */
export function normalizeEmailSubject(subject: string): string {
    return removeSubjectMarks(subject, marks);
}
