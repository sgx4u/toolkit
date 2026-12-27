/** Arguments of `formatMailtoUrl`. */
export type FormatMailtoUrlArgumentsType = {
    /** One address or a list. */
    to?: string | readonly string[];
    /** Addresses for a copy. */
    cc?: string | readonly string[];
    /** Addresses for a hidden copy. */
    bcc?: string | readonly string[];
    /** The subject, on one line. */
    subject?: string;
    /** The text of the message. */
    body?: string;
};
