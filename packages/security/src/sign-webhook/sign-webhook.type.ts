export type SignWebhookArgumentsType = {
    /** The body exactly as it is sent, as text or bytes. */
    body: string | Uint8Array | ArrayBuffer;
    /**
     * The id of the message, such as `"msg_2b1c"`: visible ASCII characters
     * without a full stop. Send the same id when you try again, so the receiver
     * handles the message once.
     */
    id: string;
    /**
     * The signing secret of the receiver: Base64, with or without `whsec_`. Use
     * at least 24 random bytes. A list gives one signature for each secret, so
     * the receiver can change to a new one while the old one still works.
     */
    secret: string | readonly string[];
    /**
     * The moment of sending, as a `Date` or in milliseconds. Sign again for
     * each try, because receivers refuse an old one.
     *
     * @defaultValue the current time
     */
    now?: Date | number;
};

/** The headers that go with a signed webhook. */
export type SignedWebhookHeadersType = {
    "webhook-id": string;
    "webhook-timestamp": string;
    "webhook-signature": string;
};
