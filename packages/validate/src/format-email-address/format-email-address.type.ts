/** One mailbox as a mail header names it. */
export type EmailAddressType = {
    /** The display name, such as `Jane Doe`. Any text; it needs no quoting. */
    name?: string;
    /** The email address, such as `jane@example.com`. */
    address: string;
};
