import type { EmailAddressType } from "../format-email-address/format-email-address.type.js";

/** The headers of a received mail, and who answers it. */
export type EmailReplyOptionsType = {
    /** The `From` header, such as `Jane <jane@x.com>`. */
    from: string;
    /** The `To` header. */
    to?: string;
    /** The `Cc` header. */
    cc?: string;
    /** The `Reply-To` header. */
    replyTo?: string;
    /** The `Subject` header, with encoded words already decoded. */
    subject?: string;
    /** The `Message-ID` header. */
    messageId?: string;
    /** The `References` header. */
    references?: string;
    /** The `In-Reply-To` header. It is read only when `references` holds no id. */
    inReplyTo?: string;
    /**
     * Every address that receives or sends as you, such as the inbox and its
     * aliases. They are left out of the reply. They are compared by the form
     * `normalizeEmail` gives, and text that is not an address is ignored.
     */
    ownAddresses: readonly string[];
    /**
     * Whether the reply also goes to the other recipients of the mail.
     *
     * @defaultValue false
     */
    replyAll?: boolean;
};

/** The recipients, subject and threading headers of a reply. */
export type EmailReplyType = {
    /** Who the reply is to. */
    to: EmailAddressType[];
    /** Who gets a copy. */
    cc: EmailAddressType[];
    /** The subject, which starts with `Re:`. */
    subject: string;
    /** The `In-Reply-To` header of the reply, such as `<abc@x.com>`. */
    inReplyTo?: string;
    /** The `References` header of the reply: ids separated by spaces. */
    references?: string;
};
