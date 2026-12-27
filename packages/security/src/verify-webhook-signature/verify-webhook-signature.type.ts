/**
 * The headers of a request: a `Headers` object, as `fetch` gives, or a plain
 * object, as Node gives in `request.headers`.
 */
export type WebhookHeadersType =
    | { get(name: string): string | null }
    | Readonly<Record<string, string | readonly string[] | undefined>>;

/** The arguments of `verifyWebhookSignature`. */
export type VerifyWebhookSignatureArgumentsType = {
    /**
     * The body exactly as it arrived, as text or bytes. Parsing it and writing
     * it again breaks the signature.
     */
    body: string | Uint8Array | ArrayBuffer;
    /** The headers of the request. Names are matched in any case. */
    headers: WebhookHeadersType;
    /**
     * The signing secret as the sender shows it, or a list of secrets while it
     * is being changed. A `"standard"` secret is Base64, with or without
     * `whsec_`; the others are used as text.
     */
    secret: string | readonly string[];
    /**
     * Who signed: `"standard"` for Standard Webhooks (Svix, Clerk, Resend and
     * others), `"stripe"`, `"github"` or `"slack"`.
     */
    format: "standard" | "stripe" | "github" | "slack";
    /**
     * How many seconds the timestamp may be before or after `now`. GitHub
     * signs no timestamp.
     *
     * @defaultValue 300
     */
    tolerance?: number;
    /**
     * The moment the request arrived, as a `Date` or in milliseconds.
     *
     * @defaultValue the current time
     */
    now?: Date | number;
};

/** The result of `verifyWebhookSignature`. */
export type VerifyWebhookSignatureResultType =
    | {
          /** The sender who knows the secret wrote this body. */
          isValid: true;
          /**
           * The message id of a `"standard"` webhook. A sender repeats it when
           * it retries, so store it to handle a message once.
           */
          id?: string;
      }
    | {
          /** The request must not be trusted. */
          isValid: false;
          /**
           * `"missingHeader"` when a needed header is absent, `"badSignature"`
           * when no signature matches, `"expired"` for a genuine message whose
           * timestamp is outside `tolerance`.
           */
          reason: "missingHeader" | "badSignature" | "expired";
      };
