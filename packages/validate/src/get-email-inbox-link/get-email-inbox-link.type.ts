/** Where a person reads the mail of an address in a browser. */
export type EmailInboxLinkType = {
    /** The name of the mail service, such as `Gmail`, for a button label. */
    provider: string;
    /** The web address of the inbox. */
    url: string;
};
